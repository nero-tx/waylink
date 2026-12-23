import { cron } from "inngest";
import { inngest } from "@/inngest/client";
import { db } from "@/db";
import { supportTickets } from "@/db/schemas";
import { and, eq, lte } from "drizzle-orm";

const AUTO_CLOSE_AFTER_MS = 72 * 60 * 60 * 1000;

const closeResolvedTickets = inngest.createFunction(
  {
    id: "close-resolved-tickets",
    triggers: [cron("0 0,12 * * *")], // Twice a day
  },
  async ({ step }) => {
    const closedCount = await step.run("close-stale-resolved", async () => {
      const cutoff = new Date(Date.now() - AUTO_CLOSE_AFTER_MS);

      const result = await db
        .update(supportTickets)
        .set({ status: "closed" })
        .where(
          and(
            eq(supportTickets.status, "resolved"),
            lte(supportTickets.updatedAt, cutoff),
          ),
        )
        .returning({ id: supportTickets.id });

      return `${result.length} are updated`;
    });

    return { closedCount };
  },
);

export const supportFns = [closeResolvedTickets];
