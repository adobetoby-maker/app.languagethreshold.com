import test from "node:test";
import assert from "node:assert/strict";
import { samoaSentence, samoaInputs, samoaWav } from "../src/lib/samoan-speech.ts";
import { generateTestClip } from "../src/lib/samoan-listening-test.ts";

test("a flag alone cannot start local speech before the invitation is authenticated", async () => {
  assert.equal(
    await generateTestClip(
      "Talofa",
      "tester",
      () => true,
      () => assert.fail(),
    ),
    null,
  );
});

test("cache identity preserves punctuation, vowel length and glottal stops", () => {
  assert.equal(samoaSentence("  FA'A   SA\u0304MOA  "), samoaSentence("FaʻA Sāmoa"));
  assert.notEqual(samoaSentence("ulu"), samoaSentence("ʻulu"));
  assert.notEqual(samoaSentence("ā"), samoaSentence("a"));
  assert.notEqual(samoaSentence("Talofa!"), samoaSentence("Talofa?"));
});

test("the local voice uses the Samoan token IDs and handles borrowed names", () => {
  assert.deepEqual([...samoaInputs("ʻālō!")[0]], [0, 24, 0, 15, 0, 12, 0, 3, 0]);
  assert.deepEqual(samoaInputs("Fa’afetai."), samoaInputs("Faʻafetai"));
  assert.equal(samoaInputs("Talofa Brandon.")[0].length, 29);
  assert.ok(samoaInputs("Ā!")[0].length >= 7);
  assert.throws(() => samoaInputs("..."));
  assert.throws(() => samoaInputs("a".repeat(1600)));
});

test("long sentences split at word boundaries, retaining all words", () => {
  const text = "E faitau Sina i lana tusi i le afiafi. ".repeat(6);
  const inputs = samoaInputs(text);
  assert.ok(inputs.length > 1);
  assert.ok(inputs.every((tokens) => tokens.length <= 161 && tokens.length % 2 === 1));
  const rebuilt = inputs
    .map((tokens) => [...tokens].filter((_, i) => i % 2 === 1))
    .flatMap((a, i) => (i ? [23, ...a] : a));
  assert.equal(rebuilt.length, text.toLowerCase().replaceAll(".", "").trim().length);
});

test("local audio is valid mono 16-bit PCM with the intended duration", async () => {
  const blob = samoaWav(new Int16Array(16000).fill(300));
  assert.equal(blob.type, "audio/wav");
  const v = new DataView(await blob.arrayBuffer());
  assert.equal(v.getUint32(0), 0x52494646);
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.getUint32(40, true), 32000);
  assert.equal(v.getInt16(44, true), 300);
});
