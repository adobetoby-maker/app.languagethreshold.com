import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const workerSource = readFileSync("public/sw.js", "utf8");
const currentCache = workerSource.match(/const CACHE = "(lt-v\d+)"/)?.[1];
assert.ok(currentCache, "the service worker has a versioned general cache");
function runtime({ offlineLessonShell } = {}) {
  const listeners = {},
    stores = new Map(),
    origin = "https://practice.example";
  let network = new Response("public"),
    fail = false,
    calls = 0;
  const normalize = (value) =>
    typeof value === "string" ? new URL(value, origin).href : value.url;
  const cacheFor = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      match: async (request) => store.get(normalize(request))?.clone(),
      put: async (request, response) => store.set(normalize(request), response.clone()),
    };
  };
  const caches = {
    open: async (name) => cacheFor(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (request) => {
      for (const store of stores.values()) {
        const value = store.get(normalize(request));
        if (value) return value.clone();
      }
    },
  };
  vm.runInNewContext(workerSource, {
    URL,
    Response,
    AbortSignal,
    console,
    caches,
    importScripts() {},
    ...(offlineLessonShell ? { offlineLessonShell } : {}),
    self: {
      location: { origin },
      addEventListener: (name, handler) => {
        listeners[name] = handler;
      },
      skipWaiting() {},
      clients: { claim: async () => {} },
    },
    fetch: async () => {
      calls++;
      if (fail) throw Error("offline");
      return network.clone();
    },
  });
  return {
    stores,
    caches,
    listeners,
    network(value) {
      network = value;
    },
    offline() {
      fail = true;
    },
    calls: () => calls,
    async fetch(path, { asset = false, headers = {} } = {}) {
      let result;
      const pending = [];
      listeners.fetch({
        request: {
          url: new URL(path, origin).href,
          mode: asset ? "cors" : "navigate",
          method: "GET",
          headers: new Headers(headers),
        },
        respondWith(value) {
          result = value;
        },
        waitUntil(value) {
          pending.push(value);
        },
      });
      const response = result ? await result : null;
      await Promise.all(pending);
      await new Promise((resolve) => setImmediate(resolve));
      return response;
    },
    async activate() {
      let pending;
      listeners.activate({
        waitUntil(value) {
          pending = value;
        },
      });
      await pending;
    },
    async install() {
      let pending;
      listeners.install({
        waitUntil(value) {
          pending = value;
        },
      });
      await pending;
    },
  };
}
test("private routes and legacy Exams entry never read or write the public cache, even offline", async () => {
  const r = runtime();
  const cache = await r.caches.open(currentCache);
  await cache.put("/", new Response("public shell"));
  for (const path of [
    "/exam-content",
    "/exam-reviewers",
    "/team",
    "/team/accept?token=private",
    "/account",
    "/owner",
    "/certificate?id=private",
    "/family-setup",
    "/subscribe/success",
    "/?tab=exams",
  ]) {
    await cache.put(path, new Response("old private fixture"));
    assert.equal(await r.fetch(path), null, path);
  }
  r.offline();
  assert.equal(await r.fetch("/account"), null);
  assert.equal(r.calls(), 0);
});
test("Japanese offline navigation selects only the matching stage and exact language pair", async () => {
  const selected = [];
  const r = runtime({
    offlineLessonShell: async (packId) => {
      selected.push(packId);
      return packId ? new Response(`saved ${packId}`) : null;
    },
  });
  await (await r.caches.open(currentCache)).put("/", new Response("public shell"));
  r.offline();
  for (const moduleId of ["foundation-japanese-basics", "japanese-basics", "master-japanese-basics"]) {
    const path = `/?tab=core30&module=${moduleId}&target=Japanese&native=English`;
    assert.equal(await (await r.fetch(path)).text(), `saved ${moduleId}-ja-en`);
  }
  assert.equal(await (await r.fetch("/?tab=core30&module=japanese-basics&target=Spanish&native=English")).text(), "public shell");
  assert.equal(await (await r.fetch("/?tab=core30&module=japanese-basics&target=Japanese&native=Spanish")).text(), "public shell");
  assert.deepEqual(selected, [
    "foundation-japanese-basics-ja-en",
    "japanese-basics-ja-en",
    "master-japanese-basics-ja-en",
    null,
    null,
  ]);
});
test("no-store and private navigation responses are delivered without being cached", async () => {
  for (const directive of [
    "no-store",
    "private",
    "max-age=0, private, must-revalidate",
    'PRIVATE="Set-Cookie"',
  ]) {
    const r = runtime();
    r.network(new Response("sensitive", { headers: { "Cache-Control": directive } }));
    assert.equal(await (await r.fetch("/public-page")).text(), "sensitive");
    assert.equal(await (await r.caches.open(currentCache)).match("/public-page"), undefined);
  }
});
test("public root stays cacheable while plan and return-plan URLs use only the public shell offline", async () => {
  for (const key of ["plan", "fromPlan"]) {
    const r = runtime(),
      path = `/?module=roofing&tab=core30&${key}=private`;
    await r.fetch("/");
    r.network(new Response("context fixture"));
    await r.fetch(path);
    assert.equal(await (await r.caches.open(currentCache)).match(path), undefined);
    r.offline();
    assert.equal(await (await r.fetch(path)).text(), "public");
  }
});
test("protected responses and authenticated or cross-origin assets never become public cached files", async () => {
  const r = runtime();
  r.network(new Response("private asset", { headers: { "Cache-Control": "no-store" } }));
  await r.fetch("/assets/a.js", { asset: true });
  await r.fetch("/assets/a.js", { asset: true });
  assert.equal(r.calls(), 2);
  assert.equal(
    await r.fetch("/assets/a.js", { asset: true, headers: { Authorization: "Bearer fixture" } }),
    null,
  );
  assert.equal(await r.fetch("https://other.example/a.js", { asset: true }), null);
});
test("worker activation purges the previous general cache but retains complete public lesson packs", async () => {
  const r = runtime();
  await r.caches.open("lt-v12");
  await r.caches.open("lt-v14");
  await r.caches.open("lt-v16");
  await r.caches.open("lt-v17");
  // the cache name the worker used before /trade-packs/ was added must be purged too
  await r.caches.open("lt-v18");
  await r.caches.open("lt-v20");
  await r.caches.open(currentCache);
  await r.caches.open("lt-lesson-pack-fixture");
  await r.activate();
  assert.deepEqual([...r.stores.keys()], [currentCache, "lt-lesson-pack-fixture"]);
});
test("initial automatic shell caching also honors private response policy", async () => {
  const r = runtime();
  r.network(new Response("private shell", { headers: { "Cache-Control": "no-store" } }));
  await r.install();
  assert.equal(await (await r.caches.open(currentCache)).match("/"), undefined);
});
test("a trade pack is cached on first load and served from the cache when the network fails", async () => {
  const r = runtime();
  const path = "/trade-packs/es/roofing.json";
  const body = JSON.stringify({ version: 1, module: "roofing" });
  r.network(new Response(body, { headers: { "Content-Type": "application/json" } }));
  const first = await r.fetch(path, { asset: true });
  assert.equal(await first.text(), body);
  assert.equal(r.calls(), 1);
  // the pack is now in the current cache
  assert.equal(await (await (await r.caches.open(currentCache)).match(path)).text(), body);

  r.offline();
  const offline = await r.fetch(path, { asset: true });
  assert.equal(offline.status, 200);
  assert.equal(await offline.text(), body);
  // a pack that was never loaded is not invented
  assert.equal((await r.fetch("/trade-packs/es/gutters.json", { asset: true })).status, 0);
});
test("a private response is never stored as a trade pack", async () => {
  const r = runtime();
  const path = "/trade-packs/es/roofing.json";
  r.network(new Response("{}", { headers: { "Cache-Control": "no-store" } }));
  await r.fetch(path, { asset: true });
  assert.equal(await (await r.caches.open(currentCache)).match(path), undefined);
});
