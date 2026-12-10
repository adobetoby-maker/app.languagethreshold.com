import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { APP_RATING_SAVED, publicAppRatingSummary } from "@/lib/app-rating";

export function AppRatingSummary() {
  const [summary, setSummary] = useState<ReturnType<typeof publicAppRatingSummary>>(null);
  const [testimonials, setTestimonials] = useState<{ text: string; disclosure: string }[]>([]);
  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      const owned = new AbortController();
      controller = owned;
      try {
        const response = await fetch("/api/app-ratings", {
          signal: owned.signal,
          cache: "no-store",
        });
        const data = response.ok ? await response.json() : null;
        if (active && !owned.signal.aborted) {
          setSummary(publicAppRatingSummary(data?.summary));
          setTestimonials(
            Array.isArray(data?.testimonials)
              ? data.testimonials
                  .filter(
                    (q: unknown) =>
                      !!q &&
                      typeof q === "object" &&
                      typeof (q as { text?: unknown }).text === "string",
                  )
                  .slice(0, 3)
              : [],
          );
        }
      } catch {
        if (active && !owned.signal.aborted) setSummary(null);
      }
    };
    void load();
    window.addEventListener(APP_RATING_SAVED, load);
    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener(APP_RATING_SAVED, load);
    };
  }, []);
  if (!summary) return null;
  return (
    <section aria-label="Learner reviews">
      <div
        className="flex flex-wrap items-center justify-center gap-2 px-4 py-2 text-sm text-foreground"
        aria-label={`Rated ${summary.average.toFixed(1)} out of 5 from ${summary.count} learner reviews`}
      >
        <span className="flex gap-0.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`h-4 w-4 ${star <= Math.round(summary.average) ? "fill-current text-gold-ink" : "text-muted-foreground"}`}
            />
          ))}
        </span>
        <span>
          {summary.average.toFixed(1)} out of 5 · {summary.count} learner reviews
        </span>
      </div>
      {testimonials.length > 0 && (
        <details className="mx-4 mb-3 rounded-xl border border-border p-3">
          <summary>Learner reviews</summary>
          {testimonials.map((quote, index) => (
            <figure key={index} className="my-3">
              <blockquote>{quote.text}</blockquote>
              <figcaption className="text-sm">
                Language Threshold learner · {quote.disclosure}
              </figcaption>
            </figure>
          ))}
        </details>
      )}
    </section>
  );
}
