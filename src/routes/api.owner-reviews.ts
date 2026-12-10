import { createFileRoute } from "@tanstack/react-router";
import { ownerReviewAction } from "@/lib/review-workflow";
import { loadReviews, manageReviews } from "@/lib/review-workflow-server";
import { prepareTeamJson, MAX_TEAM_WORKFLOW_BYTES } from "@/lib/team-request";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import {
  teamAdminClient,
  authenticatedTeamUser,
  requirePlatformOwner,
  json,
  scopedTeamError,
} from "@/lib/team-server";
export const Route = createFileRoute("/api/owner-reviews")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal), request);
          const actor = await authenticatedTeamUser(request, db);
          await requirePlatformOwner(db, actor);
          return json(await loadReviews(db));
        } catch (e) {
          return scopedTeamError(e);
        }
      },
      POST: async ({ request }) => {
        const p = await prepareTeamJson(request, ownerReviewAction, MAX_TEAM_WORKFLOW_BYTES);
        if (p.response) return p.response;
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal), request);
          const actor = await authenticatedTeamUser(request, db);
          await requirePlatformOwner(db, actor);
          return json(await manageReviews(db, actor.id, p.data, request.signal));
        } catch (e) {
          return scopedTeamError(e);
        }
      },
    },
  },
});
