import { expect, test } from "@playwright/test";
import { appUrl, profileKey } from "./app-state";
import { toCrossJSON } from "seroval";
import { mkdirSync } from "node:fs";
// @dev-only: all account, document and definition data is synthetic; no model calls.
const userId = "00000000-0000-4000-8000-0000000000aa";
const docId = "00000000-0000-4000-8000-0000000000bb";

test.beforeEach(async ({ page }) => {
  test.setTimeout(45000);
  test.skip(!!process.env.E2E_BASE_URL?.includes("languagethreshold.com"));
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const session = {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: userId, aud: "authenticated", role: "authenticated", exp })}.fixture`,
    refresh_token: "fixture",
    token_type: "bearer",
    expires_at: exp,
    expires_in: 86400,
    user: {
      id: userId,
      aud: "authenticated",
      role: "authenticated",
      email: "reader@example.test",
      app_metadata: { provider: "email" },
      user_metadata: {},
      created_at: "2026-01-01T00:00:00Z",
    },
  };
  await page.addInitScript((s) => {
    localStorage.setItem("sb-pollhlkgltdkdskdzsgd-auth-token", JSON.stringify(s));
  }, session);
  await page.route("**/auth/v1/**", (route) => route.fulfill({ json: session.user }));
  await page.route("**/rest/v1/**", (route) => route.fulfill({ json: [] }));
});

test("private document words open, close, retry and reopen after reload", async ({ page }) => {
  let calls = 0;
  let failNext = false;
  await page.route("**/api/documents", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        json: {
          canManageDocuments: true,
          teamManaged: false,
          documents: [
            {
              access: "owned",
              id: docId,
              title: "Practice safety sheet",
              source_language: "English",
              target_language: "Spanish",
              sentences: [
                {
                  en: "Do not use damaged equipment.",
                  target: "No use nuvex zaltro. Use una escalera.",
                  definitions: [
                    {
                      side: "target",
                      word: "zaltro",
                      card: {
                        headword: "zaltro",
                        meaning: "Damaged; not in good condition.",
                        grammar: "",
                        context: "",
                      },
                    },
                  ],
                },
              ],
              created_at: "2026-10-25T00:00:00Z",
            },
          ],
          limit: 10,
          monthlyRemaining: 49863,
          purchasedRemaining: 0,
          hasBilling: false,
          storageSubscription: false,
          storagePaidUntil: null,
        },
      });
    calls++;
    const data = route.request().postDataJSON();
    expect(data).toMatchObject({
      action: "lookup",
      id: docId,
      passage: 0,
      side: "target",
      word: "nuvex",
    });
    if (failNext) {
      failNext = false;
      return route.fulfill({ status: 503, json: { error: "Please retry this definition." } });
    }
    return route.fulfill({
      json: {
        card: {
          headword: "nuvex",
          meaning: "Equipment: tools used for a task.",
          grammar: "A masculine singular noun.",
          context: "Here it refers to equipment used on the job.",
        },
        cached: calls > 1,
      },
    });
  });
  await page.goto("/documents", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Practice safety sheet/ }).click();
  await page.getByRole("button", { name: "Define escalera", exact: true }).click();
  await expect(page.getByRole("region", { name: "Practice this word" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Practice this word" }).getByRole("link").first(),
  ).toHaveAttribute("href", /lesson=/);
  expect(calls).toBe(0);
  await page.getByRole("button", { name: "Close definition" }).click();
  await page.getByRole("button", { name: "Define zaltro", exact: true }).click();
  await expect(page.getByText("Damaged; not in good condition.")).toBeVisible();
  expect(calls).toBe(0);
  await page.getByRole("button", { name: "Close definition" }).click();
  await page.getByRole("button", { name: "Define nuvex", exact: true }).click();
  await expect(page.getByText("Equipment: tools used for a task.")).toBeVisible();
  await page.getByRole("button", { name: "Close definition" }).click();
  await expect(page.getByText("Equipment: tools used for a task.")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: /Practice safety sheet/ }).click();
  await page.getByRole("button", { name: "Define zaltro", exact: true }).click();
  await expect(page.getByText("Damaged; not in good condition.")).toBeVisible();
  expect(calls).toBe(1);
  await page.getByRole("button", { name: "Close definition" }).click();
  await page.getByRole("button", { name: "Define nuvex", exact: true }).click();
  await expect(page.getByText("Equipment: tools used for a task.")).toBeVisible();
  await expect(page.getByText("49,863", { exact: false })).toBeVisible();
  const width = await page.evaluate(() => ({
    viewport: innerWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
  mkdirSync("output/document-reader-review", { recursive: true });
  await page.screenshot({
    path: `output/document-reader-review/word-definition-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Close definition" }).click();
  failNext = true;
  await page.getByRole("button", { name: "Define nuvex", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Please retry");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("Equipment: tools used for a task.")).toBeVisible();
});

test("an empty Samoan Reader offers My Texts and opens the first file after upload", async ({
  page,
}) => {
  test.skip(/^https?:\/\/(?!localhost|127\.0\.0\.1)/.test(process.env.E2E_BASE_URL ?? ""));
  const module = "foundation-samoan-basics-sm";
  await page.addInitScript(
    ({ key, userId, module }) => {
      localStorage.setItem("lt.languageChosen", "1");
      if (!localStorage.getItem(key)) {
        localStorage.setItem(
          key,
          JSON.stringify({
            schema: 1,
            userId,
            data: {
              onboardingComplete: true,
              activeModuleId: module,
              selectedLanguage: "Samoan",
              nativeLanguage: "English",
              currentTab: "reader",
              purchasedModules: [module],
            },
          }),
        );
      }
    },
    { key: profileKey(userId), userId, module },
  );
  const passage = "Hello there! How are you?";
  let translationCount = 0;
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    if (body.includes("Talofa") && body.includes("word")) {
      return route.fulfill({
        contentType: "application/json",
        headers: { "x-tss-serialized": "true" },
        body: JSON.stringify(
          toCrossJSON({
            result: {
              card: {
                headword: "Talofa",
                baseDefinition: "Hello",
                partOfSpeech: "greeting",
                phonetic: "",
                conjugationNote: "",
                contextNuance: "A greeting",
                exampleSentence: "Talofa lava!",
                exampleTranslation: "Hello there!",
              },
              error: null,
            },
            error: undefined,
            context: Object.create(null),
          }),
        ),
      });
    }
    if (!body.includes(passage)) return route.continue();
    expect(body).toContain("Samoan");
    translationCount++;
    return route.fulfill({
      contentType: "application/json",
      headers: { "x-tss-serialized": "true" },
      body: JSON.stringify(
        toCrossJSON({
          result: {
            data: {
              detectedLanguage: "English",
              leftPaneText: ["Hello there!", "How are you?"],
              rightPaneText: ["Talofa lava!", "O ā mai oe?"],
            },
            error: null,
          },
          error: undefined,
          context: Object.create(null),
        }),
      ),
    });
  });
  await page.goto(appUrl({ module, target: "Samoan", tab: "reader" }));
  const empty = page.getByRole("region", { name: "My Texts" });
  await expect(empty).toBeVisible();
  const add = empty.getByRole("button", { name: "Add Text or Book" });
  await expect(add).toBeInViewport();
  await empty.getByRole("button", { name: "Open Library" }).click();
  await page.getByRole("button", { name: "Upload a file or paste text" }).click();
  const dialog = page.getByRole("dialog", { name: "Add Text or Book" });
  const submit = dialog.getByRole("button", { name: /Translate & Add/ });
  await expect(submit).toBeDisabled();
  await dialog.getByRole("textbox", { name: /Paste any passage/ }).fill(passage);
  await expect(submit).toBeEnabled();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Close library" }).click();
  await add.click();
  const chooser = page.waitForEvent("filechooser");
  await dialog.getByRole("button", { name: /Upload PDF/ }).click();
  const filePicker = await chooser;
  // A one-paragraph EPUB with the same passage, shorter than 80 characters.
  await filePicker.setFiles("e2e/fixtures/Greetings.epub");
  await expect(dialog.getByRole("textbox", { name: /Paste any passage/ })).toHaveValue(passage);
  await expect(dialog.getByPlaceholder("Title")).toHaveValue("Greetings");
  await submit.click();
  const reading = page.locator('p[data-pane="right"]').first();
  await expect(reading).toContainText("Talofa");
  await expect(empty).toBeHidden();
  await page.reload();
  await expect(reading).toContainText("Talofa");
  expect(translationCount).toBe(1);

  // The dictionary uses a server function. Both Tutor requests use a different HTTP path.
  const turns: { authorized: boolean; word?: string; sentence?: string; question: string }[] = [];
  const token = await page.evaluate(
    () => JSON.parse(localStorage.getItem("sb-pollhlkgltdkdskdzsgd-auth-token")!).access_token,
  );
  await page.route("**/api/tutor", async (route) => {
    const request = route.request();
    const { context, messages } = request.postDataJSON();
    turns.push({
      authorized: (await request.headerValue("authorization")) === `Bearer ${token}`,
      word: context.readerContext?.selectedWord,
      sentence: context.readerContext?.sentence,
      question: messages.at(-1).content,
    });
    const content = turns.length === 1 ? "Talofa is a greeting." : "Lava adds emphasis.";
    return route.fulfill({
      contentType: "text/event-stream",
      body: `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`,
    });
  });
  await reading.locator(".lt-word").first().click();
  const word = page.locator('[data-reader-panel="word"]');
  await word.getByRole("button", { name: "Ask Tutor" }).click();
  const tutor = page.getByRole("dialog", { name: "Language Threshold Tutor" });
  const message = tutor.getByLabel("Message your tutor");
  await expect(message).toHaveValue(/Talofa lava/);
  await tutor.getByRole("button", { name: "Send", exact: true }).click();
  await expect(tutor.getByText("Talofa is a greeting.", { exact: true })).toBeVisible();
  await message.fill("What does lava add?");
  await tutor.getByRole("button", { name: "Send", exact: true }).click();
  await expect(tutor.getByText("Lava adds emphasis.", { exact: true })).toBeVisible();
  expect(turns).toHaveLength(2);
  expect(turns[0]).toMatchObject({ authorized: true, word: "Talofa", sentence: "Talofa lava!" });
  expect(turns[1]).toMatchObject({ authorized: true, question: "What does lava add?" });
  expect(turns[1].word).toBeUndefined();
  await tutor.getByRole("button", { name: "Close tutor" }).click();
  await page.getByRole("button", { name: "Open Library" }).click();
  const myTexts = page.locator("aside section").filter({
    has: page.getByRole("heading", { name: "My Texts" }),
  });
  await expect(myTexts.getByText("Greetings", { exact: true })).toBeInViewport();
  page.once("dialog", (prompt) => prompt.accept());
  await myTexts.getByRole("button", { name: "Delete Greetings" }).click();
  await expect(add).toBeInViewport();
  await add.click();
  await expect(dialog.getByPlaceholder("Title")).toHaveValue("");
});
