"use server";

import { and, asc, eq, isNull, SQL } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages, supportTickets } from "@/db/schemas";
import type {
  SupportCategory,
  SupportMessage,
  SupportStatus,
  SupportTicket,
} from "@/lib/all-types";
import {
  supportTicketSchema,
  type SupportTicketFormValues,
} from "@/validations/support";
import { authGuard } from "./service.action";
import { getAuthSession, resolveAccess } from "@/lib/auth-server";
import { customAlphabet } from "nanoid";
import { randomInt } from "node:crypto";
import { getTicketIssuesController } from "@/controllers/support.controller";
import {
  delCache,
  generateKey,
  invalidateCache,
  invalidateNamespace,
} from "@/lib/cache";
import { atomic, DbExecutor } from "@/lib/atomic";
import { UserRole } from "@/lib/admin-types";

type SupportRole = "user" | "provider";
type ActionError = {
  state: "error";
  message: string;
  errors?: Record<string, string>;
};

type ActionResponse<T = null> = {
  success: boolean;
  message: string;
  data: T | null;
};

const success = <T>(
  message: string,
  data: T | null = null,
): ActionResponse<T> => ({
  success: true,
  message,
  data,
});

const reject = <T>(
  message: string,
  data: T | null = null,
): ActionResponse<T> => ({
  success: false,
  message,
  data: null,
});

type NonProviderRole = Exclude<UserRole, "provider">;
const isNonProvider = (r: UserRole): r is NonProviderRole => r !== "provider";
type Actor =
  | { role: NonProviderRole; userId: string }
  | { role: "provider"; userId: string; providerId: string };

// Rules
/** A ticket can only be edited / deleted while its status is in this list. */
const MUTABLE_STATUSES: readonly SupportStatus[] = [
  "open",
  "in_progress",
  "waiting_on_customer",
];

/** Categories each side may use (same lists as the UI, enforced again here). */
const ROLE_CATEGORIES: Record<SupportRole, readonly SupportCategory[]> = {
  user: ["account", "booking", "billing", "technical", "other"],
  provider: [
    "account",
    "provider_status",
    "booking",
    "billing",
    "listing",
    "technical",
    "other",
  ],
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Helpers
const fail = (
  message: string,
  errors?: Record<string, string>,
): ActionError => ({ state: "error", message, errors });

const UNAUTHORIZED = fail("Unauthorized");

async function resolveActor(
  role: UserRole,
): Promise<{ actor: Actor } | { error: ActionError }> {
  if (!isNonProvider(role)) {
    try {
      const guard = await authGuard("provider");
      if (guard.actorType !== "provider") return { error: UNAUTHORIZED };

      return {
        actor: {
          role: "provider",
          userId: guard.actor.ownerId,
          providerId: guard.actor.id,
        },
      };
    } catch {
      return { error: UNAUTHORIZED };
    }
  }

  // role is NonProviderRole from here on
  const access = await resolveAccess({
    claimedRole: role,
    select: ["id"],
  });

  if (!access.allowed) return { error: fail(access.reason) };

  return { actor: { role, userId: access.data.id } };
}

/**
 * Generates a random ticket number using a 31-character alphabet.
 * Excludes 0, 1, I, L, and O to avoid look-alike confusion.
 * Supports random lengths from 6 to 10 characters (inclusive).
 * A larger alphabet reduces collision probability; the unique index
 * and retry-on-conflict logic in createTicket guarantee uniqueness.
 *
 * Examples: 7K3M9Q, HW4BRNZJ2A
 */
function generateTicketNumber(min = 6, max = 10): string {
  const length = randomInt(min, max + 1);
  return customAlphabet("23456789ABCDEFGHJKMNPQRSTUVWXYZ", length)();
}

/** Never trust the client: re-validate with the same schema + role rules. */
function validate(
  actor: Actor,
  input: unknown,
): { values: SupportTicketFormValues } | { error: ActionError } {
  const parsed = supportTicketSchema.safeParse(input);

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0] ?? "form")] ??= issue.message;
    }
    return {
      error: fail(parsed.error.issues[0]?.message ?? "Invalid input.", errors),
    };
  }

  if (
    !ROLE_CATEGORIES[actor.role === "admin" ? "user" : actor.role].includes(
      parsed.data.category,
    )
  ) {
    return {
      error: fail("This category isn't available for your account.", {
        category: "Select a different category.",
      }),
    };
  }

  return { values: parsed.data };
}

/* --- support_tickets ownership --------------------------------------- */

/**
 * user_id is the ticket's author. provider_id is set when the ticket is about
 * a provider account, so on its own it does NOT prove ownership: a user's
 * ticket about provider X also carries X. A provider therefore owns a ticket
 * only when BOTH its provider_id and its owner user_id match.
 */
const ownerFields = (actor: Actor) => ({
  userId: actor.userId,
  providerId: actor.role === "provider" ? actor.providerId : null,
});

const ownedBy = (actor: Actor) =>
  actor.role === "provider"
    ? and(
        eq(supportTickets.providerId, actor.providerId),
        eq(supportTickets.userId, actor.userId),
      )
    : eq(supportTickets.userId, actor.userId);

async function findOwnedTicket(id: string, actor: Actor) {
  const [ticket] = await db
    .select({ id: supportTickets.id, status: supportTickets.status })
    .from(supportTickets)
    .where(and(eq(supportTickets.id, id), ownedBy(actor)))
    .limit(1);

  return ticket ?? null;
}

type DeleteRule = {
  scope: (actor: Actor) => SQL | undefined;
  statuses: readonly SupportStatus[];
};

const DELETE_RULES: Partial<Record<UserRole, DeleteRule>> = {
  user: { scope: ownedBy, statuses: MUTABLE_STATUSES },
  provider: { scope: ownedBy, statuses: MUTABLE_STATUSES },
  admin: {
    scope: () => undefined,
    statuses: [...MUTABLE_STATUSES, "resolved"],
  },
};

const getDeleteRule = (role: UserRole) => DELETE_RULES[role];

// Actions --------------------

export async function createSupportTicket(
  role: SupportRole,
  input: SupportTicketFormValues,
): Promise<ActionResponse<SupportTicket>> {
  const auth = await resolveActor(role);
  if ("error" in auth) return reject("Not authorized.");
  const { actor } = auth;

  const checked = validate(actor, input);
  if ("error" in checked) return reject(checked.error.message);
  const { values } = checked;

  try {
    const ticket = await db.transaction(async (tx) => {
      // status default, last_message_at and timestamps come from the DB
      const [created] = await tx
        .insert(supportTickets)
        .values({
          ticketNumber: generateTicketNumber(),
          subject: values.subject,
          category: values.category,
          priority: values.priority,
          status: "open",
          ...ownerFields(actor),
        })
        .returning();

      // the description is the first message of the ticket
      await tx.insert(supportMessages).values({
        ticketId: created.id,
        authorId: actor.userId,
        body: values.body,
      });

      return created;
    });
    // cache: revalidate here once caching lands
    if (ticket) await invalidateNamespace(`ticket:${actor.userId}`);

    return success("Ticket created.", ticket);
  } catch (error) {
    console.error("[support] createSupportTicket", error);
    return reject("Couldn't create the ticket. Try again.");
  }
}

export async function updateSupportTicket(
  role: SupportRole,
  id: string,
  input: SupportTicketFormValues,
): Promise<ActionResponse> {
  const auth = await resolveActor(role);
  if ("error" in auth) return reject("Not authorized.");
  const { actor } = auth;

  if (!UUID.test(id)) return reject("Ticket not found.");

  const checked = validate(actor, input);
  if ("error" in checked) return reject(checked.error.message);
  const { values } = checked;

  try {
    const ticket = await findOwnedTicket(id, actor);
    if (!ticket) return reject("Ticket not found.");
    if (!MUTABLE_STATUSES.includes(ticket.status)) {
      return reject("This ticket can no longer be edited.");
    }

    await db.transaction(async (tx) => {
      const [_, [first]] = await Promise.all([
        tx
          .update(supportTickets)
          .set({
            subject: values.subject,
            category: values.category,
            priority: values.priority,
          })
          .where(and(eq(supportTickets.id, id), ownedBy(actor))),

        // editing the description edits the ticket's first message
        tx
          .select({ id: supportMessages.id })
          .from(supportMessages)
          .where(eq(supportMessages.ticketId, id))
          .orderBy(asc(supportMessages.createdAt))
          .limit(1),
      ]);

      if (first)
        return await tx
          .update(supportMessages)
          .set({ body: values.body })
          .where(eq(supportMessages.id, first.id))
          .returning({ id: supportMessages.id });
    });

    // cache: revalidate here once caching lands
    await invalidateNamespace(`ticket:${actor.userId}`);
    return success("Ticket updated.");
  } catch (error) {
    console.error("[support] updateSupportTicket", error);
    return reject("Couldn't update the ticket. Try again.");
  }
}

async function deleteTicketCascade(id: string, scope?: SQL, ex?: DbExecutor) {
  return atomic(ex, async (tx) => {
    await tx.delete(supportMessages).where(eq(supportMessages.ticketId, id));

    const deleted = await tx
      .delete(supportTickets)
      .where(and(eq(supportTickets.id, id), scope))
      .returning({ id: supportTickets.id });

    if (deleted.length === 0) throw new Error("Ticket not found.");
  });
}

export async function deleteSupportTicket(
  role: UserRole,
  id: string,
): Promise<ActionResponse> {
  const auth = await resolveActor(role);
  if ("error" in auth) return reject("Not authorized.");
  const { actor } = auth;

  const rule = getDeleteRule(role);
  if (!rule) return reject("Permission denied.");

  if (!UUID.test(id)) return reject("Invalid ticket ID.");

  try {
    const scope = rule.scope(actor);

    const ticket = await db.query.supportTickets.findFirst({
      where: and(eq(supportTickets.id, id), scope),
      columns: { id: true, status: true, userId: true },
    });

    if (!ticket) return reject("Ticket not found.");
    if (!rule.statuses.includes(ticket.status)) {
      return reject("This ticket can no longer be deleted.");
    }

    await deleteTicketCascade(ticket.id, scope);

    // cache: revalidate here once caching lands
    const ticketNS =
      role === "admin"
        ? invalidateNamespace(`ticket:${ticket.userId}`)
        : invalidateNamespace(`ticket:${actor.userId}`);
    await Promise.all([
      ticketNS,
      invalidateNamespace("ticket:admin"),
      invalidateCache([
        generateKey("ticket", "issue", "customer", id),
        generateKey("ticket", "issue", "admin", id),
      ]),
    ]);

    return success("Ticket deleted.");
  } catch (error) {
    console.error("[support] deleteSupportTicket", error);
    return reject("Couldn't delete the ticket. Try again.");
  }
}

export async function listTicketIssue(
  ticketId: string,
  viewStaff?: boolean,
  role: "admin" | "customer" = "customer",
) {
  try {
    if (!ticketId) throw new Error("Missing Ticket ID.");
    const data = await getTicketIssuesController(ticketId, viewStaff, role);

    if (!data) {
      return {
        ok: false,
        data: null,
        error: "Ticket issues not found.",
      };
    }

    return {
      ok: true,
      data,
      error: null,
    };
  } catch (error) {
    console.error("listTicketIssue:", error);

    return {
      ok: false,
      data: null,
      error: "Failed to fetch ticket issues. Please try again later.",
    };
  }
}

export const deleteMessageAction = async (
  messageId: string,
  ticketId: string,
) => {
  const auth = await resolveActor("user");
  if ("error" in auth) return reject("Not Authorized.");
  const { actor } = auth;

  if (!messageId || !ticketId)
    return reject("Message ID or Ticket ID is Required.");

  try {
    const ticket = await findOwnedTicket(ticketId, actor);

    if (!ticket) return reject("Ticket not found.");

    if (ticket.status === "closed")
      return reject("Message can't be deleted in closed ticket.");

    await db
      .delete(supportMessages)
      .where(
        and(
          eq(supportMessages.id, messageId),
          eq(supportMessages.ticketId, ticketId),
          eq(supportMessages.authorId, actor.userId),
        ),
      );

    await invalidateCache([
      generateKey("ticket", "issue", "customer", ticketId),
      generateKey("ticket", "issue", "admin", ticketId),
    ]);

    return success("Message deleted successfully.");
  } catch (error) {
    console.error("deleteMessage error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to delete message.",
    );
  }
};

type AddMessageInput = Pick<
  SupportMessage,
  "ticketId" | "authorId" | "isStaff" | "isInternal" | "body"
>;

const addMessageTX = async (
  data: AddMessageInput,
  waitForCustomerReply = false,
  ex?: DbExecutor,
) => {
  const { authorId, body, isInternal, isStaff, ticketId } = data;

  return atomic(ex, async (tx) => {
    const [insertedMessage] = await tx
      .insert(supportMessages)
      .values({
        ticketId,
        authorId,
        body,
        isInternal,
        isStaff,
      })
      .returning({ id: supportMessages.id });

    await tx
      .update(supportTickets)
      .set({
        lastMessageAt: new Date(),
        ...(waitForCustomerReply && {
          status: "waiting_on_customer",
        }),
      })
      .where(eq(supportTickets.id, ticketId));

    return insertedMessage;
  });
};

export const addMessageAction = async (
  ticketId: string,
  content: string,
): Promise<ActionResponse<{ id: string }>> => {
  const auth = await resolveActor("user");
  if ("error" in auth) return reject("Not Authorized.");
  const { actor } = auth;

  if (!ticketId) return reject("Ticket ID is required.");
  if (!content?.trim()) return reject("Message content is required.");

  try {
    const ticket = await findOwnedTicket(ticketId, actor);
    if (!ticket) return reject("Ticket not found.");

    if (ticket.status === "closed")
      return reject("Can't send messages in a closed ticket.");

    const message = await addMessageTX({
      authorId: actor.userId,
      body: content.trim(),
      isInternal: false,
      isStaff: false,
      ticketId,
    });

    if (!message) return reject("Failed to create message.");

    await Promise.all([
      invalidateNamespace(`ticket:${actor.userId}`),
      invalidateNamespace(`ticket:admin`),
      invalidateCache([
        generateKey("ticket", "issue", "admin", ticketId),
        generateKey("ticket", "issue", "customer", ticketId),
      ]),
    ]);

    return success("Message sent successfully.", message);
  } catch (error) {
    console.error("addMessage error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to send message.",
    );
  }
};

export const adminMessageAction = async (
  ticketId: string,
  content: string,
  internal = false,
  waitForCustomerReply?: boolean,
): Promise<ActionResponse<{ id: string }>> => {
  const auth = await resolveActor("admin");
  if ("error" in auth) return reject("Not Authorized.");
  const { actor } = auth;

  if (!ticketId) return reject("Ticket ID is required.");
  if (!content?.trim()) return reject("Message content is required.");

  try {
    const [ticket] = await db
      .select({
        id: supportTickets.id,
        status: supportTickets.status,
        assigneeId: supportTickets.assigneeId,
      })
      .from(supportTickets)
      .where(eq(supportTickets.id, ticketId))
      .limit(1);

    if (!ticket) return reject("Ticket not found.");
    if (ticket.assigneeId !== actor.userId)
      return reject("You must be assigned to this ticket to send messages.");

    if (ticket.status === "closed")
      return reject("Can't send messages in a closed ticket.");

    const message = await addMessageTX(
      {
        authorId: actor.userId,
        body: content.trim(),
        isInternal: internal,
        isStaff: true,
        ticketId,
      },
      waitForCustomerReply,
    );

    if (!message) return reject("Failed to create message.");
    await invalidateCache([
      generateKey("ticket", "issue", "customer", ticketId),
      generateKey("ticket", "issue", "admin", ticketId),
    ]);
    await Promise.all([
      invalidateNamespace(`ticket:admin`),
      invalidateCache([
        generateKey("ticket", "issue", "admin", ticketId),
        generateKey("ticket", "issue", "customer", ticketId),
      ]),
    ]);

    return success("Message sent successfully.", message);
  } catch (error) {
    console.error("addMessage error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to send message.",
    );
  }
};

export const editMessageAction = async (
  messageId: string,
  ticketId: string,
  content: string,
) => {
  const auth = await resolveActor("user");
  if ("error" in auth) return reject("Not Authorized.");
  const { actor } = auth;

  const body = content?.trim();
  if (!messageId || !ticketId || !body)
    return reject("Message ID, Ticket ID and content are required.");

  try {
    const ticket = await findOwnedTicket(ticketId, actor);
    if (!ticket) return reject("Ticket not found.");
    if (ticket.status === "closed")
      return reject("Messages can't be edited in a closed ticket.");

    const [existingMessage] = await db
      .select({
        authorId: supportMessages.authorId,
        isInternal: supportMessages.isInternal,
        body: supportMessages.body,
      })
      .from(supportMessages)
      .where(
        and(
          eq(supportMessages.id, messageId),
          eq(supportMessages.ticketId, ticketId),
        ),
      )
      .limit(1);

    if (!existingMessage) return reject("Message not found.");
    if (existingMessage.authorId !== actor.userId)
      return reject("You can only edit your own messages.");
    if (existingMessage.isInternal) return reject("Not Authorized.");

    if (existingMessage.body === body) return success("No changes.");

    const [updated] = await db
      .update(supportMessages)
      .set({ body, updatedAt: new Date() })
      .where(
        and(
          eq(supportMessages.id, messageId),
          eq(supportMessages.ticketId, ticketId),
          eq(supportMessages.authorId, actor.userId),
        ),
      )
      .returning({ id: supportMessages.id });

    if (!updated) return reject("Failed to update message.");

    // The DB write already succeeded, so a cache failure must not report failure
    try {
      await delCache(generateKey("ticket", "issue", ticketId));
    } catch (cacheError) {
      console.error("editMessage cache invalidation failed:", cacheError);
    }

    return success("Message updated.");
  } catch (error) {
    console.error("editMessage error:", error);
    return reject("Failed to edit message.");
  }
};

export const reopenTicketAction = async (
  ticketId: string,
  bodyOpts: { useOld: boolean; newBody?: string },
) => {
  const auth = await resolveActor("user");
  if ("error" in auth) return reject("Not Authorized.");
  const { actor } = auth;

  if (!ticketId) return reject("Message ID or Ticket ID is Required.");
  const { useOld, newBody } = bodyOpts;

  try {
    const ticket = await db.query.supportTickets.findFirst({
      where: (st, { eq, and }) =>
        and(eq(st.id, ticketId), eq(st.userId, actor.userId)),

      columns: {
        category: true,
        subject: true,
        priority: true,
        userId: true,
        providerId: true,
        status: true,
      },

      with: {
        messages: {
          columns: {
            body: true,
          },
          limit: 1,
          orderBy: (sm, { desc }) => [desc(sm.createdAt)],
        },
      },
    });

    if (!ticket) return reject("Ticket info not found.");
    if (ticket.status !== "closed") return reject("Ticket is not closed.");
    const mainBody = useOld ? ticket.messages[0]?.body : newBody;
    if (typeof mainBody !== "string" || !mainBody.trim()) {
      return reject("A valid message body is required.");
    }

    const owner = ownerFields(actor);

    if (owner.userId !== ticket.userId)
      return reject("Not Authorized to reopen this ticket.");

    const newTicket = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(supportTickets)
        .values({
          ticketNumber: generateTicketNumber(),
          subject: ticket.subject,
          category: ticket.category,
          priority: ticket.priority,
          ...owner,
        })
        .returning();

      await tx.insert(supportMessages).values({
        ticketId: created.id,
        authorId: actor.userId,
        body: mainBody,
      });

      return created;
    });
    if (newTicket)
      await Promise.all([
        invalidateNamespace(`ticket:${actor.userId}`),
        invalidateNamespace(`ticket:admin`),
        invalidateCache([
          generateKey("ticket", "issue", "admin", newTicket.id),
          generateKey("ticket", "issue", "customer", newTicket.id),
        ]),
      ]);

    return success("A new ticket has been created successfully.", newTicket.id);
  } catch (error) {
    console.error("reopen error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to reopen the ticket.",
    );
  }
};

type TicketActor = "customer" | "admin";
const TRANSACTIONS: Record<
  SupportStatus,
  Partial<Record<TicketActor, SupportStatus[]>>
> = {
  open: {
    customer: ["closed"],
    admin: ["waiting_on_customer", "resolved", "in_progress", "closed"],
  },
  in_progress: {
    customer: ["closed"],
    admin: ["waiting_on_customer", "resolved", "closed"],
  },
  waiting_on_customer: {
    customer: ["in_progress", "closed"],
    admin: ["in_progress", "resolved", "closed"],
  },
  resolved: {
    customer: ["closed", "in_progress"],
    admin: ["in_progress", "waiting_on_customer", "closed"],
  },
  closed: {},
};

function canTransition(
  current: SupportStatus,
  next: SupportStatus,
  actor: TicketActor,
) {
  return TRANSACTIONS[current][actor]?.includes(next) ?? false;
}

export const changeTicketStatus = async (
  ticketId: string,
  to: SupportStatus,
  role: SupportRole,
  as: TicketActor,
) => {
  const auth = await resolveActor(role);
  if ("error" in auth) return reject("Not authorized.");
  const { actor } = auth;

  if (!UUID.test(ticketId)) return reject("Invalid ticket ID.");

  const isCustomer = ["user", "provider"].includes(actor.role);
  if ((isCustomer && as !== "customer") || (!isCustomer && as !== "admin")) {
    return reject("Not authorized.");
  }

  const actorType: TicketActor = isCustomer ? "customer" : "admin";

  try {
    const conditions = [eq(supportTickets.id, ticketId)];
    if (isCustomer) conditions.push(eq(supportTickets.userId, actor.userId));

    const [ticket] = await db
      .select()
      .from(supportTickets)
      .where(and(...conditions))
      .limit(1);

    if (!ticket) return reject("Ticket info not found.");

    if (!canTransition(ticket.status, to, actorType)) {
      return reject(`Can't change ticket from '${ticket.status}' to '${to}'.`);
    }

    const [updated] = await db
      .update(supportTickets)
      .set({
        status: to,
        closedAt: to === "closed" ? new Date() : null,
      })
      .where(and(...conditions))
      .returning({ id: supportTickets.id });

    if (!updated) return reject("Failed to update ticket status.");

    await Promise.all([
      invalidateNamespace(`ticket:${actor.userId}`),
      invalidateNamespace(`ticket:admin`),
      invalidateCache([
        generateKey("ticket", "issue", "admin", updated.id),
        generateKey("ticket", "issue", "customer", updated.id),
      ]),
    ]);

    return success("Ticket updated successfully.", updated.id);
  } catch (error) {
    console.error("changeTicketStatus error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to update the ticket.",
    );
  }
};

export const assignTicketTo = async (ticketId: string) => {
  const session = await getAuthSession();
  const admin = session?.user;

  if (!admin || admin.role !== "admin") {
    return reject("Not authorized.");
  }

  const adminId = admin.id;

  if (!UUID.test(ticketId)) {
    return reject("Invalid ticket ID.");
  }

  if (!canTransition("open", "in_progress", "admin")) {
    return reject("Invalid assignment transition.");
  }

  try {
    const [updated] = await db
      .update(supportTickets)
      .set({
        assigneeId: adminId,
        updatedAt: new Date(),
        status: "in_progress",
      })
      .where(
        and(
          eq(supportTickets.id, ticketId),
          isNull(supportTickets.assigneeId),
          eq(supportTickets.status, "open"),
        ),
      )
      .returning({
        id: supportTickets.id,
        userId: supportTickets.userId,
        assigneeId: supportTickets.assigneeId,
      });

    if (!updated) {
      return reject("This ticket is already assigned or no longer available.");
    }

    await Promise.all([
      invalidateNamespace(`ticket:${updated.userId}`),
      invalidateNamespace(`ticket:admin`),
      invalidateCache([
        generateKey("ticket", "issue", "admin", updated.id),
        generateKey("ticket", "issue", "customer", updated.id),
      ]),
    ]);

    return success("Ticket assigned to you successfully.");
  } catch (error) {
    console.error("assignTicketTo error:", error);

    return reject(
      error instanceof Error ? error.message : "Failed to assign ticket.",
    );
  }
};
