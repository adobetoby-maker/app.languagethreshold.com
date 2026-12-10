import { timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { HABIT_EMAIL } from "@/lib/review-workflow";
import { customerEmailReady, manageCustomer } from "@/lib/customer-communications-server";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import { teamAdminClient, json } from "@/lib/team-server";
export const Route = createFileRoute("/api/cron-learning-emails")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const expected = `Bearer ${process.env.CRON_SECRET ?? ""}`;
        const supplied = request.headers.get("authorization") ?? "";
        if (
          !process.env.CRON_SECRET ||
          Buffer.byteLength(expected) !== Buffer.byteLength(supplied) ||
          !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
        )
          return json({ error: "Unauthorized" }, 401);
        if (!customerEmailReady())
          return json({ error: "Habit email sender is not configured." }, 503);
        const db = teamAdminClient(ownerServiceFetch(request.signal));
        const batch = await db.rpc("prepare_habit_email_batch", {
          p_subject: HABIT_EMAIL.subject,
          p_body: HABIT_EMAIL.body,
        });
        if (batch.error) return json({ error: "Habit email queue unavailable." }, 503);
        let attempted = 0;
        let unconfirmed = 0;
        for (const row of batch.data ?? []) {
          try {
            await manageCustomer(
              db,
              row.actor_id,
              { action: "send", id: row.id, recipient: row.email, permissionConfirmed: true },
              request.signal,
            );
            attempted++;
          } catch {
            unconfirmed++;
          }
        }
        return json({ attempted, unconfirmed });
      },
    },
  },
});
