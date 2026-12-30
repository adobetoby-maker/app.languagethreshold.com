import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const { packFor } = await import("../src/data/language-packs/registry.ts");
const { loadCatalogModule, parseCatalogModuleFile } = await import("../src/data/language-packs/catalog.ts");
const { catalogContentFile } = await import("../src/data/language-packs/catalog-lessons.ts");
const { isTextPreview } = await import("../src/data/language-packs/pack-rules.ts");
const { isCorrectTypedAnswer } = await import("../src/lib/lesson-words-core.ts");
const { pickContentWords } = await import("../src/lib/lesson-content-core.ts");
const { specialCharacters } = await import("../src/lib/language-pack-text.ts");
const pack = packFor("sm");

test("American Samoa selects the Samoan course with its own keys and English support", () => {
  for (const key of ["Samoan", "American Samoan", "sm-AS", "Gagana Sāmoa"])
    assert.equal(packFor(key), pack);
  assert.equal(pack.variety.tag, "sm-AS");
  assert.equal(pack.native.default, "en");
  assert.equal(pack.status.availability, "native");
  assert.equal(pack.status.speakAvailability, "hidden");
  assert.equal(isTextPreview(pack), true);
  assert.deepEqual(specialCharacters(pack), [..."āēīōūʻ"]);
});

test("Samoan spelling distinguishes long vowels and glottal stops across keyboards", () => {
  for (const mark of ["'", "’", "‘", "ʼ", "ʻ"]) {
    assert.ok(isCorrectTypedAnswer("fa" + mark + "i", "faʻi", pack));
    assert.ok(isCorrectTypedAnswer(mark + "ulu", "ʻulu", pack));
  }
  assert.ok(isCorrectTypedAnswer("Sa\u0304moa", "Sāmoa", pack));
  for (const [input, target] of [["ulu", "ʻulu"], ["fai", "faʻi"], ["ava", "āvā"]])
    assert.equal(isCorrectTypedAnswer(input, target, pack), false);
});

test("all 60 lessons have authored practice, paired dialogue and unique card IDs", () => {
  const raw = JSON.parse(readFileSync("content/language-packs/sm/samoan-basics.json", "utf8"));
  const course = parseCatalogModuleFile(raw, pack, "samoan-basics");
  const ids = new Set();
  assert.equal(course.lessons.length, 60);
  for (const [stage, count] of [["foundation", 10], ["working", 30], ["master", 20]]) {
    const moduleId = stage === "working" ? course.id : stage + "-" + course.id + "-sm";
    const content = catalogContentFile(course, stage, moduleId, "Samoan", pack);
    assert.equal(Object.keys(content.lessons).length, count);
    for (let n = 1; n <= count; n++) {
      const items = pickContentWords(content, n, "English");
      assert.equal(items?.length, 12, moduleId + " " + n);
      assert.equal(items.filter((i) => i.kind === "phrase").length, 4);
      for (const { es } of items) assert.ok(isCorrectTypedAnswer(es.normalize("NFD"), es, pack), es);
    }
  }
  for (const lesson of course.lessons) {
    assert.ok(lesson.grammarChecks.length >= 2);
    assert.equal(lesson.passage.length, 4);
    for (const item of lesson.items) {
      assert.ok(!ids.has(item.id));
      ids.add(item.id);
    }
  }
});

test("corrected spellings stay in the lessons, so the correct answer is never marked wrong", () => {
  const { module: course } = JSON.parse(readFileSync("content/language-packs/sm/samoan-basics.json", "utf8"));
  const words = new Set(
    course.lessons.flatMap((lesson) => [...lesson.items, ...lesson.passage])
      .flatMap((line) => line.target.toLowerCase().match(/[\p{L}\p{M}ʻ]+/gu) ?? []),
  );
  for (const [right, wrong] of [["mālōlō", "malolo"], ["matāfaga", "matafaga"], ["nonō", "nōnō"], ["ʻaiseā", "aiseā"], ["ʻuma", "uma"], ["taugatā", "taugata"]]) {
    assert.ok(words.has(right), right);
    assert.ok(!words.has(wrong), wrong);
  }
  for (const lesson of course.lessons)
    for (const { prompt, answer } of lesson.grammarChecks)
      assert.ok(lesson.passage.some((line) => line.target === prompt.replace("____", answer)), prompt);
});

test("a returning learner gets the corrected lesson, not the older copy their browser saved", async () => {
  const current = JSON.parse(readFileSync("content/language-packs/sm/samoan-basics.json", "utf8"));
  // The address every earlier release used. Its saved copy fails the version check.
  const saved = new Map([["/lesson-content/sm/catalog/samoan-basics.json", { ...current, packVersion: "sm@older" }]]);
  const loaded = await loadCatalogModule(pack, "samoan-basics", async (url) => Response.json(saved.get(String(url)) ?? current));
  assert.equal(loaded?.lessons.length, 60);
});

test("the local listening trial enables the full study bar only when ready", () => {
  assert.equal(isTextPreview(pack, false), true);
  assert.equal(isTextPreview(pack, true), false);
  assert.equal(pack.speech.recognition.mode, "none");
});

test("Samoan lesson Chat uses the stage's own prompt and words, including on a cold start", async () => {
  const { samoanLessonContext } = await import("../src/lib/lesson-speaking-context.ts");
  const { getModule, moduleSupportsLearningPair } = await import("../src/data/modules.ts");
  const { module: course } = JSON.parse(readFileSync("content/language-packs/sm/samoan-basics.json", "utf8"));
  for (const stage of ["foundation", "working", "master"]) {
    const id = stage === "working" ? course.id : stage + "-" + course.id + "-sm";
    assert.ok(moduleSupportsLearningPair(getModule(id), "Samoan", "English"), id);
    const lessons = course.lessons.filter((lesson) => lesson.stage === stage);
    for (const [index, lesson] of lessons.entries()) {
      const context = await samoanLessonContext(id, index + 1, "English");
      assert.ok(context?.includes(lesson.speakingPrompt), lesson.title);
      for (const item of lesson.items) assert.ok(context.includes(item.target + " — " + item.native));
    }
    assert.equal(await samoanLessonContext(id, lessons.length + 1, "English"), null);
  }
  assert.equal(await samoanLessonContext("samoan-basics", 1, "Japanese"), null);
  assert.equal(await samoanLessonContext("roofing", 1, "English"), null);
});
