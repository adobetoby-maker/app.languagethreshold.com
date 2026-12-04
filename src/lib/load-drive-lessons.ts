import { loadStageCurriculum } from "@/data/core60-stages";
import { getCurriculum } from "@/data/curriculum";
import { getModule } from "@/data/modules";
import { spanishPatternWords } from "@/data/spanish-basics";
import type { Language, NativeLanguage } from "@/state/app-state";
import { core60PathOfPair } from "@/lib/core60-path";
import { loadLessonContent } from "@/lib/lesson-content";
import { pickContentWords } from "@/lib/lesson-content-core";
import { loadLessonDeck } from "@/lib/lesson-words";
import {
  authoredWordsPairForModule,
  deckNativeLanguage,
  pickAuthoredWords,
  pickDeckWords,
  lessonWordsKey,
  readCachedWords,
} from "@/lib/lesson-words-core";
import type { DriveLesson } from "@/lib/drive-lesson-run";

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
      const curriculum =
        getCurriculum(stage, target, native) ??
        (await loadStageCurriculum(stage, { targetLanguage: target, nativeLanguage: native }));
      if (!curriculum) return { lessons: [], unavailable: [stage] };
      const writtenFor = authoredWordsPairForModule(getModule(stage));
      // Lesson numbers describe the progression within each stage.
      const ordered = [...curriculum.lessons].sort((a, b) => a.n - b.n);
      const authored = ordered.map((lesson) =>
        pickAuthoredWords(lesson.words, target, native, writtenFor),
      );
      const needsFallback = authored.some((words) => words === null);
      const [content, deck] = needsFallback
        ? await Promise.all([
            loadLessonContent(stage, target),
            native === deckNativeLanguage(target) ? loadLessonDeck(stage, target) : null,
          ])
        : [null, null];
      const lessons: DriveLesson[] = ordered.map((lesson, index) => {
        const words =
          authored[index] ??
          pickContentWords(content, lesson.n, native) ??
          pickDeckWords(deck, lesson.n, native) ??
          readCachedWords(lessonWordsKey(stage, lesson.n, target, native)) ??
          [];
        const patterns = spanishPatternWords(stage, lesson.n, target, native);
        return {
          id: `${stage}:${lesson.n}`,
          title: lesson.title,
          words: patterns
            ? [...patterns, ...words.filter((word) => word.kind === "phrase")]
            : words,
        };
      });
      return {
        lessons: lessons.filter((lesson) => lesson.words.length),
        unavailable: lessons.filter((lesson) => !lesson.words.length).map((lesson) => lesson.title),
      };
    }),
  );
  return {
    lessons: batches.flatMap((batch) => batch.lessons),
    unavailable: batches.flatMap((batch) => batch.unavailable),
  };
}
