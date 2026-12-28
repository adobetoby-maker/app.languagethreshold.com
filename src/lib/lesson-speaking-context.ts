import { catalogLessonPack, catalogStageOf } from "../data/language-packs/catalog-lessons.ts";
import { parseCatalogModuleFile } from "../data/language-packs/catalog.ts";
import { getLessonDefinition } from "./lesson-definition.ts";

/** Resolve teaching content on the server; the browser sends only the lesson number. */
export function lessonSpeakingContext(
  moduleId: string,
  lessonNumber: number,
  target: string,
  native: string,
): string | null {
  const lesson = getLessonDefinition({
    moduleId,
    lessonNumber,
    targetLanguage: target,
    instructionLanguage: native,
    contentVersion: "current",
  });
  if (!lesson) return null;
  const instruction =
    lesson.teaching?.speaking.context ??
    lesson.source.steps.find((step) => step.tab === "speak")?.instruction;
  return formatContext(lessonNumber, lesson, target, native, instruction);
}

// The web catalog is loaded lazily in the browser. Server chat must use the same
// stage numbering and authored words even on a cold start, without a client fetch.
export async function samoanLessonContext(
  moduleId: string,
  lessonNumber: number,
  native: string,
): Promise<string | null> {
  const pack = catalogLessonPack("Samoan");
  if (!pack || native !== "English") return null;
  const where = catalogStageOf(moduleId, pack);
  if (where?.base !== "samoan-basics") return null;
  const { default: raw } = await import("../../content/language-packs/sm/samoan-basics.json", {
    with: { type: "json" },
  });
  const course = parseCatalogModuleFile(raw, pack, where.base);
  const lesson = course?.lessons
    .filter((entry) => entry.stage === where.stage)
    .sort((a, b) => a.number - b.number)[lessonNumber - 1];
  if (!lesson) return null;
  return formatContext(
    lessonNumber,
    {
      title: lesson.title,
      objective: lesson.objective,
      words: lesson.items.map(({ target, native }) => ({ es: target, en: native })),
    },
    pack.name,
    native,
    lesson.speakingPrompt,
  );
}

function formatContext(
  lessonNumber: number,
  lesson: { title: string; objective: string; words: readonly { es: string; en: string }[] },
  target: string,
  native: string,
  instruction?: string,
): string {
  return [
    `This conversation practises lesson ${lessonNumber}: ${lesson.title}.`,
    `Lesson goal: ${lesson.objective}`,
    instruction ? `Speaking task: ${instruction}` : "",
    lesson.words.length
      ? `Lesson vocabulary (${target} — ${native}): ${lesson.words
          .slice(0, 24)
          .map((word) => `${word.es} — ${word.en}`)
          .join("; ")}`
      : "",
    "Act as the lesson's patient teacher. Start with one short question or role-play prompt tied to the speaking task. Guide the learner toward the lesson goal through give-and-take, one question at a time. Use the lesson words naturally and help when they get stuck. After they demonstrate the goal, acknowledge what they accomplished and offer to continue or return to Study. Do not claim the app has recorded completion or mastery.",
  ]
    .filter(Boolean)
    .join("\n");
}
