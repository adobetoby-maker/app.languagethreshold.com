import { createFileRoute } from "@tanstack/react-router";
import { productFeedbackMessage } from "@/lib/product-feedback";
import { feedbackInput } from "@/lib/reddit-offer";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import { prepareTeamJson } from "@/lib/team-request";
import {
  teamAdminClient,
  authenticatedTeamUser,
  requireCurrentTeamRequest,
  json,
  scopedTeamError,
  TeamOperationError,
} from "@/lib/team-server";
export const Route = createFileRoute("/api/product-feedback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const p = await prepareTeamJson(request, feedbackInput, 20_000);
        if (p.response) return p.response;
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal), request);
          const user = await authenticatedTeamUser(request, db);
          const message = productFeedbackMessage(p.data);
          if (message.length > 4000)
            throw new TeamOperationError("Please shorten your feedback or improvement suggestion.");
          const detailed = !!(
            p.data.termsRating ||
            p.data.learningMethodAvailable ||
            p.data.medicalRole ||
            p.data.expansion ||
            p.data.testimonial ||
            p.data.invitationId
          );
          const r = detailed
            ? await db.rpc("save_review_feedback", {
                p_id: p.data.id,
                p_user: user.id,
                p_category: p.data.category,
                p_message: message,
                p_rating: p.data.rating ?? null,
                p_survey: {
                  easeRating: p.data.easeRating,
                  usefulnessRating: p.data.usefulnessRating,
                  termsRating: p.data.termsRating,
                  learningMethodAvailable: p.data.learningMethodAvailable,
                  medicalRole: p.data.medicalRole,
                  expansion: p.data.expansion,
                },
                p_testimonial: p.data.testimonialConsent ? (p.data.testimonial ?? null) : null,
                p_consent: p.data.testimonialConsent ?? false,
                p_invitation: p.data.invitationId ?? null,
              })
            : await db.rpc(p.data.rating ? "save_app_rating_feedback" : "save_product_feedback", {
                p_id: p.data.id,
                p_user: user.id,
                p_category: p.data.category,
                p_message: message,
                ...(p.data.rating ? { p_rating: p.data.rating } : {}),
              });
          if (r.error) throw r.error;
          requireCurrentTeamRequest(db);
          return json({ notice: "Thank you — your feedback has been saved." });
        } catch (e) {
          return scopedTeamError(e);
        }
      },
    },
  },
});
