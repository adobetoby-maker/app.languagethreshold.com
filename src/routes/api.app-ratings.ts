import { createFileRoute } from "@tanstack/react-router";
import { publicAppRatingSummary } from "@/lib/app-rating";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import { teamAdminClient, json } from "@/lib/team-server";

export const Route = createFileRoute("/api/app-ratings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = teamAdminClient(ownerServiceFetch(request.signal));
          const result = await db.rpc("get_app_rating_summary");
          if (result.error) throw result.error;
          const row = result.data?.[0];
          const summary = publicAppRatingSummary(
            row ? { count: Number(row.review_count), average: Number(row.average_stars) } : null,
          );
          const quotes = summary
            ? await db
                .from("product_feedback")
                .select("testimonial_text")
                .eq("testimonial_consent", true)
                .not("published_at", "is", null)
                .not("reward_expires_at", "is", null)
                .order("published_at", { ascending: false })
                .limit(3)
            : null;
          if (quotes?.error) throw quotes.error;
          return json({
            summary,
            testimonials: (quotes?.data ?? []).map((quote) => ({
              text: quote.testimonial_text,
              disclosure: "This reviewer received a free month of access.",
            })),
          });
        } catch {
          return json({ summary: null }, 503);
        }
      },
    },
  },
});
