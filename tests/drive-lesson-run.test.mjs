import assert from "node:assert/strict";
import test from "node:test";
import { buildDriveBlocks, nextDriveCue, playDriveCue } from "../src/lib/drive-lesson-run.ts";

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
