import { expect, test, type Page } from "@playwright/test";

// A signed-out buyer must reach payment for the plan they picked. Accounts, plans and Stripe are
// all stand-ins here: nothing reaches the real sign-in service, database or payment provider.

const USER_ID = "00000000-0000-4000-8000-000000000f02";
const EMAIL = "buyer-e2e@example.test";
const CHOOSE_AGAIN = "You're signed in. Choose your plan to continue to checkout.";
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

type Lookups = {
  plan?: string;
  profile?: "fails" | "no row" | "never answers";
  team?: "fails";
  apple?: "fails";
};
async function standIns(page: Page, lookups: Lookups = {}) {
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
      if (lookups.profile === "never answers") return;
      if (lookups.profile === "fails")
        return route.fulfill({ status: 500, json: { code: "XX000", message: "stand-in failure" } });
      if (lookups.profile === "no row")
        return route.fulfill({ status: 406, json: { code: "PGRST116", message: "0 rows" } });
      const { plan } = lookups;
      return route.fulfill({ json: { data: plan ? { subscription_status: plan } : {} } });
    }
    if (url.pathname.endsWith("/rpc/my_v4_apple_plan") && lookups.apple === "fails")
      return route.fulfill({ status: 500, json: { code: "XX000", message: "stand-in failure" } });
    return route.fulfill({ json: null });
  });
  await page.route(/\/api\/team-entitlement(\?|$)/, (route) =>
    lookups.team === "fails"
      ? route.fulfill({ status: 503, json: { error: "stand-in failure" } })
      : route.fulfill({ json: { active: false } }),
  );
  await page.route("**/api/reddit-offer", (route) => route.fulfill({ json: { redemption: null } }));
  await page.route("**/api/create-checkout", (route) => {
    seen.checkouts.push(route.request().postDataJSON());
    return route.fulfill({ json: { url: STRIPE } });
  });
  await page.route(/^https:\/\/(checkout|buy)\.stripe\.com\//, (route) =>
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
  expect(back.pathname + back.search).toBe("/pricing?buy=annual");
  expect(seen.checkouts).toHaveLength(0);
});

test("the email link opens payment for that plan once, and Back does not reopen it", async ({
  page,
}) => {
  const seen = await standIns(page);
  await page.goto("/pricing?buy=annual" + signedInHash());
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(1);
  const annual = seen.checkouts[0].priceId;
  await page.goBack();
  await expect(plan(page, "Choose Individual annual")).toBeEnabled();
  await expect(page).toHaveURL(/\/pricing#?$/);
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
  const seen = await standIns(page, { plan: "active" });
  await choose(page, "Choose Individual monthly");
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder("Password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("You have an active subscription.")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(seen.checkouts).toHaveLength(0);
  await expect(page).toHaveURL(/\/pricing#?$/);
});

const unsure: [string, Lookups][] = [
  ["the plan lookup fails", { profile: "fails" }],
  ["the team lookup fails", { team: "fails" }],
  ["the Apple plan lookup fails", { apple: "fails" }],
  ["the plan lookup never answers", { profile: "never answers" }],
  ["the last renewal payment failed", { plan: "past_due" }],
  ["the subscription is paused", { plan: "paused" }],
];
for (const [when, lookups] of unsure) {
  test(`payment does not open by itself when ${when}`, async ({ page }) => {
    const seen = await standIns(page, lookups);
    await page.goto("/pricing?buy=annual" + signedInHash());
    const message = page.getByRole("alert").filter({ hasText: "already has a plan" });
    await expect(message).toBeInViewport({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/pricing#?$/);
    expect(seen.checkouts).toHaveLength(0);
    // A real new buyer is not stuck: choosing the plan again still works.
    await plan(page, "Choose Individual annual").click();
    await expect(page).toHaveURL(STRIPE);
  });
}

const freeToBuy: [string, Lookups][] = [
  ["a brand-new account with no profile yet", { profile: "no row" }],
  ["someone whose old subscription was canceled", { plan: "canceled" }],
];
for (const [who, lookups] of freeToBuy) {
  test(`payment opens for ${who}`, async ({ page }) => {
    const seen = await standIns(page, lookups);
    await page.goto("/pricing?buy=annual" + signedInHash());
    await expect(page).toHaveURL(STRIPE);
    expect(seen.checkouts).toHaveLength(1);
  });
}

test("going Back past Google does not reopen payment, and choosing again does", async ({
  page,
}) => {
  const seen = await standIns(page);
  await choose(page, "Choose Individual annual");
  const start = page.url();
  await page.getByRole("button", { name: "Google" }).click();
  await expect.poll(() => seen.googleReturn).not.toBe("");
  await page.goto(seen.googleReturn + signedInHash());
  await expect(page).toHaveURL(STRIPE);
  // The page the buyer left for Google still has the plan in its address.
  await page.goto(start);
  await expect(page.getByRole("alert")).toHaveText(CHOOSE_AGAIN);
  await expect(page).toHaveURL(/\/pricing#?$/);
  await page.waitForTimeout(1500);
  expect(seen.checkouts).toHaveLength(1);
  await plan(page, "Choose Individual annual").click();
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(2);
});

test("Google sign-in is told to come back to the chosen plan", async ({ page }) => {
  const seen = await standIns(page);
  await choose(page, "Choose Family annual");
  await page.getByRole("button", { name: "Google" }).click();
  await expect.poll(() => seen.googleReturn).not.toBe("");
  const back = new URL(seen.googleReturn);
  expect(back.pathname + back.search).toBe("/pricing?buy=family");
});

test("closing the window leaves the buyer on the plans, and a used link offers sign-in", async ({
  page,
}) => {
  const seen = await standIns(page);
  await choose(page, "Choose Individual monthly");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/pricing#?$/);
  await page.waitForTimeout(1000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/pricing?buy=annual#error=access_denied&error_code=otp_expired");
  await expect(page.getByRole("dialog")).toContainText("Welcome back");
  expect(seen.checkouts).toHaveLength(0);
});

test("a tab in the background does not open a second payment page", async ({ page }) => {
  const seen = await standIns(page);
  await page.addInitScript(() =>
    Object.defineProperty(document, "visibilityState", { get: () => "hidden" }),
  );
  await page.goto("/pricing?buy=annual" + signedInHash());
  await expect(page).toHaveURL(/\/pricing#?$/);
  await expect(plan(page, "Choose Individual annual")).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveText(CHOOSE_AGAIN);
  await page.waitForTimeout(1500);
  expect(seen.checkouts).toHaveLength(0);
});

test("with email open in a second window, only the window with the link opens payment", async ({
  page,
  context,
}) => {
  // Both windows are in view here, as they are side by side on a desk.
  const first = await standIns(page);
  await choose(page, "Choose Individual annual");
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder(/^Password/).fill("not-a-real-password");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Check your email");
  const link = await context.newPage();
  const second = await standIns(link);
  await link.goto(first.signupReturn + signedInHash());
  await expect(link).toHaveURL(STRIPE);
  await expect(page.getByRole("alert")).toHaveText(CHOOSE_AGAIN);
  await page.waitForTimeout(1500);
  expect([first.checkouts.length, second.checkouts.length]).toEqual([0, 1]);
});

test("a wrong password, then the right one, still goes on to payment", async ({ page }) => {
  const seen = await standIns(page);
  await page.route("**/auth/v1/token**", (route) =>
    route.fulfill({ status: 400, json: { code: "invalid_credentials", msg: "Invalid login" } }),
  );
  await choose(page, "Choose Individual annual");
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await page.getByPlaceholder("Email").fill(EMAIL);
  await page.getByPlaceholder("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Incorrect email or password.");
  await page.unroute("**/auth/v1/token**");
  await page.getByPlaceholder("Password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(1);
});

test("a second press while Stripe loads cannot replace the page being opened", async ({ page }) => {
  const seen = await standIns(page);
  await page.route(STRIPE, async (route) => {
    await new Promise((done) => setTimeout(done, 4000));
    await route.fulfill({ contentType: "text/html", body: "<h1>Payment page stand-in</h1>" });
  });
  await page.goto("/pricing" + signedInHash());
  await expect(plan(page, "Choose Individual annual")).toBeEnabled();
  // Pressed from inside the page, because Playwright waits for a navigation before it clicks.
  await page.evaluate(() => {
    const press = () =>
      [...document.querySelectorAll("button")]
        .find((button) => /^Choose Individual (annual|monthly)/.test(button.textContent ?? ""))
        ?.click();
    press();
    setTimeout(press, 1500);
  });
  await expect(page).toHaveURL(STRIPE);
  expect(seen.checkouts).toHaveLength(1);
});

test("a buyer who already has a plan is told why checkout did not open", async ({ page }) => {
  await standIns(page);
  const reason =
    "Your account already has a plan, so we didn't open checkout. You have not been charged. To change your plan, email support@languagethreshold.com.";
  await page.route("**/api/create-checkout", (route) =>
    route.fulfill({ status: 409, json: { error: reason } }),
  );
  await page.goto("/pricing?buy=annual" + signedInHash());
  await expect(page.getByRole("alert")).toHaveText(reason);
  await expect(page).toHaveURL(/\/pricing#?$/);
});

test("Switch to annual and Gift never open a second subscription", async ({ page }) => {
  await standIns(page, { plan: "active" });
  await page.goto("/account" + signedInHash());
  for (const name of [/ask to switch/i, /ask about a gift/i])
    await expect(page.getByRole("link", { name })).toHaveAttribute(
      "href",
      /^mailto:support@languagethreshold\.com\?subject=/,
    );
  await expect(page.locator('a[href*="buy.stripe.com"]')).toHaveCount(0);
});

test("the Junior plan waits for a press, because the app cannot tell if it was already bought", async ({
  page,
}) => {
  await standIns(page);
  await page.goto("/pricing?buy=junior" + signedInHash());
  await expect(page.getByRole("alert")).toHaveText(CHOOSE_AGAIN);
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/\/pricing#?$/);
  await plan(page, "Continue to checkout").click();
  await expect(page).toHaveURL(/^https:\/\/buy\.stripe\.com\//);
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
