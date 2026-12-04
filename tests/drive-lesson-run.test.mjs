import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDriveBlocks,
  customizeDriveLessons,
  driveLessonWords,
  nextDriveCue,
  playDriveCue,
} from "../src/lib/drive-lesson-run.ts";

const lessons = [
  { id: "foundation:1", title: "First", words: [{ en: "Hello", es: "Hola" }] },
  { id: "core:1", title: "Second", words: [{ en: "Goodbye", es: "Adiós" }] },
];

test("blocks advance in order across lessons and stop at the end", () => {
  const blocks = buildDriveBlocks(lessons, 14_000);
  assert.equal(blocks.length, 2);
  assert.deepEqual(
    blocks.map((block) => block.cues[0].lessonId),
    ["foundation:1", "core:1"],
  );
  assert.deepEqual(nextDriveCue(blocks, { block: 0, cue: 0 }), { block: 1, cue: 0 });
  assert.equal(nextDriveCue(blocks, { block: 1, cue: 0 }), null);
});

test("customizing a lesson plays the checked words in the chosen order", () => {
  const lesson = {
    ...lessons[0],
    words: [
      { en: "Hello", es: " Hola " },
      { en: "Thank you", es: "Gracias" },
      { en: "Good morning", es: "Buenos días" },
      { en: "Hello", es: "Hola" },
    ],
  };
  const options = driveLessonWords(lesson);
  assert.equal(options.length, 3);
  const selected = new Map([
    [
      lesson.id,
      [
        { key: options[2].key, included: true },
        { key: options[1].key, included: false },
        { key: options[0].key, included: true },
      ],
    ],
  ]);
  const blocks = buildDriveBlocks(customizeDriveLessons([lesson, lessons[1]], selected));
  assert.deepEqual(
    blocks.flatMap(({ cues }) => cues.map(({ answer }) => answer)),
    ["Buenos días", "Hola", "Adiós"],
  );
});

test("authored lessons keep their recap while a custom ordering plays exactly once", () => {
  const words = Array.from({ length: 6 }, (_, index) => ({
    en: `Cue ${index}`,
    es: `Respuesta ${index}`,
  }));
  const lesson = { ...lessons[0], words };
  const original = driveLessonWords(lesson).map(({ key }) => ({ key, included: true }));
  const defaults = customizeDriveLessons([lesson], new Map([[lesson.id, original]]));
  assert.equal(buildDriveBlocks(defaults)[0].cues.length, 9);
  const reversed = customizeDriveLessons([lesson], new Map([[lesson.id, [...original].reverse()]]));
  assert.deepEqual(
    buildDriveBlocks(reversed)[0].cues.map(({ answer }) => answer),
    words.map(({ es }) => es).reverse(),
  );
});

test("repeat loops the lesson across blocks and can resume advancing", () => {
  const first = { ...lessons[0], words: [...lessons[0].words, { en: "Thanks", es: "Gracias" }] };
  const blocks = buildDriveBlocks([first, lessons[1]], 14_000);
  assert.equal(blocks.length, 3);
  assert.deepEqual(nextDriveCue(blocks, { block: 0, cue: 0 }, true), { block: 1, cue: 0 });
  assert.deepEqual(nextDriveCue(blocks, { block: 1, cue: 0 }, true), { block: 0, cue: 0 });
  assert.deepEqual(nextDriveCue(blocks, { block: 1, cue: 0 }, false), { block: 2, cue: 0 });
  assert.deepEqual(nextDriveCue(blocks, { block: 2, cue: 0 }, true), { block: 2, cue: 0 });
  assert.equal(nextDriveCue(blocks, { block: 2, cue: 0 }, false), null);
});

test("a lesson waiting for words stays in sequence and has a selectable start", () => {
  const waiting = {
    id: "foundation:2",
    title: "Preparing",
    words: [],
    pending: { moduleId: "foundation", lessonNumber: 2 },
  };
  const plan = buildDriveBlocks([lessons[0], waiting, lessons[1]], 14_000);
  assert.deepEqual(
    plan.flatMap(({ cues }) => cues.map((cue) => cue.lessonId)),
    ["foundation:1", "foundation:2", "core:1"],
  );
  const next = nextDriveCue(plan, { block: 0, cue: 0 });
  assert.deepEqual(plan[next.block].cues[next.cue].pending, waiting.pending);
  assert.deepEqual(nextDriveCue(plan, { block: 0, cue: 0 }, true), { block: 0, cue: 0 });
});

test("each cue repeats the answer after two seconds and measures the practice gap", async () => {
  const cue = buildDriveBlocks(lessons)[0].cues[0];
  const actions = [];
  let playCount = 0;
  await playDriveCue(
    cue,
    async (text, answer) => {
      actions.push([text, answer]);
      return ++playCount === 3 ? 2130 : 1100;
    },
    async (ms) => {
      actions.push(ms);
    },
    () => true,
    (phase) => actions.push(phase),
  );
  assert.deepEqual(actions, [
    "prompt",
    ["Hello", false],
    "answer",
    ["Hola", true],
    2000,
    ["Hola", true],
    "practice",
    6130,
  ]);
});

test("closing or pausing the player prevents another cue from starting", async () => {
  const cue = buildDriveBlocks(lessons)[0].cues[0];
  const actions = [];
  let active = true;
  await playDriveCue(
    cue,
    async (text) => {
      actions.push(text);
      return 900;
    },
    async () => {
      active = false;
    },
    () => active,
    () => {},
  );
  assert.deepEqual(actions, ["Hello", "Hola"]);
});

test("a personal vocabulary run keeps selection order without adding review cues", () => {
  const words = ["cinco", "uno", "seis", "cuatro", "dos", "tres"].map((es) => ({ en: es, es }));
  const run = { id: "my-vocab", title: "My Vocab", words };
  const personal = buildDriveBlocks([{ ...run, reviewEarlierCues: false }], 28_000);
  assert.ok(personal.length > 1);
  assert.deepEqual(
    personal.flatMap(({ cues }) => cues.map(({ answer }) => answer)),
    words.map(({ es }) => es),
  );
  assert.equal(buildDriveBlocks([run])[0].cues.length, 9);
});
