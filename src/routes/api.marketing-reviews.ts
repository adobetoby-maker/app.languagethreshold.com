import { createFileRoute } from "@tanstack/react-router";
import { reviewBridgeActor } from "@/lib/review-bridge-server";
import { ownerReviewAction } from "@/lib/review-workflow";
import { loadReviews, manageReviews } from "@/lib/review-workflow-server";
import { readPrivateJson } from "@/lib/private-json-request";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import { teamAdminClient, json, scopedTeamError } from "@/lib/team-server";
export const Route = createFileRoute("/api/marketing-reviews")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal));
          await reviewBridgeActor(request, db, "");
          return json(await loadReviews(db));
        } catch (e) {
          return scopedTeamError(e);
        }
      },
      POST: async ({ request }) => {
        try {
          const parsed = await readPrivateJson(request, 16000);
          const raw = JSON.stringify(parsed);
          const db = teamAdminClient(ownerServiceFetch(request.signal));
          const actor = await reviewBridgeActor(request, db, raw);
          const input = ownerReviewAction.parse(parsed);
          return json(await manageReviews(db, actor, input, request.signal));
        } catch (e) {
          return scopedTeamError(e);
        }
      },
    },
  },
});
