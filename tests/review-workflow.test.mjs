import test from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./helpers/bundle.mjs";
const { medicalReviewInvitation, HABIT_EMAIL, ownerReviewAction } = await loadModule(
  "src/lib/review-workflow.ts",
);
const { feedbackInput } = await loadModule("src/lib/reddit-offer.ts");
const { productFeedbackMessage } = await loadModule("src/lib/product-feedback.ts");
const ID = "00000000-0000-4000-8000-000000000101";
test("standard medical review invitation uses recorded minutes and separates the voluntary gift from star score", () => {
  const email = medicalReviewInvitation(37.8, ID);
  assert.match(email.body, /37 minutes in the last 30 days/);
  assert.match(email.body, new RegExp(`invitation=${ID}`));
  assert.match(email.body, /gift does not depend on a positive star rating/);
  assert.match(email.body, /medical professionals/);
  assert.throws(() => medicalReviewInvitation(0, ID));
  assert.throws(() => medicalReviewInvitation(NaN, ID));
});
test("signup habit template links to actual reminder settings and offers a short repeatable habit", () => {
  assert.match(HABIT_EMAIL.body, /five minutes/);
  assert.match(HABIT_EMAIL.body, /tab=dashboard#daily-practice-reminder/);
  assert.match(HABIT_EMAIL.body, /Home Screen/);
});
test("all medical survey fields survive validation, including low scores and absent learning methods", () => {
  const fields = {
    id: ID,
    category: "experience",
    message: "Please expand the terms.",
    rating: 1,
    easeRating: 2,
    termsRating: 1,
    learningMethodAvailable: "no",
    medicalRole: "Nurse",
    expansion: "More ICU handoffs",
    testimonial: "This review should remain distinct from my private feedback.",
    testimonialConsent: true,
    invitationId: ID,
  };
  const parsed = feedbackInput.parse(fields);
  const stored = productFeedbackMessage(parsed);
  assert.match(stored, /Depth of terminology: 1\/5/);
  assert.match(stored, /Learning method available: no/);
  assert.match(stored, /Website review:/);
  const privateOnly = productFeedbackMessage({ ...parsed, testimonialConsent: false });
  assert.doesNotMatch(privateOnly, /Website review:/);
  assert.equal(feedbackInput.safeParse({ ...fields, termsRating: 6 }).success, false);
});
test("owner actions reject missing confirmation, spoofed fields and invalid recipients", () => {
  assert.equal(
    ownerReviewAction.safeParse({ action: "publish_and_gift", feedbackId: ID }).success,
    false,
  );
  assert.equal(
    ownerReviewAction.safeParse({ action: "publish_and_gift", feedbackId: ID, confirm: true })
      .success,
    true,
  );
  assert.equal(
    ownerReviewAction.safeParse({
      action: "send_invitation",
      id: ID,
      recipient: "wrong",
      confirm: true,
    }).success,
    false,
  );
  assert.equal(
    ownerReviewAction.safeParse({ action: "draft_invitation", id: ID, userId: ID, minutes: 999 })
      .success,
    false,
  );
});
