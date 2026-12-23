import { headers } from "next/headers";
import { auth } from "./auth";
import { cache } from "react";
import { UserRole } from "./admin-types";
import { User as SessionUser } from "@/lib/all-types";

export const getAuthSession = cache(async (fresh: boolean = false) => {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
      query: fresh ? { disableCookieCache: true } : undefined,
    });

    return session ?? null;
  } catch (error) {
    console.error("[auth] getSession failed:", error);
    return null;
  }
});

// Types -----------------------------------
type Session = NonNullable<Awaited<ReturnType<typeof getAuthSession>>>;

/** "all" = the full session, or an array of user fields to pick (the patch) */
type Select = "all" | readonly (keyof SessionUser)[];

type SelectedData<S extends Select> = S extends readonly (infer K)[]
  ? Pick<SessionUser, K & keyof SessionUser>
  : Session;

export type AccessDenyReason =
  | "unauthenticated"
  | "invalid-role"
  | "role-not-held"
  | "role-not-allowed"
  | "check-failed";

export type AccessResult<T> =
  | { allowed: true; reason: null; role: UserRole | null; data: T }
  | { allowed: false; reason: AccessDenyReason; role: null; data: null };

export class AccessError extends Error {
  constructor(public readonly reason: AccessDenyReason) {
    super(reason);
    this.name = "AccessError";
  }
  /** handy for route handlers */
  get status() {
    return this.reason === "unauthenticated" ? 401 : 403;
  }
}

export type AccessOptions<S extends Select> = {
  claimedRole?: UserRole;
  allow?: readonly UserRole[];
  check?: (ctx: {
    session: Session;
    role: UserRole | null;
    heldRoles: UserRole[];
  }) => boolean | Promise<boolean>;
  select?: S;
  fresh?: boolean;
  throwOnDeny?: boolean;
};

async function getHeldRoles(user: SessionUser): Promise<UserRole[]> {
  const roles = new Set<UserRole>(["user"]);

  // Better Auth admin plugin may store several roles as "admin,user"
  const stored = (user as { role?: string | null }).role;
  stored?.split(",").forEach((r) => {
    const role = r.trim() as UserRole;
    if (["admin", "provider", "user"].includes(role)) {
      roles.add(role);
    }
  });

  return [...roles];
}

// resolver
export async function resolveAccess<const S extends Select = "all">(
  options: AccessOptions<S> = {},
): Promise<AccessResult<SelectedData<S>>> {
  const deny = (reason: AccessDenyReason): AccessResult<SelectedData<S>> => {
    if (options.throwOnDeny) throw new AccessError(reason);
    return { allowed: false, reason, role: null, data: null };
  };

  const session = await getAuthSession(options.fresh);
  if (!session) return deny("unauthenticated");

  const heldRoles = await getHeldRoles(session.user as SessionUser);

  // 1. Verify the role the client claims
  let role: UserRole | null = null;
  if (options.claimedRole !== undefined) {
    const claimed = options.claimedRole;
    if (typeof claimed !== "string" || !claimed) return deny("invalid-role");
    if (!heldRoles.includes(claimed)) return deny("role-not-held");
    role = claimed;
  }

  // 2. Is that role allowed here? (no claim = any held role that is allowed)
  if (options.allow) {
    const candidates = role ? [role] : heldRoles;
    const match = candidates.find((r) => options.allow!.includes(r));
    if (!match) return deny("role-not-allowed");
    role = match;
  }

  // 3. Custom rule (ownership, status, etc.)
  if (options.check && !(await options.check({ session, role, heldRoles }))) {
    return deny("check-failed");
  }

  // 4. Return everything, or only the patch
  const { select } = options;
  const data =
    select === undefined || select === "all"
      ? session
      : Object.fromEntries(select.map((k) => [k, session.user[k]]));

  return { allowed: true, reason: null, role, data: data as SelectedData<S> };
}

/** Same thing, but always throws on deny */
export const requireAccess = <const S extends Select = "all">(
  options: Omit<AccessOptions<S>, "throwOnDeny"> = {},
) =>
  resolveAccess<S>({ ...options, throwOnDeny: true }) as Promise<
    Extract<AccessResult<SelectedData<S>>, { allowed: true }>
  >;
