/** Export only the English side of the same authored lesson cues used by Speak. */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { join } from "node:path";
import { createServer } from "vite";

const { values } = parseArgs({
  options: {
    output: { type: "string" },
    "pilot-output": { type: "string" },
    "module-contains": { type: "string" },
    "native-resources": { type: "string", multiple: true },
  },
});
if (!values.output) throw new Error("--output is required");

const includeModule = (id) => !values["module-contains"] || id.includes(values["module-contains"]);
const cues = new Map();
const pairs = new Map();
const pilotLessons = new Map();
function add(text, pair, source) {
  const cleaned = text?.trim().normalize("NFC");
  if (!cleaned) return;
  if (!cues.has(cleaned)) cues.set(cleaned, { pairs: new Set(), sources: new Set() });
  cues.get(cleaned).pairs.add(pair);
  cues.get(cleaned).sources.add(source);
  if (!pairs.has(pair)) pairs.set(pair, new Set());
  pairs.get(pair).add(cleaned);
}

const read = async (path) => JSON.parse(await readFile(path, "utf8"));
const vite = await createServer({
  logLevel: "silent",
  server: { middlewareMode: true, watch: null },
});
const originalFetch = globalThis.fetch;
const pending = [];
try {
  const { MODULES, moduleSupportsLearningPair } = await vite.ssrLoadModule("/src/data/modules.ts");
  const { LANGUAGES, NATIVE_LANGUAGES } = await vite.ssrLoadModule("/src/data/languages.ts");
  const { loadDriveLessons } = await vite.ssrLoadModule("/src/lib/load-drive-lessons.ts");
  const { driveLessonWords } = await vite.ssrLoadModule("/src/lib/drive-lesson-run.ts");
  globalThis.fetch = async (url) => {
    const match =
      typeof url === "string" &&
      /^\/lesson-(content|decks)\/([\w-]+)\/(catalog\/)?([\w-]+\.json)$/.exec(url);
    if (!match) throw new Error("Unexpected lesson asset");
    const [, area, code, catalog, name] = match;
    try {
      const bytes = await readFile(
        catalog
          ? `content/language-packs/${code}/${name}`
          : `public/lesson-${area}/${code}/${name}`,
      );
      return new Response(bytes, { headers: { "Content-Type": "application/json" } });
    } catch (error) {
      if (error.code === "ENOENT") return new Response(null, { status: 404 });
      throw error;
    }
  };
  const directions = [
    ...LANGUAGES.filter((language) => language !== "English").map((target) => ({
      target,
      native: "English",
    })),
    ...NATIVE_LANGUAGES.filter((language) => language !== "English").map((native) => ({
      target: "English",
      native,
    })),
  ];
  for (const { target, native } of directions) {
    const preferredId =
      target === "English" ? "foundation-or-evs" : `foundation-${target.toLowerCase()}-basics`;
    const pair = `${native} → ${target}`;
    let pendingCount = 0;
    for (const module of MODULES.filter(
      (entry) => includeModule(entry.id) && moduleSupportsLearningPair(entry, target, native),
    )) {
      // The catalog enumerates each stage separately. Do not add linked stages a second time.
      const { lessons } = await loadDriveLessons(module.id, target, native, false);
      for (const lesson of lessons) {
        if (lesson.pending) pendingCount++;
        const words = driveLessonWords(lesson).map(({ word }) =>
          target === "English" ? word.es : word.en,
        );
        for (const text of words) add(text, pair, "web");
        if (words.length && (!pilotLessons.has(pair) || lesson.id === `${preferredId}:1`)) {
          pilotLessons.set(pair, { id: lesson.id, text: words });
        }
      }
    }
    if (pendingCount) pending.push({ pair, lessonsNeedingPreparation: pendingCount });
  }
} finally {
  globalThis.fetch = originalFetch;
  await vite.close();
}

for (const resource of values["native-resources"] ?? []) {
  const [source, root] = resource.split("=", 2);
  if (!source || !root) throw new Error("Use --native-resources platform=/path/to/Resources");
  const languages = join(root, "Languages");
  for (const name of await readdir(languages)) {
    if (!name.match(/^[a-z]{2,3}$/)) continue;
    const base = join(languages, name);
    const pack = await read(join(base, "pack.json"));
    if (pack.native.default !== "en" && pack.code !== "en") continue;
    let files = await readdir(base);
    files = files.filter((file) => /^core60.*\.json$/.test(file));
    const pair =
      pack.code === "en"
        ? `${pack.native.names[pack.native.default]} → English`
        : `English → ${pack.name}`;
    for (const file of files) {
      const catalog = await read(join(base, file));
      const starter =
        catalog.modules.find((module) => module.id.endsWith("-basics")) ?? catalog.modules[0];
      const first = starter?.lessons[0];
      if (first) {
        pilotLessons.set(`${source}: ${pair}`, {
          id: first.id,
          text: first.items.map((item) => (pack.code === "en" ? item.target : item.native)),
        });
      }
      for (const module of catalog.modules.filter(({ id }) => includeModule(id))) {
        for (const lesson of module.lessons) {
          for (const item of lesson.items)
            add(pack.code === "en" ? item.target : item.native, pair, source);
        }
      }
    }
  }
}

const inventory = {
  schema: 1,
  locale: "en-US",
  pairs: Object.fromEntries([...pairs].map(([pair, texts]) => [pair, texts.size])),
  pending,
  cues: [...cues].map(([text, use]) => ({
    text,
    pairs: [...use.pairs],
    sources: [...use.sources],
  })),
};
if (!inventory.cues.length) throw new Error("No English cues found");
await writeFile(values.output, JSON.stringify(inventory, null, 2) + "\n");
if (values["pilot-output"]) {
  const texts = new Set(
    [...pilotLessons.values()].flatMap((lesson) =>
      lesson.text.map((text) => text.trim().normalize("NFC")),
    ),
  );
  await writeFile(
    values["pilot-output"],
    JSON.stringify(
      {
        ...inventory,
        pilotLessons: Object.fromEntries(pilotLessons),
        cues: inventory.cues.filter(({ text }) => texts.has(text)),
      },
      null,
      2,
    ) + "\n",
  );
}
console.log(
  JSON.stringify({ uniqueEnglish: inventory.cues.length, pairs: inventory.pairs, pending }),
);
