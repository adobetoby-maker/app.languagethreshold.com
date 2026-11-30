import test from "node:test";
import assert from "node:assert/strict";
import { checkGate } from "../src/lib/ai-gate.ts";
import { foundationAccess } from "../src/lib/core30-plan.ts";
test("free starter requires a resolved account and does not authorize AI", () => {
  assert.equal(
    foundationAccess("foundation-roofing", "core30", { loading: false, signedIn: false }),
    "sign-in",
  );
  assert.equal(
    foundationAccess("foundation-roofing", "core30", { loading: false, signedIn: true }),
    "free",
  );
  assert.equal(
    foundationAccess("foundation-roofing", "speak", { loading: false, signedIn: true }),
    "paid",
  );
  assert.equal(checkGate(false), "paywall");
  assert.equal(checkGate(true), "open");
});

import { developmentDemoAccess, scopedPaidAccess } from "../src/lib/starter-subscription-access.ts";
test("public starter cannot enable demo billing or reuse another account's paid grant", () => {
  assert.equal(developmentDemoAccess(false, undefined), false);
  assert.equal(developmentDemoAccess(false, "true"), false);
  assert.equal(developmentDemoAccess(true, "false"), false);
  const paid = {
    actor: "paid-user",
    resolvedActor: "paid-user",
    authLoading: false,
    loading: false,
    active: true,
  };
  assert.equal(scopedPaidAccess(paid), true);
  assert.equal(scopedPaidAccess({ ...paid, actor: "free-user" }), false);
  assert.equal(scopedPaidAccess({ ...paid, actor: null }), false);
  assert.equal(scopedPaidAccess({ ...paid, loading: true }), false);
  assert.equal(scopedPaidAccess({ ...paid, authLoading: true }), false);
});
