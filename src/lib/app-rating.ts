export const RATING_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
export const APP_RATING_COMPLETED = "lt:rating-session-completed";
export const APP_RATING_SAVED = "lt:app-rating-saved";
export const MIN_PUBLIC_APP_REVIEWS = 10;
export type RatingSessionKind = "study" | "speak" | "chat";
export type CompletedRatingSession = { kind: RatingSessionKind; userId: string; sessionId: string };

export function notifyRatingSessionCompleted(kind: RatingSessionKind, userId: string | null) {
  if (!userId || typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CompletedRatingSession>(APP_RATING_COMPLETED, {
      detail: { kind, userId, sessionId: crypto.randomUUID() },
    }),
  );
}

/** A conversation ends successfully only after three full exchanges and an explicit finish. */
export class RatingConversation {
  private attempt = 0;
  private exchanges = 0;
  private pending = false;
  private lastSucceeded = false;
  private finished = false;
  begin() {
    this.pending = true;
    this.lastSucceeded = false;
    return ++this.attempt;
  }
  settle(attempt: number, succeeded: boolean) {
    if (this.finished || attempt !== this.attempt || !this.pending) return;
    this.pending = false;
    this.lastSucceeded = succeeded;
    if (succeeded) this.exchanges++;
  }
  get ready() {
    return !this.finished && !this.pending && this.lastSucceeded && this.exchanges >= 3;
  }
  finish() {
    if (!this.ready) return false;
    this.finished = true;
    return true;
  }
}

export function publicAppRatingSummary(value: unknown): { count: number; average: number } | null {
  if (!value || typeof value !== "object") return null;
  const { count, average } = value as { count?: unknown; average?: unknown };
  return typeof count === "number" &&
    Number.isInteger(count) &&
    count >= MIN_PUBLIC_APP_REVIEWS &&
    typeof average === "number" &&
    Number.isFinite(average) &&
    average >= 1 &&
    average <= 5
    ? { count, average }
    : null;
}

export function shouldAskForAppRating(
  lessonsToday: number | null,
  saved: string | null,
  now: number,
) {
  if (lessonsToday === null || lessonsToday < 1) return false;
  if (!saved) return true;
  try {
    const record = JSON.parse(saved);
    if (record.submitted === true) return false;
    return !Number.isFinite(record.dismissedAt) || now - record.dismissedAt >= RATING_COOLDOWN_MS;
  } catch {
    return true;
  }
}

export function appRatingFeedback(id: string, rating: number, comment: string) {
  return {
    id,
    category: "experience" as const,
    rating,
    message: comment.trim()
      ? `App rating feedback: ${comment.trim()}`
      : "Language Threshold app rating.",
    testimonialConsent: false,
  };
}
