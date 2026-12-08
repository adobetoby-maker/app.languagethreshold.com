// Versioned snapshots keep an already-shared day's puzzle reproducible.
import { readFileSync, existsSync, writeFileSync } from "node:fs";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const modules = json("public/lesson-content/index.json").files.filter(
  (row) => row.language === "es",
);
const index = json("src/data/curriculum-word-index.json");
const byLesson = new Map();
for (const [es, en, moduleIndex, lesson] of index.entries) {
  const m = index.modules[moduleIndex];
  if (m.target !== "Spanish" || m.native !== "English") continue;
  const key = m.id + ":" + lesson;
  if (!byLesson.has(key)) byLesson.set(key, []);
  byLesson.get(key).push({ es, en });
}
const first = [
  "orthopedics",
  "roofing",
  "soccer",
  "restaurant-hospitality",
  "travel-airport-luggage",
  "personal-money",
  "nursing",
];
const stage = (id) => (id.startsWith("foundation-") ? 1 : id.startsWith("master-") ? 2 : 0);
function order(id) {
  const base = id.replace(/^(foundation|master)-/, "");
  return first.includes(base) ? String(first.indexOf(base)) : "9" + base;
}
const catalog = modules
  .sort(
    (a, b) =>
      stage(a.module) - stage(b.module) || order(a.module).localeCompare(order(b.module), "en"),
  )
  .map(({ module: id }) => {
    const course = json("public/lesson-content/es/" + id + ".json");
    const foundation = "src/data/core60/es/" + id + ".json";
    const authored = existsSync(foundation) ? json(foundation).lessons : [];
    const decksPath = "public/lesson-decks/es/" + id + ".json";
    const decks = existsSync(decksPath) ? json(decksPath).lessons : {};
    const sets = [];
    for (const [number, lesson] of Object.entries(course.lessons)) {
      const words = [
        ...(authored.find((l) => l.n === Number(number))?.words || []),
        ...(lesson.words || []),
        ...(decks[number] || []),
        ...(byLesson.get(id + ":" + number) || []),
        ...(lesson.verbs || []).map((v) => ({ es: v.infinitive, en: v.native })),
      ];
      const seen = new Set();
      const picks = [];
      for (const word of words) {
        const es = word.es?.trim().normalize("NFC"),
          en = word.en?.trim();
        if (
          !es ||
          !en ||
          es.length > 30 ||
          en.length > 65 ||
          !/^[a-záéíóúüñ ]+$/iu.test(es) ||
          es.length < 3 ||
          seen.has(es.toLowerCase()) ||
          es.toLowerCase() === en.toLowerCase()
        )
          continue;
        picks.push([es, en]);
        seen.add(es.toLowerCase());
        if (picks.length === 3) break;
      }
      if (picks.length === 3) sets.push({ lesson: Number(number), words: picks });
      if (sets.length === 4) break;
    }
    if (!sets.length) throw Error("No complete three-word set for " + id);
    return { id, sets };
  });
writeFileSync("src/data/daily-word-games-v1.json", JSON.stringify(catalog) + "\n");
console.log(
  catalog.length,
  "curriculum modules,",
  catalog.reduce((sum, m) => sum + m.sets.length, 0),
  "three-word challenges",
);
