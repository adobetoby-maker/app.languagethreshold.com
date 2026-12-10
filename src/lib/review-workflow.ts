import { z } from "zod";
export const reviewSurvey = z.object({
  termsRating: z.number().int().min(1).max(5).optional(),
  learningMethodAvailable: z.enum(["yes", "partly", "no"]).optional(),
  medicalRole: z.string().trim().max(120).optional(),
  expansion: z.string().trim().max(500).optional(),
  testimonial: z.string().trim().max(1000).optional(),
});
export type ReviewSurvey = z.infer<typeof reviewSurvey>;
export const EMPTY_REVIEW_SURVEY: ReviewSurvey = {};
export function medicalReviewInvitation(minutes: number, invitationId: string) {
  if (!Number.isFinite(minutes) || minutes < 1)
    throw new Error("Recorded practice time is required.");
  const id = z.string().uuid().parse(invitationId);
  return {
    subject: "Help shape Language Threshold for medical professionals",
    body: `You’ve used Language Threshold for about ${Math.floor(minutes)} minutes in the last 30 days. Would you give us an honest review?\n\nWe especially want to understand what medical professionals need. Please tell us:\n• How easy is the app to use?\n• Does it include the depth of medical terminology you need?\n• Is your preferred learning method available?\n• What would you like us to expand?\n• Any other feedback, and your overall star rating.\n\nShare your feedback here:\nhttps://app.languagethreshold.com/feedback?invitation=${id}\n\nThere is a separate, optional box for a review we may publish on our website. If we use your review, we’ll gift you one month of app access. Any honest opinion is welcome; the gift does not depend on a positive star rating. Your private feedback will stay private.\n\nThank you for helping us build something useful.\nLanguage Threshold`,
  };
}
export const HABIT_EMAIL = {
  subject: "Make a little language practice part of your day",
  body: `A small, repeatable session can help you build a learning habit. Choose a time that already fits your day — after breakfast, during a break, or before you head home — and start with five minutes.\n\nOpen Language Threshold:\nhttps://app.languagethreshold.com/?tab=core30\n\nTo set a daily practice reminder, open your Dashboard and find Daily practice reminders. Choose your language and a time that works for you, then enable reminders. On iPhone, add the app to your Home Screen and open it there before enabling notifications.\n\nSet up your reminder:\nhttps://app.languagethreshold.com/?tab=dashboard#daily-practice-reminder\n\nTry a short Study session, practise speaking, or keep a useful conversation going. Pick the method you’re most likely to return to tomorrow.\n\nLanguage Threshold`,
};
export const ownerReviewAction = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("draft_invitation"),
      userId: z.string().uuid(),
      id: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal("send_invitation"),
      id: z.string().uuid(),
      recipient: z.string().email(),
      confirm: z.literal(true),
    })
    .strict(),
  z
    .object({
      action: z.literal("publish_and_gift"),
      feedbackId: z.string().uuid(),
      confirm: z.literal(true),
    })
    .strict(),
  z.object({ action: z.literal("habit_enabled"), enabled: z.boolean() }).strict(),
]);
