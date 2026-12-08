import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { speakEnglishRecording } from "../src/lib/speak-english-recordings.ts";

const digest = (text) => createHash("sha256").update(text).digest("hex");

test("normalized English selects and fetches only the chosen recording bytes", async (t) => {
  const exact = "Take a résumé.";
  const key = digest(exact);
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, range: options?.headers?.Range });
    if (url.endsWith(".json")) return Response.json({ [key]: [2500, 600] });
    return new Response(new Uint8Array(600), { status: 206 });
  });
  assert.equal(await speakEnglishRecording(exact, "es-MX", "female"), null);
  assert.deepEqual(calls, []);
  for (const voice of ["female", "male"]) {
    const clip = await speakEnglishRecording("  Take a re\u0301sume\u0301.  ", "en-US", voice);
    assert.equal(clip?.type, "audio/mpeg");
    assert.equal(clip?.size, 600);
    assert.match(calls.at(-1).url, new RegExp(`/${voice}/${key.slice(0, 2)}\\.bin$`));
    assert.equal(calls.at(-1).range, "bytes=2500-3099");
  }
  assert.equal(await speakEnglishRecording("take a résumé.", "en-US", "female"), null);
});

test("a range miss falls back to the available female clip", async (t) => {
  const exact = "The kneecap.";
  const key = digest(exact);
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith(".json")) return Response.json({ [key]: [200, 500] });
    const male = url.includes("/male/");
    return new Response(new Uint8Array(male ? 700 : 500), { status: male ? 200 : 206 });
  });
  assert.equal((await speakEnglishRecording(exact, "en", "male"))?.size, 500);
});
