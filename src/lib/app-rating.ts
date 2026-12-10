export const RATING_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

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
