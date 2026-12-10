import test from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./helpers/bundle.mjs";
const {
  shouldAskForAppRating,
  appRatingFeedback,
  RATING_COOLDOWN_MS,
  RatingConversation,
  publicAppRatingSummary,
} = await loadModule("src/lib/app-rating.ts");
const { feedbackInput } = await loadModule("src/lib/reddit-offer.ts");
const { productFeedbackMessage } = await loadModule("src/lib/product-feedback.ts");

test("rating prompts wait for learning, respect dismissal expiry and stop after submission", () => {
  const now = 1800000000000;
  assert.equal(shouldAskForAppRating(null, null, now), false);
  assert.equal(shouldAskForAppRating(0, null, now), false);
  assert.equal(shouldAskForAppRating(1, null, now), true);
  assert.equal(
    shouldAskForAppRating(1, JSON.stringify({ dismissedAt: now - RATING_COOLDOWN_MS + 1 }), now),
    false,
  );
  assert.equal(
    shouldAskForAppRating(1, JSON.stringify({ dismissedAt: now - RATING_COOLDOWN_MS }), now),
    true,
  );
  assert.equal(shouldAskForAppRating(100, JSON.stringify({ submitted: true }), now), false);
  assert.equal(shouldAskForAppRating(1, "broken", now), true);
});

test("all five scores save through the existing feedback contract without a comment or public consent", () => {
  for (let rating = 1; rating <= 5; rating++) {
    const payload = appRatingFeedback("00000000-0000-4000-8000-000000000101", rating, "");
    const parsed = feedbackInput.parse(payload);
    assert.equal(parsed.rating, rating);
    assert.equal(parsed.testimonialConsent, false);
    const stored = productFeedbackMessage(parsed);
    assert.match(stored, new RegExp(`Overall rating: ${rating}/5`));
    assert.match(stored, /private feedback only/);
    assert.ok(stored.length >= 10 && stored.length <= 4000);
  }
});

test("optional comments preserve content and retries preserve the supplied id", () => {
  const id = "00000000-0000-4000-8000-000000000101";
  const first = appRatingFeedback(id, 2, "  Please improve lesson navigation.  ");
  assert.deepEqual(appRatingFeedback(id, 2, "  Please improve lesson navigation.  "), first);
  assert.match(
    productFeedbackMessage(feedbackInput.parse(first)),
    /Please improve lesson navigation\./,
  );
  for (const rating of [0, 6, 1.5])
    assert.equal(feedbackInput.safeParse(appRatingFeedback(id, rating, "")).success, false);
});

test("public stars stay hidden until ten reviews, regardless of the score", () => {
  for (const count of [0, 1, 8, 9])
    assert.equal(publicAppRatingSummary({ count, average: 5 }), null);
  for (const average of [1, 2.7, 5])
    assert.deepEqual(publicAppRatingSummary({ count: 10, average }), { count: 10, average });
  for (const value of [
    null,
    {},
    { count: 10, average: NaN },
    { count: 10, average: 6 },
    { count: 10.5, average: 4 },
  ])
    assert.equal(publicAppRatingSummary(value), null);
});

test("a chat can continue beyond three exchanges and finishes only explicitly after success", () => {
  const session = new RatingConversation();
  for (let n = 0; n < 5; n++) {
    const attempt = session.begin();
    assert.equal(session.ready, false);
    session.settle(attempt, true);
    if (n < 2) assert.equal(session.finish(), false);
  }
  assert.equal(session.ready, true);
  const failed = session.begin();
  session.settle(failed, false);
  assert.equal(session.finish(), false);
  const interrupted = session.begin();
  const retry = session.begin();
  session.settle(interrupted, true);
  assert.equal(session.ready, false);
  session.settle(retry, true);
  assert.equal(session.finish(), true);
  assert.equal(session.finish(), false);
  assert.equal(session.ready, false);
});
