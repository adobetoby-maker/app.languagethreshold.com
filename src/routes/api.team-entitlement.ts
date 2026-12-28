import { createFileRoute } from "@tanstack/react-router";
import { authenticatedTeamUser, json, teamAdminClient, scopedTeamError } from "@/lib/team-server";

const FOUNDATION = "foundation-roofing";
const CORE = "roofing";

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
          const assigned = assignments.data ?? [];
          const organizationId = assigned[0]?.organization_id;
          const modules = new Set(assigned.map((row) => row.module_id));
          if (
            assignments.error ||
            !organizationId ||
            assigned.some((row) => row.organization_id !== organizationId) ||
            [...modules].some((moduleId) => moduleId !== FOUNDATION && moduleId !== CORE)
          )
            return json({ active });

          const completion = await db
            .from("team_lesson_completions")
            .select("module_id,lesson_number")
            .eq("organization_id", organizationId)
            .eq("user_id", user.id)
            .in("module_id", [...modules])
            .retry(false);
          const completed = completion.data ?? [];
          const nextLesson = (moduleId: string, count: number) => {
            const numbers = new Set(
              completed.filter((row) => row.module_id === moduleId).map((row) => row.lesson_number),
            );
            return Array.from({ length: count }, (_, i) => i + 1).find((n) => !numbers.has(n)) ?? 0;
          };
          const foundationLesson = nextLesson(FOUNDATION, 10);
          const coreLesson = nextLesson(CORE, 30);
          const useFoundation =
            modules.has(FOUNDATION) &&
            (!modules.has(CORE) ||
              (foundationLesson !== 0 && !completed.some((row) => row.module_id === CORE)));
          const roofingEntry = {
            moduleId: useFoundation ? FOUNDATION : CORE,
            lesson: completion.error ? 0 : useFoundation ? foundationLesson : coreLesson,
          };
          return json({ active, roofingEntry });
        } catch (error) {
          return scopedTeamError(error);
        }
      },
    },
  },
});
