import { createFileRoute } from "@tanstack/react-router";
import { authenticatedTeamUser, json, teamAdminClient, scopedTeamError } from "@/lib/team-server";

export const Route = createFileRoute("/api/team-entitlement")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = teamAdminClient(undefined, request);
          const user = await authenticatedTeamUser(request, db);
          const { data: memberships, error } = await db
            .from("team_members")
            .select("organization_id,role")
            .eq("user_id", user.id)
            .eq("status", "active");
          if (error) throw error;
          const orgIds = (memberships ?? []).map((member) => member.organization_id);
          if (orgIds.length === 0) return json({ active: false });
          const { data: plans, error: planError } = await db
            .from("team_entitlements")
            .select("organization_id,status,period_end")
            .in("organization_id", orgIds)
            .in("status", ["active", "manual"]);
          if (planError) throw planError;
          const activeOrgs = new Set(
            (plans ?? [])
              .filter(
                (plan) =>
                  plan.status === "active" ||
                  (plan.status === "manual" &&
                    !!plan.period_end &&
                    new Date(plan.period_end).getTime() > Date.now()),
              )
              .map((plan) => plan.organization_id),
          );
          const active = activeOrgs.size > 0;
          const learners = (memberships ?? [])
            .filter((member) => member.role === "learner" && activeOrgs.has(member.organization_id))
            .map((member) => member.organization_id);
          if (new URL(request.url).searchParams.get("entry") !== "roofing" || learners.length === 0)
            return json({ active });

          // This is navigation only. An unavailable assignment read must not revoke team access.
          const assignments = await db
            .from("team_assignments")
            .select("organization_id,module_id")
            .eq("user_id", user.id)
            .in("organization_id", learners)
            .retry(false);
          if (
            assignments.error ||
            assignments.data?.length !== 1 ||
            assignments.data[0].module_id !== "roofing"
          )
            return json({ active });

          const completion = await db
            .from("team_lesson_completions")
            .select("lesson_number")
            .eq("organization_id", assignments.data[0].organization_id)
            .eq("user_id", user.id)
            .eq("module_id", "roofing")
            .retry(false);
          // A failed completion read opens the course overview rather than guessing a lesson.
          const completed = new Set((completion.data ?? []).map((row) => row.lesson_number));
          const roofingEntry = completion.error
            ? 0
            : (Array.from({ length: 30 }, (_, i) => i + 1).find((n) => !completed.has(n)) ?? 0);
          return json({ active, roofingEntry });
        } catch (error) {
          return scopedTeamError(error);
        }
      },
    },
  },
});
