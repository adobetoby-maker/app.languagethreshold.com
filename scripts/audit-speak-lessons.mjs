// Read-only source audit. Exercises the learner's loader against local assets without generation.
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const { values } = parseArgs({
  options: {
    module: { type: "string" },
    target: { type: "string" },
    native: { type: "string" },
  },
});
if (!values.module || !values.target || !values.native) {
  console.error(
    "Usage: node scripts/audit-speak-lessons.mjs --module ID --target Spanish --native English",
  );
  process.exit(2);
}

const server = await createServer({
  logLevel: "silent",
  server: { middlewareMode: true, watch: null },
});
const originalFetch = globalThis.fetch;
try {
  const { getModule, moduleSupportsLearningPair } =
    await server.ssrLoadModule("/src/data/modules.ts");
  const { core60PathOfPair } = await server.ssrLoadModule("/src/lib/core60-path.ts");
  const { loadDriveLessons } = await server.ssrLoadModule("/src/lib/load-drive-lessons.ts");
  const { buildDriveBlocks } = await server.ssrLoadModule("/src/lib/drive-lesson-run.ts");
  const { getCurriculum } = await server.ssrLoadModule("/src/data/curriculum.ts");
  const { sameLanguage } = await server.ssrLoadModule("/src/data/language-packs/registry.ts");
  const { module: id, target, native } = values;
  const module = getModule(id);
  if (
    !module ||
    sameLanguage(target, native) ||
    !moduleSupportsLearningPair(module, target, native)
  ) {
    throw new Error(`Unsupported module or language pair: ${id}, ${target} / ${native}`);
  }

  globalThis.fetch = async (url) => {
    const path = typeof url === "string" ? url : "";
    const asset = /^\/lesson-(content|decks)\/([\w-]+)\/(catalog\/)?([\w-]+\.json)$/.exec(path);
    if (!asset) throw new Error(`Unexpected asset path: ${path}`);
    const [, area, code, catalog, name] = asset;
    if (catalog && area !== "content") throw new Error(`Unexpected catalog path: ${path}`);
    const file = catalog ? `content/language-packs/${code}/${name}` : `public${path}`;
    try {
      return new Response(await readFile(file), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      if (error.code === "ENOENT") return new Response(null, { status: 404 });
      throw error;
    }
  };

  const path = core60PathOfPair(id, target, native);
  const stages = path ? path.steps.filter(({ available }) => available) : [{ moduleId: id }];
  const { lessons, unavailable } = await loadDriveLessons(id, target, native, true);
  const expectedCounts = new Map(
    stages.map((stage) => [
      stage.moduleId,
      "lessons" in stage
        ? stage.lessons
        : (getCurriculum(stage.moduleId, target, native)?.lessons.length ?? 0),
    ]),
  );
  const expected = [...expectedCounts].flatMap(([moduleId, count]) =>
    Array.from({ length: count }, (_, index) => `${moduleId}:${index + 1}`),
  );
  const played = [
    ...new Set(
      buildDriveBlocks(lessons).flatMap(({ cues }) => cues.map(({ lessonId }) => lessonId)),
    ),
  ];
  const matchesCourse =
    played.length === expected.length && played.every((id, index) => id === expected[index]);

  console.log(
    JSON.stringify(
      {
        moduleId: id,
        targetLanguage: target,
        nativeLanguage: native,
        stages: [...expectedCounts].map(([moduleId, expectedLessons]) => {
          const stage = lessons.filter(({ id }) => id.startsWith(`${moduleId}:`));
          return {
            moduleId,
            expectedLessons,
            lessonCount: stage.length,
            prebuilt: stage.filter(({ pending }) => !pending).length,
            needsPreparation: stage
              .filter(({ pending }) => pending)
              .map(({ pending }) => pending.lessonNumber),
          };
        }),
        curriculumOrderVerified: matchesCourse && unavailable.length === 0 && lessons.length > 0,
        stagesUnavailable: unavailable,
      },
      null,
      2,
    ),
  );

  if (!matchesCourse || unavailable.length || !lessons.length) {
    process.exitCode = 1;
  }
} finally {
  globalThis.fetch = originalFetch;
  await server.close();
}
