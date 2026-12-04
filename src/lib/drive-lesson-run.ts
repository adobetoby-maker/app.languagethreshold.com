import type { LessonWord } from "../data/curriculum.ts";

export interface DriveLesson {
  id: string;
  title: string;
  words: readonly LessonWord[];
  reviewEarlierCues?: boolean;
}

export interface DriveCue {
  lessonId: string;
  title: string;
  prompt: string;
  answer: string;
  estimatedMs: number;
}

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

function lessonCues(lesson: DriveLesson): DriveCue[] {
  const seen = new Set<string>();
  const cues = lesson.words.flatMap(({ en, es }) => {
    const prompt = en.trim();
    const answer = es.trim();
    const key = JSON.stringify([prompt, answer].map((text) => text.normalize("NFC")));
    if (!prompt || !answer || seen.has(key)) return [];
    seen.add(key);
    const answerMs = spokenMs(answer);
    return [
      {
        lessonId: lesson.id,
        title: lesson.title,
        prompt,
        answer,
        estimatedMs:
          spokenMs(prompt) + 2 * answerMs + DRIVE_REPEAT_GAP_MS + drivePracticeGapMs(answerMs),
      },
    ];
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

export function nextDriveCue(
  blocks: readonly DriveBlock[],
  position: { block: number; cue: number },
): { block: number; cue: number } | null {
  if (position.cue + 1 < (blocks[position.block]?.cues.length ?? 0))
    return { block: position.block, cue: position.cue + 1 };
  return blocks[position.block + 1] ? { block: position.block + 1, cue: 0 } : null;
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
