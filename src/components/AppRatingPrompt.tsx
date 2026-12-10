import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { useApp } from "@/state/app-state";
import { useAuth } from "@/state/auth-state";
import { useLessonsToday } from "@/hooks/use-practice-time";
import { useOwnerResource } from "@/components/owner/use-owner-resource";
import { appRatingFeedback, shouldAskForAppRating } from "@/lib/app-rating";

export function AppRatingPrompt() {
  const { user } = useAuth();
  return user ? <LearnerRating key={user.id} userId={user.id} /> : null;
}

function LearnerRating({ userId }: { userId: string }) {
  const { state } = useApp();
  const { isCurrentUser } = useAuth();
  const lessons = useLessonsToday();
  const request = useOwnerResource("/api/product-feedback", false);
  const [visible, setVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const id = useRef<string | null>(null);
  const inFlight = useRef(false);
  const storageKey = `lt.app-rating.v1.${userId}`;
  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      /* Storage may be unavailable. */
    }
    setVisible(shouldAskForAppRating(lessons, saved, Date.now()));
  }, [lessons, storageKey]);

  function remember(value: object) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* Keep this session usable. */
    }
  }

  if (!visible || !request.allowed || !["core30", "dashboard"].includes(state.currentTab))
    return null;
  return (
    <section
      aria-label="Rate Language Threshold"
      className="my-4 rounded-xl border border-border bg-card p-4 text-foreground"
    >
      {submitted ? (
        <div className="flex items-center justify-between gap-3">
          <p role="status">Thank you — your rating has been saved.</p>
          <button type="button" className="min-h-11 underline" onClick={() => setVisible(false)}>
            Close
          </button>
        </div>
      ) : (
        <form
          className="grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!rating || inFlight.current) return;
            inFlight.current = true;
            setNotice("");
            id.current ??= crypto.randomUUID();
            try {
              const result = await request.run<{ notice: string }>(
                appRatingFeedback(id.current, rating, comment),
              );
              if (!result || !isCurrentUser(userId)) return;
              remember({ submitted: true });
              setSubmitted(true);
            } catch (error) {
              if (isCurrentUser(userId))
                setNotice(
                  error instanceof Error
                    ? error.message
                    : "Your rating was not saved. Please try again.",
                );
            } finally {
              inFlight.current = false;
            }
          }}
        >
          <h2 className="text-lg font-semibold">How is Language Threshold working for you?</h2>
          <p className="text-sm">
            Choose 1 to 5 stars. Your rating is private feedback for our team.
          </p>
          <fieldset disabled={request.busy}>
            <legend className="sr-only">Overall rating: 1 is poor, 5 is excellent</legend>
            <div className="grid max-w-xs grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <label
                  key={value}
                  className="relative flex min-h-12 min-w-0 cursor-pointer items-center justify-center rounded-lg border border-border focus-within:ring-2 focus-within:ring-primary"
                >
                  <input
                    className="peer sr-only"
                    type="radio"
                    name="app-rating"
                    value={value}
                    checked={rating === value}
                    aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                    onChange={() => {
                      setRating(value);
                      id.current = null;
                    }}
                  />
                  <Star
                    aria-hidden="true"
                    className={value <= rating ? "h-6 w-6 fill-current text-gold-ink" : "h-6 w-6"}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-1 text-sm">
            Anything you would like us to improve? (optional)
            <textarea
              disabled={request.busy}
              rows={2}
              maxLength={1000}
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
                id.current = null;
              }}
              className="w-full rounded-lg border border-border bg-background p-3 text-foreground"
            />
          </label>
          {notice && <p role="alert">{notice}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!rating || request.busy}
              className="min-h-11 rounded-lg bg-primary px-4 text-primary-foreground disabled:opacity-50"
            >
              {request.busy ? "Saving…" : "Send rating"}
            </button>
            <button
              type="button"
              disabled={request.busy}
              className="min-h-11 underline"
              onClick={() => {
                remember({ dismissedAt: Date.now() });
                setVisible(false);
              }}
            >
              Not now
            </button>
            <a href="/feedback" className="min-h-11 content-center underline">
              More feedback options
            </a>
          </div>
        </form>
      )}
    </section>
  );
}
