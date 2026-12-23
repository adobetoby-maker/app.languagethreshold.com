// Explicit operator check: isolated internal account, no emails sent, always removed.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const env = parseEnv(readFileSync(".vercel/.env.production.local", "utf8"));
const keys = process.env.LT_QA_API_KEYS
  ? JSON.parse(readFileSync(process.env.LT_QA_API_KEYS, "utf8"))
  : [];
const base = env.SUPABASE_URL || "https://pollhlkgltdkdskdzsgd.supabase.co";
const key = env.SUPABASE_SERVICE_ROLE_KEY || keys.find((k) => k.name === "service_role")?.api_key;
const publicKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || keys.find((k) => k.name === "anon")?.api_key;
assert.ok(key && publicKey, "Secure QA auth credentials required");
const target = process.argv[2] ?? "https://app.languagethreshold.com";
const management = readFileSync("/Users/drive/.supabase/access-token", "utf8").trim();
async function api(path, body, bearer = key) {
  const r = await fetch(base + "/auth/v1/" + path, {
    method: "POST",
    headers: {
      apikey: bearer,
      Authorization: "Bearer " + bearer,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok) throw Error("Auth request failed: " + r.status + " " + (d.code ?? d.error_code ?? ""));
  return d;
}
async function age(id, hours) {
  const r = await fetch(
    "https://api.supabase.com/v1/projects/pollhlkgltdkdskdzsgd/database/query",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + management, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `update auth.users set recovery_sent_at=now()-interval '${hours} hours' where id='${id}'`,
      }),
    },
  );
  assert.equal(r.ok, true, "test-only recovery timestamp update");
}
let id, browser;
try {
  const suffix = randomBytes(8).toString("hex");
  const email = "adobetoby+resetqa-" + suffix + "@gmail.com";
  const initial = "Initial-" + randomBytes(16).toString("hex");
  const user = await api("admin/users", { email, password: initial, email_confirm: true });
  id = user.id;
  assert.match(id, /^[a-f0-9-]{36}$/);
  const link = await api("admin/generate_link", {
    type: "recovery",
    email,
    redirect_to: target + "/account/password",
  });
  assert.ok(link.hashed_token);
  await age(id, 23);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  let exchanges = 0;
  page.on("request", (r) => {
    if (r.url().includes("/auth/v1/verify")) exchanges++;
  });
  // A scanner GET cannot spend a token, and the browser must not exchange it on load.
  const scan = await fetch(target + "/account/password");
  assert.equal(scan.status, 200);
  await page.goto(target + "/account/password#recovery_token=" + link.hashed_token);
  await page
    .getByRole("button", { name: "Continue to reset password", exact: true })
    .waitFor({ timeout: 60000 });
  assert.equal(exchanges, 0, "no automatic token exchange");
  assert.equal(new URL(page.url()).hash, "", "recovery fragment removed from address bar");
  await page.getByRole("button", { name: "Continue to reset password", exact: true }).click();
  await page.getByLabel("New password", { exact: true }).waitFor({ timeout: 30000 });
  assert.equal(exchanges, 1, "one explicit recovery verification");
  const password = "Recovered-" + randomBytes(16).toString("hex");
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Save password", exact: true }).click();
  await page
    .getByText("Your password has been saved.", { exact: false })
    .waitFor({ timeout: 30000 });
  const login = await api("token?grant_type=password", { email, password }, publicKey);
  assert.equal(login.user.id, id);
  const replay = await fetch(base + "/auth/v1/verify", {
    method: "POST",
    headers: { apikey: publicKey, "Content-Type": "application/json" },
    body: JSON.stringify({ token_hash: link.hashed_token, type: "recovery" }),
  });
  assert.equal(replay.ok, false, "recovery link remains single use");
  const expired = await api("admin/generate_link", { type: "recovery", email });
  await age(id, 25);
  const tooLate = await fetch(base + "/auth/v1/verify", {
    method: "POST",
    headers: { apikey: publicKey, "Content-Type": "application/json" },
    body: JSON.stringify({ token_hash: expired.hashed_token, type: "recovery" }),
  });
  assert.equal(tooLate.ok, false, "25-hour-old link must expire");
  console.log(
    JSON.stringify({
      target,
      scannerGetSafe: true,
      noAutoExchange: true,
      twentyThreeHourLinkAccepted: true,
      passwordSaved: true,
      passwordLogin: true,
      singleUse: true,
      twentyFiveHourLinkRejected: true,
    }),
  );
} catch (error) {
  console.error(
    "Recovery verification failed:",
    String(error.message).replace(/[a-f0-9]{32,}/gi, "[redacted]"),
  );
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (id) {
    const r = await fetch(base + "/auth/v1/admin/users/" + id, {
      method: "DELETE",
      headers: { apikey: key, Authorization: "Bearer " + key },
    });
    console.log("Temporary test account removed:", r.ok);
  }
}
