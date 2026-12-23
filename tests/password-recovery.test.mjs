import assert from "node:assert/strict";
import test from "node:test";
import { loadModule } from "./helpers/bundle.mjs";
const m = await loadModule("src/lib/password-recovery.ts");
test("opening a recovery landing only reads and removes the fragment, without consuming it", () => {
  const calls = [];
  const token = "a".repeat(56);
  assert.equal(
    m.takeRecoveryToken(
      { hash: "#recovery_token=" + token, pathname: "/account/password", search: "" },
      { replaceState: (...args) => calls.push(args) },
    ),
    token,
  );
  assert.deepEqual(calls, [[null, "", "/account/password"]]);
});
test("ordinary signed-in and legacy callback links are left alone; malformed recovery data is removed", () => {
  const calls = [];
  const history = { replaceState: (...args) => calls.push(args) };
  assert.equal(
    m.takeRecoveryToken(
      { hash: "#access_token=legacy", pathname: "/account/password", search: "" },
      history,
    ),
    null,
  );
  assert.equal(calls.length, 0);
  assert.equal(
    m.takeRecoveryToken(
      { hash: "#recovery_token=invalid", pathname: "/account/password", search: "" },
      history,
    ),
    null,
  );
  assert.equal(calls.length, 1);
});
test("explicit confirmation exchanges only a recovery token and requires a session", async () => {
  const calls = [];
  const client = {
    auth: {
      verifyOtp: async (args) => {
        calls.push(args);
        return { data: { session: {}, user: { id: "learner" } }, error: null };
      },
    },
  };
  assert.equal(await m.confirmPasswordRecovery(client, "test-token"), true);
  assert.deepEqual(calls, [{ token_hash: "test-token", type: "recovery" }]);
  client.auth.verifyOtp = async () => ({
    data: { session: null, user: null },
    error: { message: "expired" },
  });
  assert.equal(await m.confirmPasswordRecovery(client, "used-token"), false);
});
