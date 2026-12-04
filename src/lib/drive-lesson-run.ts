import type { LessonWord } from "../data/curriculum.ts";

export interface DriveLesson {
  id: string;
  title: string;
  words: readonly LessonWord[];
  reviewEarlierCues?: boolean;
  pending?: { moduleId: string; lessonNumber: number };
}

export interface DriveCue {
  lessonId: string;
  title: string;
  prompt: string;
  answer: string;
  estimatedMs: number;
  pending?: DriveLesson["pending"];
}

export type DrivePosition = { block: number; cue: number };

export interface DriveBlock {
  cues: DriveCue[];
  estimatedMs: number;
}

export const OPEN_DRIVE_MODE = "lt:open-drive-mode";
export const DRIVE_BLOCK_MS = 15 * 60_000;
export const DRIVE_REPEAT_GAP_MS = 2_000;

export function drivePracticeGapMs(spokenDurationMs: number) {
  return Math.max(0, spokenDurationMs) + 4_000;
}

function spokenMs(text: string) {
  return Math.max(950, 250 + Array.from(text).length * 64);
}

export function driveLessonWords(lesson: DriveLesson) {
  const seen = new Set<string>();
  return lesson.words.flatMap((word) => {
    const en = word.en.trim();
    const es = word.es.trim();
    const key = JSON.stringify([en, es].map((text) => text.normalize("NFC")));
    if (!en || !es || seen.has(key)) return [];
    seen.add(key);
    return [{ key, word: { ...word, en, es } }];
  });
}

export type DriveLessonSelection = readonly { key: string; included: boolean }[];

export function customizeDriveLessons(
  lessons: readonly DriveLesson[],
  selections: ReadonlyMap<string, DriveLessonSelection>,
) {
  return lessons.map((lesson) => {
    const selected = selections.get(lesson.id);
    if (!selected) return lesson;
    const options = driveLessonWords(lesson);
    const byKey = new Map(options.map(({ key, word }) => [key, word]));
    const words = selected.flatMap(({ key, included }) => {
      const word = included ? byKey.get(key) : undefined;
      byKey.delete(key);
      return word ? [word] : [];
    });
    const unchanged =
      words.length === options.length && words.every((word, index) => word === options[index].word);
    return unchanged ? lesson : { ...lesson, words, reviewEarlierCues: false };
  });
}

function lessonCues(lesson: DriveLesson): DriveCue[] {
  if (lesson.pending) {
    return [
      {
        lessonId: lesson.id,
        title: lesson.title,
        prompt: "",
        answer: "",
        estimatedMs: 0,
        pending: lesson.pending,
      },
    ];
  }
  const cues = driveLessonWords(lesson).map(({ word: { en: prompt, es: answer } }) => {
    const answerMs = spokenMs(answer);
    return {
      lessonId: lesson.id,
      title: lesson.title,
      prompt,
      answer,
      estimatedMs:
        spokenMs(prompt) + 2 * answerMs + DRIVE_REPEAT_GAP_MS + drivePracticeGapMs(answerMs),
    };
  });
  // Bring earlier material back after several intervening cues.
  return lesson.reviewEarlierCues !== false && cues.length >= 6
    ? [...cues, ...cues.slice(0, 3)]
    : cues;
}

export function buildDriveBlocks(
  lessons: readonly DriveLesson[],
  targetMs = DRIVE_BLOCK_MS,
): DriveBlock[] {
  const blocks: DriveBlock[] = [];
  let block: DriveBlock = { cues: [], estimatedMs: 0 };
  for (const cue of lessons.flatMap(lessonCues)) {
    if (block.cues.length && block.estimatedMs + cue.estimatedMs > targetMs) {
      blocks.push(block);
      block = { cues: [], estimatedMs: 0 };
    }
    block.cues.push(cue);
    block.estimatedMs += cue.estimatedMs;
  }
  if (block.cues.length) blocks.push(block);
  return blocks;
}

export function firstDriveLessonCue(
  blocks: readonly DriveBlock[],
  lessonId: string,
): DrivePosition | null {
  for (const [block, { cues }] of blocks.entries()) {
    const cue = cues.findIndex((item) => item.lessonId === lessonId);
    if (cue >= 0) return { block, cue };
  }
  return null;
}

export function nextDriveCue(
  blocks: readonly DriveBlock[],
  position: DrivePosition,
  repeatLesson = false,
): DrivePosition | null {
  const next =
    position.cue + 1 < (blocks[position.block]?.cues.length ?? 0)
      ? { block: position.block, cue: position.cue + 1 }
      : blocks[position.block + 1]
        ? { block: position.block + 1, cue: 0 }
        : null;
  const current = blocks[position.block]?.cues[position.cue];
  if (
    repeatLesson &&
    current &&
    (!next || current.lessonId !== blocks[next.block].cues[next.cue].lessonId)
  ) {
    return firstDriveLessonCue(blocks, current.lessonId);
  }
  return next;
}

export type DrivePhase = "prompt" | "answer" | "practice";

export async function playDriveCue(
  cue: DriveCue,
  speak: (text: string, isAnswer: boolean) => Promise<number>,
  wait: (durationMs: number) => Promise<void>,
  active: () => boolean,
  show: (phase: DrivePhase) => void,
) {
  show("prompt");
  await speak(cue.prompt, false);
  if (!active()) return;
  show("answer");
  await speak(cue.answer, true);
  if (!active()) return;
  await wait(DRIVE_REPEAT_GAP_MS);
  if (!active()) return;
  const duration = await speak(cue.answer, true);
  if (!active()) return;
  show("practice");
  await wait(drivePracticeGapMs(duration));
}
