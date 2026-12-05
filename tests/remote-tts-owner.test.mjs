import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
const tick = () => new Promise((r) => setImmediate(r));
async function fixture(run) {
  const dir = mkdtempSync(resolve("node_modules/.cache/remote-owner-"));
  const saved = Object.fromEntries(
    ["fetch", "Audio", "window", "SpeechSynthesisUtterance", "setTimeout", "clearTimeout"].map(
      (k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)],
    ),
  );
  const urls = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  try {
    await build({
      stdin: {
        contents: `export * from './src/lib/mission-tts';export * from './src/lib/tts';export {encodeGoogleVoicePreference} from './src/data/mission-tts';export {c} from 'fixture';`,
        resolveDir: process.cwd(),
      },
      outfile: join(dir, "case.mjs"),
      bundle: true,
      format: "esm",
      platform: "node",
      logLevel: "silent",
      plugins: [
        {
          name: "remote-owner",
          setup(b) {
            b.onResolve(
              {
                filter:
                  /^(fixture|@\/integrations\/supabase\/client|@\/lib\/(voices|pwa-install)|sonner)$/,
              },
              () => ({ path: "fixture", namespace: "fixture" }),
            );
            b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
              contents: `export const c={sessions:[],requests:[],audio:[],utterances:[],created:[],revoked:[]};export const supabase={auth:{getSession:()=>new Promise(resolve=>c.sessions.push(resolve))}};export const configureUtterance=()=>{},getVoicesForLocale=()=>[{voiceURI:'device',lang:'es-CR'}],isIosDevice=()=>false,toast={warning:()=>{}};`,
            }));
          },
        },
      ],
    });
    const m = await import(join(dir, "case.mjs")),
      c = m.c;
    c.timers = new Map();
    c.play = () => Promise.resolve();
    globalThis.setTimeout = (fn, ms) => {
      const id = { unref() {} };
      c.timers.set(id, { fn, ms });
      return id;
    };
    globalThis.clearTimeout = (id) => c.timers.delete(id);
    let current = true;
    const owner = { userId: "a", isCurrent: () => current };
    globalThis.fetch = (url, opts) =>
      new Promise((resolve) => c.requests.push({ url, opts, resolve }));
    URL.createObjectURL = () => {
      const url = "blob:fixture-" + c.created.length;
      c.created.push(url);
      return url;
    };
    URL.revokeObjectURL = (url) => c.revoked.push(url);
    globalThis.Audio = class {
      constructor() {
        c.audio.push(this);
      }
      pause() {
        this.paused = true;
      }
      removeAttribute() {
        this.src = "";
      }
      load() {}
      play() {
        return c.play();
      }
    };
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    globalThis.window = { speechSynthesis: { cancel() {}, speak: (u) => c.utterances.push(u) } };
    const opts = {
      text: "Synthetic nonlearner audio",
      voiceName: "fixture",
      languageCode: "es-CR",
      speakingRate: 1,
      owner,
    };
    const preference = m.encodeGoogleVoicePreference({ name: "fixture", languageCodes: ["es-CR"] });
    await run({ m, c, owner, opts, preference, setCurrent: (v) => (current = v) });
    m.stopRemoteTTS();
  } finally {
    for (const [k, d] of Object.entries(saved)) {
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
    }
    URL.createObjectURL = urls.create;
    URL.revokeObjectURL = urls.revoke;
    rmSync(dir, { recursive: true, force: true });
  }
}
const auth = (id = "a") => ({
  data: { session: { user: { id }, access_token: `synthetic-${id}` } },
});
const reply = (blob = async () => new Blob(["fixture"])) => ({
  ok: true,
  headers: new Headers(),
  blob,
});
test("remote TTS rejects mismatched SDK before provider request and keeps the current request body", () =>
  fixture(async ({ m, c, opts }) => {
    const denied = m.speakMissionTts(opts),
      rejected = assert.rejects(denied, /Sign in/);
    c.sessions.shift()(auth("b"));
    await tick();
    assert.equal(c.requests.length, 0);
    await rejected;
    assert.equal(c.created.length, 0);
    const work = m.speakMissionTts(opts);
    c.sessions.shift()(auth());
    await tick();
    assert.deepEqual(JSON.parse(c.requests[0].opts.body), {
      text: opts.text,
      voiceName: "fixture",
      languageCode: "es-CR",
      speakingRate: 1,
      usage: "mission",
    });
    c.requests[0].resolve(reply());
    await tick();
    c.audio[0].onended();
    await work;
    assert.deepEqual(c.revoked, c.created);
  }));
test("remote TTS owner loss during blob delivery or playback suppresses callbacks and releases owned URLs", () =>
  fixture(async ({ m, c, opts, setCurrent }) => {
    let started = 0;
    const work = m.speakMissionTts({ ...opts, onPlaybackStart: () => started++ }),
      denied = assert.rejects(work, { name: "AbortError" });
    c.sessions.shift()(auth());
    await tick();
    let finish;
    c.requests[0].resolve(reply(() => new Promise((r) => (finish = r))));
    await tick();
    setCurrent(false);
    finish(new Blob(["late"]));
    await denied;
    assert.equal(c.created.length, 0);
    assert.equal(started, 0);
    setCurrent(true);
    const playing = m.speakMissionTts(opts),
      late = assert.rejects(playing, { name: "AbortError" });
    c.sessions.shift()(auth());
    await tick();
    c.requests[1].resolve(reply());
    await tick();
    setCurrent(false);
    c.audio[0].onended();
    await late;
    assert.deepEqual(c.revoked, c.created);
  }));
test("shared TTS router forwards original account to Google credentials and keeps guest speech on device", () =>
  fixture(async ({ m, c, owner, preference }) => {
    let ended = 0;
    const work = m.speakRemote("Fixture A", "es-CR", {
      voiceURI: preference,
      owner,
      onend: () => ended++,
    });
    assert.equal(c.sessions.length, 1);
    c.sessions.shift()(auth("b"));
    await tick();
    assert.equal(c.requests.length, 0);
    assert.equal(c.utterances.length, 1, "same current account can use installed device fallback");
    c.utterances[0].onend();
    await work;
    assert.equal(ended, 1);
    const guest = m.speakRemote("Guest fixture", "es-CR", {
      voiceURI: preference,
      owner: { userId: "", isCurrent: () => true },
    });
    assert.equal(c.sessions.length, 0);
    assert.equal(c.requests.length, 0);
    c.utterances[1].onend();
    await guest;
  }));
test("owned abort and identity loss cannot fallback late or cancel newer routed playback", () =>
  fixture(async ({ m, c, owner, preference, setCurrent }) => {
    const abort = new AbortController();
    let ends = 0;
    const first = m.speakRemote("Old fixture", "es-CR", {
      voiceURI: preference,
      owner,
      signal: abort.signal,
      onend: () => ends++,
    });
    const headers = c.sessions.shift();
    setCurrent(false);
    abort.abort();
    headers(auth());
    await first;
    assert.equal(c.requests.length, 0);
    assert.equal(c.utterances.length, 0);
    assert.equal(ends, 0);
    setCurrent(true);
    const current = m.speakRemote("New fixture", "es-CR", { deviceOnly: true, owner });
    const utterance = c.utterances[0];
    abort.abort();
    assert.equal(utterance.onend !== null, true);
    utterance.onend();
    await current;
  }));

test("routed abort cannot stop a newer direct mission voice while old credentials are pending", () =>
  fixture(async ({ m, c, owner, preference, opts }) => {
    const abort = new AbortController();
    const routed = m.speakRemote("Old routed fixture", "es-CR", {
      voiceURI: preference,
      owner,
      signal: abort.signal,
    });
    const oldCredential = c.sessions.shift();
    const direct = m.speakMissionTts(opts);
    void direct.catch(() => undefined);
    c.sessions.shift()(auth());
    await tick();
    c.requests[0].resolve(reply());
    await tick();
    const audio = c.audio[0],
      url = audio.src,
      end = audio.onended;
    abort.abort();
    assert.equal(audio.src, url);
    assert.equal(audio.onended, end);
    assert.equal(c.revoked.includes(url), false);
    oldCredential(auth());
    await routed;
    assert.equal(audio.src, url);
    audio.onended();
    await direct;
  }));

test("generated reply whose play promise never settles times out and permits the next reply", () =>
  fixture(async ({ m, c, opts }) => {
    c.play = () => new Promise(() => {});
    const work = m.speakMissionTts(opts);
    const rejected = assert.rejects(work, /Partner audio stopped responding/);
    c.sessions.shift()(auth());
    await tick();
    c.requests.at(-1).resolve(reply());
    await tick();
    const timeout = [...c.timers.values()][0];
    assert.equal(timeout.ms, 8000);
    timeout.fn();
    await rejected;
    assert.equal(c.audio[0].paused, true);
    assert.equal(c.timers.size, 0);
    assert.deepEqual(c.revoked, c.created);
    c.play = () => Promise.resolve();
    const next = m.speakMissionTts(opts);
    c.sessions.shift()(auth());
    await tick();
    c.requests.at(-1).resolve(reply());
    await tick();
    const ended = c.audio[0].onended;
    timeout.fn();
    assert.equal(c.audio[0].onended, ended, "late deadline cannot stop newer playback");
    c.audio[0].onended();
    await next;
    assert.equal(c.timers.size, 0);
  }));

test("generated reply missing its ended event releases playback after the duration deadline", () =>
  fixture(async ({ m, c, opts }) => {
    const work = m.speakMissionTts(opts);
    const rejected = assert.rejects(work, /Partner audio stopped responding/);
    c.sessions.shift()(auth());
    await tick();
    c.requests.at(-1).resolve(reply());
    await tick();
    const deadline = [...c.timers.values()][0];
    assert.ok(deadline.ms >= 5000 && deadline.ms <= 90_000);
    deadline.fn();
    await rejected;
    assert.equal(c.audio[0].onended, null);
    assert.equal(c.timers.size, 0);
    assert.deepEqual(c.revoked, c.created);
  }));

test("installed device reply missing end events settles and a second turn can play", () =>
  fixture(async ({ m, c, owner }) => {
    let starts = 0;
    const first = m.speakRemote("First device reply", "es-CR", { deviceOnly: true, owner });
    const utterance = c.utterances.at(-1);
    utterance.onstart();
    [...c.timers.values()][0].fn();
    await first;
    assert.equal(c.timers.size, 0);
    const second = m.speakRemote("Second device reply", "es-CR", {
      deviceOnly: true,
      owner,
      onPlaybackStart: () => starts++,
    });
    c.utterances.at(-1).onstart();
    c.utterances.at(-1).onend();
    await second;
    assert.equal(starts, 1);
    assert.equal(c.timers.size, 0);
  }));

test("cloud-only conversation playback never downgrades to a device voice", () =>
  fixture(async ({ m, c, owner, preference }) => {
    let failures = 0;
    const work = m.speakRemote("Synthetic HD reply", "es-CR", {
      owner,
      voiceURI: preference,
      cloudOnly: true,
      onerror: () => failures++,
    });
    c.sessions.shift()(auth());
    await tick();
    c.requests[0].resolve(Response.json({ error: "Synthetic provider failure" }, { status: 502 }));
    await work;
    assert.equal(failures, 1);
    assert.equal(c.utterances.length, 0);
    await m.speakRemote("No HD voice available", "es-CR", {
      owner,
      cloudOnly: true,
      onerror: () => failures++,
    });
    assert.equal(failures, 2);
    assert.equal(c.utterances.length, 0);
  }));

test("starter playback never requests cloud synthesis, even with a saved cloud voice or Pashto fallback", () =>
  fixture(async ({ m, c, owner, preference }) => {
    for (const locale of ["es-CR", "ps-AF"]) {
      const playback = m.speakRemote("Synthetic starter no-cloud sample", locale, {
        cloudAllowed: false,
        voiceURI: preference,
        owner,
      });
      await tick();
      assert.equal(c.sessions.length, 0, "no cloud auth preflight");
      assert.equal(c.requests.length, 0, "no paid provider request");
      assert.ok(c.utterances.length > 0, "device practice remains available");
      c.utterances.at(-1).onend();
      await playback;
    }
  }));

test("Speak gaps use the media clock and release their audio when paused", async () => {
  await fixture(async ({ m, c }) => {
    const run = new AbortController();
    let finished = false;
    const first = m.playPracticePause(2000, run.signal).then(() => (finished = true));
    await tick();
    assert.equal(finished, false);
    assert.equal(c.timers.size, 0, "a suspended page timer cannot hold the media timeline");
    assert.equal(c.audio.at(-1).src, c.created[0]);
    c.audio.at(-1).onended();
    await first;
    assert.deepEqual(c.revoked, [c.created[0]]);
    const second = m.playPracticePause(5500, run.signal);
    run.abort();
    await second;
    assert.equal(c.audio.at(-1).src, "");
    assert.equal(c.audio.at(-1).onended, null);
    assert.deepEqual(c.revoked, c.created);
  });
});
