import { test, expect } from "@playwright/test";
import { prepare } from "./speaking-role-fixture";

test("the focused Speak player fills the viewport", async ({ page }) => {
  await prepare(page, false, "light", false, "foundation-spanish-basics");
  await page.getByTestId("native-nav-study").click();
  const navigation = page.getByRole("navigation", { name: "Study, Speak and Chat" });
  await navigation.getByRole("button", { name: "Speak", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const player = page.getByRole("dialog").filter({ has: page.getByTestId("speak-focused-player") });
  await expect(player).toBeVisible();
  await expect
    .poll(async () =>
      player.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [rect.left, rect.top, rect.right - innerWidth, rect.bottom - innerHeight].every(
          (offset) => Math.abs(offset) <= 1,
        );
      }),
    )
    .toBe(true);
});

test("EN translates the entire long partner reply without adding chat turns", async ({ page }) => {
  await prepare(page, false, "light");
  const source =
    "A".repeat(2000) +
    " " +
    "Una frase completa para practicar. ".repeat(210) +
    "FINAL DEL MENSAJE";
  const translated: string[] = [];
  let chatCalls = 0;
  let fail = true;
  await page.route("**/api/speak", (route) => {
    const body = route.request().postDataJSON();
    if (body.mode === "chat") {
      chatCalls++;
      return route.fulfill({
        contentType: "text/event-stream",
        body: `data: ${JSON.stringify({ choices: [{ delta: { content: source } }] })}\n\ndata: [DONE]\n\n`,
      });
    }
    if (body.mode !== "translate") return route.fallback();
    if (fail) {
      fail = false;
      return route.fulfill({ status: 503, json: {} });
    }
    expect(
      body.translationLines.reduce((n: number, line: { text: string }) => n + line.text.length, 0),
    ).toBeLessThanOrEqual(6000);
    for (const line of body.translationLines) expect(line.text.length).toBeLessThanOrEqual(2000);
    return route.fulfill({
      json: {
        translations: body.translationLines.map((line: { id: string; text: string }) => {
          translated.push(line.text);
          return {
            id: line.id,
            translation: line.text.includes("FINAL DEL MENSAJE")
              ? "END OF THE FULL ENGLISH REPLY"
              : "A complete translated paragraph.",
          };
        }),
      },
    });
  });
  await page.getByRole("button", { name: "Let partner start", exact: true }).click();
  const en = page.getByRole("button", { name: "Translate partner reply into English" });
  await en.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Translation could not load" }),
  ).toBeVisible();
  await en.click();
  const result = page.getByLabel("English translation", { exact: true });
  await expect(result).toContainText("END OF THE FULL ENGLISH REPLY");
  expect(translated.join("")).toBe(source);
  expect(chatCalls).toBe(1);
  await en.click();
  await expect(result).toHaveCount(0);
  await en.click();
  await expect(result).toContainText("END OF THE FULL ENGLISH REPLY");
  expect(translated.join("")).toBe(source);
});

test("Orthopedics opens its task list and accepts two mission replies", async ({ page }) => {
  const requests = await prepare(
    page,
    true,
    "light",
    false,
    "orthopedics",
    "scenario_version_orthopedics_lesson_1_es_v1",
  );
  await page.getByLabel("Lesson goals and tools", { exact: true }).click();
  await expect(page.getByLabel("Mission objectives", { exact: true })).toBeVisible();
  await page.getByLabel("Lesson goals and tools", { exact: true }).click();
  const reply = page.getByRole("textbox", { name: "Type your answer in Spanish" });
  const send = page.getByRole("button", { name: "Send typed answer" });
  for (const text of ["Hola, soy el médico. ¿Cómo se llama?", "¿Dónde le duele y desde cuándo?"]) {
    await reply.fill(text);
    await send.click();
    await expect(page.getByRole("region", { name: "Conversation", exact: true })).toContainText(
      text,
    );
    await expect(page.getByRole("region", { name: "Conversation", exact: true })).toContainText(
      `Respuesta ${requests.filter((r) => r.mode === "mission").length}`,
    );
  }
  expect(requests.filter((r) => r.mode === "mission").length).toBeGreaterThanOrEqual(2);
});

test("Study pauses after idle and resumes without adding the idle gap", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem("lt.languageChosen", "1");
    localStorage.setItem(
      "lt.profile-device.v1.guest",
      JSON.stringify({
        schema: 1,
        userId: null,
        data: {
          selectedLanguage: "Spanish",
          nativeLanguage: "English",
          currentTab: "core30",
          activeModuleId: "roofing",
          onboardingComplete: true,
        },
      }),
    );
    const date = new Date();
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    localStorage.setItem(
      "lt.practice-time.v1",
      JSON.stringify({ v: 1, enabled: true, goalMinutes: 10, days: { [day]: 100 } }),
    );
  });
  await page.goto("/?tab=core30&module=roofing&target=Spanish&native=English");
  const studyGoal = page.getByRole("progressbar", { name: "Daily study goal", exact: true });
  await expect(studyGoal).toBeVisible();
  const read = async () => Number(await studyGoal.getAttribute("value"));
  await page.mouse.click(5, 5);
  await page.clock.runFor(65_000);
  const stopped = await read();
  expect(stopped).toBeGreaterThan(100);
  expect(stopped).toBeLessThanOrEqual(160);
  await page.clock.runFor(120_000);
  expect(await read()).toBe(stopped);
  await page.mouse.click(5, 5);
  await page.clock.runFor(3_000);
  expect(await read()).toBeGreaterThanOrEqual(stopped + 2);
  expect(await read()).toBeLessThanOrEqual(stopped + 3);
});
