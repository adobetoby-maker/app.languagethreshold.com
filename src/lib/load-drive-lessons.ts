import { loadStageCurriculum } from "@/data/core60-stages";
import { getCurriculum } from "@/data/curriculum";
import { catalogLessonPack, loadCatalogCurriculum } from "@/data/language-packs/catalog-lessons";
import { getModule, moduleSupportsLearningPair } from "@/data/modules";
import { spanishPatternWords } from "@/data/spanish-basics";
import type { Language, NativeLanguage } from "@/state/app-state";
import { core60PathOfPair } from "@/lib/core60-path";
import { loadLessonContent } from "@/lib/lesson-content";
import {
  contentNativeLanguage,
  pickContentPassage,
  pickContentWords,
} from "@/lib/lesson-content-core";
import { loadLessonDeck } from "@/lib/lesson-words";
import {
  authoredWordsPairForModule,
  deckNativeLanguage,
  pickAuthoredWords,
  pickDeckWords,
  lessonWordsKey,
  readCachedWords,
} from "@/lib/lesson-words-core";
import { authoredLessonReading } from "@/lib/lesson-reading";
import { driveLessonWords, type DriveLesson } from "@/lib/drive-lesson-run";

export async function loadDriveLessons(
  moduleId: string,
  target: Language,
  native: NativeLanguage,
  fullAccess: boolean,
) {
  const path = fullAccess ? core60PathOfPair(moduleId, target, native) : null;
  const stages = path
    ? path.steps.filter((step) => step.available).map((step) => step.moduleId)
    : [moduleId];
  const batches = await Promise.all(
    stages.map(async (stage) => {
      const module = getModule(stage);
      if (!module || !moduleSupportsLearningPair(module, target, native))
        return { lessons: [], unavailable: [stage] };
      const catalog = catalogLessonPack(target);
      if (!getCurriculum(stage, target, native)) {
        if (catalog) await loadCatalogCurriculum(stage, catalog);
        else await loadStageCurriculum(stage, { targetLanguage: target, nativeLanguage: native });
      }
      const curriculum = getCurriculum(stage, target, native);
      if (!curriculum) return { lessons: [], unavailable: [stage] };
      const writtenFor = authoredWordsPairForModule(module);
      // Lesson numbers describe the progression within each stage.
      const ordered = [...curriculum.lessons].sort((a, b) => a.n - b.n);
      const authored = ordered.map((lesson) =>
        pickAuthoredWords(lesson.words, target, native, writtenFor),
      );
      const needsFallback = authored.some((words) => words === null);
      const [content, deck] = needsFallback
        ? await Promise.all([
            native === contentNativeLanguage(target) ? loadLessonContent(stage, target) : null,
            native === deckNativeLanguage(target) ? loadLessonDeck(stage, target) : null,
          ])
        : [null, null];
      const lessons: DriveLesson[] = ordered.map((lesson, index) => {
        const saved =
          authored[index] ??
          pickContentWords(content, lesson.n, native) ??
          pickDeckWords(deck, lesson.n, native) ??
          readCachedWords(lessonWordsKey(stage, lesson.n, target, native)) ??
          (content?.nativeLanguage === native ? content.lessons[String(lesson.n)]?.words : null) ??
          [];
        const patterns = spanishPatternWords(stage, lesson.n, target, native);
        const entry: DriveLesson = {
          id: `${stage}:${lesson.n}`,
          title: lesson.title,
          words: patterns
            ? [...patterns, ...saved.filter((word) => word.kind === "phrase")]
            : saved,
        };
        if (driveLessonWords(entry).length) return entry;

        const reading = authoredLessonReading(stage, lesson.n, target, native);
        const passage = pickContentPassage(content, lesson.n, native);
        const pairs =
          reading?.sentences.map(({ target, en }) => ({ es: target, en })) ??
          passage?.target.map((es, index) => ({ es, en: passage.native[index] })) ??
          [];
        const phrases = pairs.flatMap(({ es, en }) =>
          es?.trim() && en?.trim() ? [{ es, en, kind: "phrase" as const }] : [],
        );
        return phrases.length
          ? { ...entry, words: phrases }
          : { ...entry, pending: { moduleId: stage, lessonNumber: lesson.n } };
      });
      return { lessons, unavailable: [] };
    }),
  );
  return {
    lessons: batches.flatMap((batch) => batch.lessons),
    unavailable: batches.flatMap((batch) => batch.unavailable),
  };
}
