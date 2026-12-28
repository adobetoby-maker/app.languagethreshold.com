import { test } from "node:test";
import assert from "node:assert/strict";
import { webcrypto, randomBytes } from "node:crypto";
import {
  endSamoaReview,
  loadTestVoice,
  samoaClipKey,
  samoaReviewEnabled,
  samoaTestClip,
  savedTestVoice,
} from "../src/lib/samoan-listening-test.ts";

test("Samoan matches keyboard punctuation but preserves vowel length and glottal stops", () => {
  assert.equal(samoaClipKey(" O A\u0304   mai oe?"), "o ā mai oe");
  assert.equal(samoaClipKey("Fa'afetai!"), samoaClipKey("Faʻafetai."));
  assert.notEqual(samoaClipKey("ulu"), samoaClipKey("ʻulu"));
  assert.notEqual(samoaClipKey("a"), samoaClipKey("ā"));
});

test("Samoan audio is opt-in, stays in one tab and clears on exit", async (t) => {
  const store = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
  });
  t.after(() => {
    endSamoaReview();
    if (prior) Object.defineProperty(globalThis, "sessionStorage", prior);
    else delete globalThis.sessionStorage;
  });
  const bytes = randomBytes(32);
  const iv = randomBytes(12);
  const key = await webcrypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt"]);
  const encrypted = await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: Buffer.from("Lower") },
    key,
    Buffer.from(JSON.stringify({ "O ā mai oe?": Buffer.from("sample").toString("base64") })),
  );
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    () => new Response(Buffer.concat([iv, Buffer.from(encrypted)])),
  );
  const { signal } = new AbortController();
  assert.equal(samoaReviewEnabled(), false);
  await assert.rejects(loadTestVoice("Lower", signal), /Invitation required/);
  assert.equal(fetch.mock.callCount(), 0);
  store.set("lt.sm-review.1", bytes.toString("base64url"));
  assert.equal(samoaReviewEnabled(), true);
  await assert.rejects(loadTestVoice("Higher", signal));
  assert.equal(samoaTestClip("O ā mai oe?"), null);
  await loadTestVoice("Lower", signal);
  assert.equal(await samoaTestClip("O ā mai oe").text(), "sample");
  assert.equal(samoaTestClip("O a mai oe?"), null);
  assert.equal(savedTestVoice(), "Lower");
  endSamoaReview();
  assert.equal(samoaTestClip("O ā mai oe?"), null);
  assert.equal(samoaReviewEnabled(), false);
  assert.equal(savedTestVoice(), "Original");
});
