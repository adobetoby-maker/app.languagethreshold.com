import { financeTeaching, FINANCE_VERSION } from "./finance.ts";
import { interestTeaching, INTERESTS_SPANISH_VERSION } from "./interests-spanish.ts";
import { orCleaningTeaching, OR_CLEANING_VERSION } from "./or-cleaning.ts";
import { placeTeaching, PLACE_VERSION } from "./place-directions.ts";
import { soundTeaching, SOUND_PRACTICE_VERSION } from "./sound-like-a-native.ts";
import { spanishBasicsTeaching, SPANISH_BASICS_VERSION } from "./spanish-basics.ts";
import { japaneseBasicsTeaching, JAPANESE_BASICS_VERSION } from "./japanese-basics.ts";
import { roofingTeachingSettings } from "./roofing-teaching.ts";
import { LANDSCAPER_LESSON_CONTENT } from "./landscaper-lesson-content.ts";
import { FOREMAN_LESSON_CONTENT } from "./construction-foreman-lesson-content.ts";
import { lessonTeachingSettings } from "../lib/teaching-settings.ts";
import { militaryTeachingSettings, MILITARY_PRACTICE_VERSION } from "./military-practice.ts";
import { catalogCourseLesson, catalogLessonPack } from "./language-packs/catalog-lessons.ts";
import { nativeLanguageName } from "./languages.ts";

/**
 * A French or Italian course lesson (French 101 … Cognates) teaches with the same settings as its
 * Spanish twin's course lessons: the stage's settings, with the lesson's speaking prompt as the
 * response task. Null for every other module and language.
 */
function catalogCourseTeaching(moduleId: string, n: number, target: string, native: string) {
  const pack = catalogLessonPack(target);
  if (!pack || native !== nativeLanguageName(pack.native.default)) return null;
  const course = catalogCourseLesson(moduleId, n, target);
  if (!course) return null;
  return lessonTeachingSettings(
    course.stage === "foundation" ? 1 : course.stage === "master" ? 30 : Math.min(n, 30),
    course.speaking,
  );
}

/** An authored track belongs to its exact target/instruction pair. */
export function moduleTeachingSettings(
  moduleId: string,
  n: number,
  target: string,
  native: string,
) {
  const finance = financeTeaching(moduleId, n, target, native);
  if (finance) return finance;
  const interest = interestTeaching(moduleId, n, target, native);
  if (interest) return interest;
  const cleaning = orCleaningTeaching(moduleId, n, target, native);
  if (cleaning) return cleaning;
  if (target === "English" && native === "Spanish") return militaryTeachingSettings(moduleId, n);
  if (target === "Japanese" && native === "English")
    return japaneseBasicsTeaching(moduleId, n, target, native);
  const course = catalogCourseTeaching(moduleId, n, target, native);
  if (course) return course;
  if (target !== "Spanish" || native !== "English") return null;
  const place = placeTeaching(moduleId, n);
  if (place) return place;
  const sound = soundTeaching(moduleId, n);
  if (sound) return sound;
  const basics = spanishBasicsTeaching(moduleId, n);
  if (basics) return basics;
  if (moduleId === "roofing") return roofingTeachingSettings(n);
  const draft =
    moduleId === "landscaper"
      ? LANDSCAPER_LESSON_CONTENT[n]
      : moduleId === "construction-foreman"
        ? FOREMAN_LESSON_CONTENT[n]
        : null;
  return draft ? lessonTeachingSettings(n, draft.objective) : null;
}

export const ROOFING_PRACTICE_VERSION = "roofing-es-en-2026-10-16-draft";
export function modulePracticeVersion(moduleId: string, target: string, native: string) {
  if (financeTeaching(moduleId, 1, target, native)) return FINANCE_VERSION;
  if (interestTeaching(moduleId, 1, target, native)) return INTERESTS_SPANISH_VERSION;
  if (orCleaningTeaching(moduleId, 1, target, native)) return OR_CLEANING_VERSION;
  if (
    target === "Japanese" &&
    native === "English" &&
    japaneseBasicsTeaching(moduleId, 1, target, native)
  )
    return JAPANESE_BASICS_VERSION;
  if (target === "English" && native === "Spanish" && militaryTeachingSettings(moduleId, 1))
    return MILITARY_PRACTICE_VERSION;
  if (target === "Spanish" && native === "English") {
    if (placeTeaching(moduleId, 1)) return PLACE_VERSION;
    if (soundTeaching(moduleId, 1)) return SOUND_PRACTICE_VERSION;
    if (spanishBasicsTeaching(moduleId, 1))
      return moduleId.includes("spanish-basics")
        ? SPANISH_BASICS_VERSION
        : "spanish-next-es-en-2026-11-01-draft";
    if (moduleId === "roofing") return ROOFING_PRACTICE_VERSION;
    if (moduleId === "landscaper") return "landscaper-es-en-2026-10-16-draft";
    if (moduleId === "construction-foreman") return "construction-foreman-es-en-2026-10-16-draft";
  }
  return "unversioned-app-draft";
}
