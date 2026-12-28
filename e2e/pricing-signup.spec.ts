import { expect, test, type Page } from "@playwright/test";

// A signed-out buyer must reach payment for the plan they picked. Accounts, plans and Stripe are
// all stand-ins here: nothing reaches the real sign-in service, database or payment provider.

const USER_ID = "00000000-0000-4000-8000-000000000f02";
const EMAIL = "buyer-e2e@example.test";
const STRIPE = "https://checkout.stripe.com/c/pay/cs_test_e2e";

// A brand-new visitor, not the onboarded browser the other specs share.
test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 45_000 });

const user = {
  id: USER_ID,
  aud: "authenticated",
  role: "authenticated",
  email: EMAIL,
  app_metadata: { provider: "email" },
  user_metadata: {},
  identities: [{ id: USER_ID, provider: "email" }],
  created_at: "2026-01-01T00:00:00.000Z",
};
function session() {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  const claims = { sub: USER_ID, aud: "authenticated", role: "authenticated", email: EMAIL, exp };
  return {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}.e2e`,
    refresh_token: "e2e-refresh",
    token_type: "bearer",
    expires_in: 60 * 60 * 24,
    expires_at: exp,
    user,
  };
}
/** What a confirmation email or Google adds to the end of the return address. */
const signedInHash = () => {
  const s = session();
  return (
    "#" +
    new URLSearchParams({
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_in: String(s.expires_in),
      expires_at: String(s.expires_at),
      token_type: "bearer",
      type: "signup",
    })
  );
};

async function standIns(page: Page, plan: "active" | null = null) {
  const seen = { signupReturn: "", googleReturn: "", checkouts: [] as { priceId: string }[] };
  await page.route(/\/(auth|rest|functions|storage)\/v1\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/auth/v1/signup")) {
      seen.signupReturn = url.searchParams.get("redirect_to") ?? "";
      return route.fulfill({ json: { ...user, confirmation_sent_at: new Date().toISOString() } });
    }
    if (url.pathname.endsWith("/auth/v1/authorize")) {
      seen.googleReturn = url.searchParams.get("redirect_to") ?? "";
      return route.fulfill({ contentType: "text/html", body: "Google stand-in" });
    }
    if (url.pathname.endsWith("/auth/v1/token")) return route.fulfill({ json: session() });
    if (url.pathname.endsWith("/auth/v1/user")) return route.fulfill({ json: user });
    if (url.pathname.endsWith("/rest/v1/profiles")) {
      // Slow on purpose: checkout must wait for this answer, not act on the empty state before it.
      await new Promise((done) => setTimeout(done, 1500));
      return route.fulfill({ json: { data: plan ? { subscription_status: plan } : {} } });
    }
    return route.fulfill({ json: null });
  });
  await page.route("**/api/team-entitlement", (route) => route.fulfill({ json: { active: false } }));
  await page.route("**/api/reddit-offer", (route) => route.fulfill({ json: { redemption: null } }));
  await page.route("**/api/create-checkout", (route) => {
    seen.checkouts.push(route.request().postDataJSON());
    return route.fulfill({ json: { url: STRIPE } });
  });
  await page.route("https://checkout.stripe.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Payment page stand-in</h1>" }),
  );
  return seen;
}

const plan = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function choose(page: Page, name: string) {
  await page.goto("/pricing");
  await expect(plan(page, name)).toBeEnabled();
  await plan(page, name).click();
  await expect(page.getByRole("dialog")).toContainText("Create your account");
}

test("a new buyer creates an account on the pricing page and the email link keeps their plan", async ({
  page,
}) => {
  const seen = await standIns(page);
  await choose(page, "Choose Individual annual");
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder(/^Password/).fill("not-a-real-password");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Check your email");
  const back = new URL(seen.signupReturn);
  expect(back.pathname + back.search).toBe("/pricing?plan=annual&checkout=1");
  expect(seen.checkouts).toHaveLength(0);
});

test("the email link opens payment for that plan once, and Back does not reopen it", async ({
  page,
}) => {
  const seen = await standIns(page);
  await page.goto("/pricing?plan=annual&checkout=1" + signedInHash());
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(1);
  const annual = seen.checkouts[0].priceId;
  await page.goBack();
  await expect(plan(page, "Choose Individual annual")).toBeEnabled();
  await expect(page).toHaveURL(/\/pricing\?plan=annual$/);
  await page.waitForTimeout(2500);
  expect(seen.checkouts).toHaveLength(1);
  // The other plans are different prices, so a mix-up would show here.
  await plan(page, "Choose Family annual").click();
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts[1].priceId).not.toBe(annual);
});

test("someone with an account signs in and goes straight to payment", async ({ page }) => {
  const seen = await standIns(page);
  await choose(page, "Choose Family monthly");
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder("Password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(1);
});

test("an existing subscriber who signs in is never sent to pay again", async ({ page }) => {
  const seen = await standIns(page, "active");
  await choose(page, "Choose Individual monthly");
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder("Password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("You have an active subscription.")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(seen.checkouts).toHaveLength(0);
  await expect(page).toHaveURL(/\/pricing\?plan=monthly$/);
});

test("Google sign-in is told to come back to the chosen plan", async ({ page }) => {
  const seen = await standIns(page);
  await choose(page, "Choose Family annual");
  await page.getByRole("button", { name: "Google" }).click();
  await expect.poll(() => seen.googleReturn).not.toBe("");
  const back = new URL(seen.googleReturn);
  expect(back.pathname + back.search).toBe("/pricing?plan=family&checkout=1");
});

test("closing the window leaves the buyer on the plans, and a used link offers sign-in", async ({
  page,
}) => {
  const seen = await standIns(page);
  await choose(page, "Choose Individual monthly");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/pricing\?plan=monthly$/);
  await page.waitForTimeout(1000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/pricing?plan=annual&checkout=1#error=access_denied&error_code=otp_expired");
  await expect(page.getByRole("dialog")).toContainText("Welcome back");
  expect(seen.checkouts).toHaveLength(0);
});

test("a tab in the background does not open a second payment page", async ({ page }) => {
  const seen = await standIns(page);
  await page.addInitScript(() =>
    Object.defineProperty(document, "visibilityState", { get: () => "hidden" }),
  );
  await page.goto("/pricing?plan=annual&checkout=1" + signedInHash());
  await expect(page).toHaveURL(/\/pricing\?plan=annual$/);
  await expect(plan(page, "Choose Individual annual")).toBeEnabled();
  await page.waitForTimeout(1500);
  expect(seen.checkouts).toHaveLength(0);
});

test("Sign in on a locked lesson opens the sign-in window", async ({ page }) => {
  test.skip(
    process.env.VITE_DEMO_MODE !== "false",
    "Development builds unlock every lesson. Run with VITE_DEMO_MODE=false to see the paywall.",
  );
  await standIns(page);
  await page.goto("/?tab=core30&module=roofing&target=Spanish&native=English&lesson=15");
  await page.getByText("Already subscribed?").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("dialog")).toContainText("Welcome back");
});
