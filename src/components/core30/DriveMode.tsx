import { testVoices } from "@/lib/samoan-listening-test";
import type { SpeakEnglishVoice } from "@/lib/speak-english-recordings";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Play, Repeat1, SkipForward, SlidersHorizontal } from "lucide-react";
import { encodeGoogleVoicePreference } from "@/data/mission-tts";
import { getModule } from "@/data/modules";
import { nativeLanguageCode } from "@/data/languages";
import { packFor } from "@/data/language-packs/registry";
import { useApp, type Language, type NativeLanguage, type UserVocabItem } from "@/state/app-state";
import { vocabWordKey } from "@/state/vocab-store";
import { useAuth } from "@/state/auth-state";
import { useSpeech } from "@/state/speech-state";
import { useSubscription } from "@/state/subscription-state";
import { foundationAccess } from "@/lib/core30-plan";
import { hdListeningSupported } from "@/lib/listening-audio";
import { prepareBrowserPlayback } from "@/lib/browser-audio-session";
import {
  buildDriveBlocks,
  customizeDriveLessons,
  firstDriveLessonCue,
  driveLessonWords,
  type DriveCue,
  nextDriveCue,
  playDriveCue,
  type DriveBlock,
  type DriveLessonSelection,
  type DrivePhase,
} from "@/lib/drive-lesson-run";
import { prepareLessonWords } from "@/lib/lesson-words";
import { loadDriveLessons } from "@/lib/load-drive-lessons";
import { playPracticePause, speakRemote } from "@/lib/tts";
import { CustomizeDriveLesson } from "./CustomizeDriveLesson";
import { SavedVocabRuns } from "./SavedVocabRuns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Source = { kind: "course"; moduleId: string; lessonNumber?: number } | { kind: "vocab" };

type RunContext = {
  source: Source;
  target: Language;
  native: NativeLanguage;
};

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener("abort", finish, { once: true });
  });
}

export function DriveMode({
  open,
  onClose,
  ...context
}: RunContext & { open: boolean; onClose(): void }) {
  const [focused, setFocused] = useState(false);
  const { isActive, loading } = useSubscription();
  const { user, loading: authLoading } = useAuth();
  const { state, profileReadyUserId } = useApp();
  const isVocab = context.source.kind === "vocab";
  const vocabReady = !authLoading && state.hydrated && profileReadyUserId === (user?.id ?? null);
  const free =
    context.source.kind === "course" &&
    foundationAccess(context.source.moduleId, "core30", {
      loading: authLoading,
      signedIn: Boolean(user?.email),
    }) === "free";
  const ready = isVocab ? vocabReady : free || (!loading && isActive);
  const useFocusedLayout = focused && ready;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        className={
          useFocusedLayout
            ? "lt-drive-focused translate-x-0 translate-y-0"
            : "max-h-[90dvh] overflow-y-auto [&>[data-overlay-close]]:absolute [&>[data-overlay-close]]:right-4 [&>[data-overlay-close]]:top-4 [&>[data-overlay-close]]:bg-transparent"
        }
      >
        <DialogHeader className={useFocusedLayout ? "sr-only" : "min-h-11 pr-12 text-left"}>
          <DialogTitle>{isVocab ? "My Vocab Speak Run" : "Speak"}</DialogTitle>
          <DialogDescription>
            {isVocab
              ? "Choose the words and phrases you want to practice aloud."
              : `Hear each prompt and the answer twice in ${context.target}. Then say it aloud in the pause. Blocks play in order automatically.`}
          </DialogDescription>
        </DialogHeader>
        {open &&
          (ready ? (
            <DrivePlayer
              key={`${user?.id ?? ""}:${context.target}:${context.native}:${isActive}`}
              {...context}
              fullAccess={isActive}
              focused={focused}
              setFocused={setFocused}
            />
          ) : (
            <p role="status" className="text-sm">
              {isVocab
                ? "Loading My Vocab…"
                : loading || authLoading
                  ? "Checking course access…"
                  : "Open Study to sign in or unlock this course."}
            </p>
          ))}
      </DialogContent>
    </Dialog>
  );
}

function DrivePlayer({
  source,
  target,
  native,
  fullAccess,
  focused,
  setFocused,
}: RunContext & {
  fullAccess: boolean;
  focused: boolean;
  setFocused(focused: boolean): void;
}) {
  const isVocab = source.kind === "vocab";
  const moduleId = source.kind === "course" ? source.moduleId : undefined;
  const lessonNumber = source.kind === "course" ? source.lessonNumber : undefined;
  const {
    state: { userVocab },
  } = useApp();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [course, setCourse] = useState<Awaited<ReturnType<typeof loadDriveLessons>> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [position, setPosition] = useState({ block: 0, cue: 0 });
  const [playing, setPlaying] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [audible, setAudible] = useState(false);
  const [notice, setNotice] = useState("");
  const [phase, setPhase] = useState<DrivePhase | null>(null);
  const [lessonSelections, setLessonSelections] = useState<
    ReadonlyMap<string, DriveLessonSelection>
  >(() => new Map());
  const [customizing, setCustomizing] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const repeatLesson = useRef(false);
  const [englishVoice, setEnglishVoice] = useState<SpeakEnglishVoice>("female");
  const [targetVoice, setTargetVoice] = useState<SpeakEnglishVoice>("female");
  const targetVoiceLanguage = target === "English" ? native : target;
  const targetVoiceKey = `lt-speak-target-voice-${targetVoiceLanguage}`;
  useEffect(() => {
    try {
      setEnglishVoice(
        window.localStorage.getItem("lt-speak-english-voice") === "male" ? "male" : "female",
      );
      setTargetVoice(window.localStorage.getItem(targetVoiceKey) === "male" ? "male" : "female");
    } catch {
      /* Keep the default when storage is unavailable. */
    }
  }, [targetVoiceKey]);
  const [display, setDisplay] = useState<"audio" | "phrases">("audio");
  const controller = useRef<AbortController | null>(null);
  const centerButton = useRef<HTMLButtonElement>(null);
  const setupButton = useRef<HTMLButtonElement>(null);
  const { user, isCurrentUser } = useAuth();
  const { accent, listeningPlan, stop: stopSpeech, voiceSettings, samoanReview } = useSpeech();

  const vocab = useMemo<Map<string, UserVocabItem>>(
    () =>
      isVocab
        ? new Map(
            userVocab
              .filter(({ word, translation }) => word?.trim() && translation?.trim())
              .map((item) => [vocabWordKey(item.word), item]),
          )
        : new Map(),
    [isVocab, userVocab],
  );
  const [vocabSession, setVocabSession] = useState<DriveBlock[] | null>(null);
  const plannedBlocks = useMemo(() => {
    if (!isVocab) {
      return buildDriveBlocks(customizeDriveLessons(course?.lessons ?? [], lessonSelections));
    }
    return buildDriveBlocks([
      {
        id: "my-vocab",
        title: "My Vocab",
        reviewEarlierCues: false,
        words: selected.flatMap((key) => {
          const entry = vocab.get(key);
          return entry ? [{ en: entry.translation, es: entry.word, kind: "term" }] : [];
        }),
      },
    ]);
  }, [course, isVocab, lessonSelections, selected, vocab]);
  const blocks = vocabSession ?? plannedBlocks;
  const block = blocks[position.block];
  const cue = block?.cues[position.cue];
  const currentLesson = course?.lessons.find(({ id }) => id === cue?.lessonId);

  useEffect(() => {
    if (!moduleId) {
      return () => {
        controller.current?.abort();
        controller.current = null;
      };
    }
    let mounted = true;
    void loadDriveLessons(moduleId, target, native, fullAccess).then(
      (result) => {
        if (!mounted) return;
        const loaded = buildDriveBlocks(result.lessons);
        const currentStage = result.lessons.find(({ id }) => id.startsWith(`${moduleId}:`));
        const requested =
          lessonNumber === undefined
            ? null
            : firstDriveLessonCue(loaded, `${moduleId}:${lessonNumber}`);
        const start = requested ?? (currentStage && firstDriveLessonCue(loaded, currentStage.id));
        if (start) setPosition(start);
        setCourse(result);
      },
      () => {
        if (mounted) setLoadFailed(true);
      },
    );
    return () => {
      mounted = false;
      controller.current?.abort();
      controller.current = null;
    };
  }, [moduleId, target, native, fullAccess, lessonNumber, attempt]);

  useEffect(() => {
    (focused ? centerButton : setupButton).current?.focus({ preventScroll: true });
  }, [focused]);

  function pause() {
    controller.current?.abort();
    controller.current = null;
    setPlaying(false);
    setPreparing(false);
    setAudible(false);
  }

  function backToBlocks() {
    pause();
    setPhase(null);
    setVocabSession(null);
    setFocused(false);
  }

  useEffect(() => {
    if (!playing || !navigator.mediaSession) return;
    const media = navigator.mediaSession;
    media.metadata = new MediaMetadata({
      title: cue?.title ?? "Speak",
      artist: "Language Threshold",
    });
    media.playbackState = "playing";
    media.setActionHandler("pause", () => {
      controller.current?.abort();
      controller.current = null;
      setPlaying(false);
      setAudible(false);
      setPreparing(false);
    });
    return () => {
      media.setActionHandler("pause", null);
      media.playbackState = "none";
      media.metadata = null;
    };
  }, [cue?.title, playing]);

  async function resolveLesson(
    item: DriveCue,
    loaded: NonNullable<typeof course>,
    controller: AbortController,
  ) {
    if (!item.pending || !fullAccess) {
      throw new Error("This lesson’s Speak word list is unavailable.");
    }
    setPreparing(true);
    try {
      const words = await prepareLessonWords({
        ...item.pending,
        language: target,
        nativeLanguage: native,
      });
      if (controller.signal.aborted) return null;
      const original = loaded.lessons.find((lesson) => lesson.id === item.lessonId);
      if (!original) throw new Error("This lesson isn’t available.");
      const lesson = { ...original, words, pending: undefined };
      if (!driveLessonWords(lesson).length)
        throw new Error("This lesson has no playable words yet.");
      const next = {
        ...loaded,
        lessons: loaded.lessons.map((entry) => (entry.id === lesson.id ? lesson : entry)),
      };
      const nextBlocks = buildDriveBlocks(customizeDriveLessons(next.lessons, lessonSelections));
      const nextPosition = firstDriveLessonCue(nextBlocks, lesson.id);
      if (!nextPosition) throw new Error("This lesson has no playable words yet.");
      setCourse(next);
      setPosition(nextPosition);
      return { course: next, blocks: nextBlocks, position: nextPosition };
    } finally {
      if (!controller.signal.aborted) setPreparing(false);
    }
  }

  async function customize() {
    if (!course || !cue || controller.current) return;
    if (!cue.pending) {
      setCustomizing(true);
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setNotice("");
    try {
      if (await resolveLesson(cue, course, request)) setCustomizing(true);
    } catch (error) {
      if (!request.signal.aborted)
        setNotice(
          error instanceof Error ? error.message : "Couldn’t prepare this lesson. Try again.",
        );
    } finally {
      if (controller.current === request) controller.current = null;
    }
  }

  async function play(startAt = position) {
    if (!blocks[startAt.block]?.cues[startAt.cue] || controller.current) return;
    stopSpeech();
    prepareBrowserPlayback();
    const run = new AbortController();
    controller.current = run;
    const actor = user?.id ?? "";
    const active = () => !run.signal.aborted && (!actor || isCurrentUser(actor));
    const cueLocale =
      packFor(native)?.speech.tts.languageCode ?? nativeLanguageCode(native) ?? native;
    const plan = listeningPlan(accent);
    const gender = voiceSettings.listeningGender === "man" ? "male" : "female";
    const speak = async (text: string, isAnswer: boolean) => {
      let start: number | undefined;
      let duration: number | undefined;
      try {
        const locale = isAnswer ? accent : cueLocale;
        const english = (isAnswer ? target : native) === "English";
        const usesRunChoice = !isVocab && (english || isAnswer || target === "English");
        const choice = english ? englishVoice : targetVoice;
        const cloudVoice =
          usesRunChoice && isAnswer && hdListeningSupported(locale) && plan.mode !== "device"
            ? encodeGoogleVoicePreference({
                name: `${locale}-Chirp3-HD-${choice === "male" ? "Charon" : "Aoede"}`,
                languageCodes: [locale],
              })
            : null;
        await speakRemote(text, locale, {
          rate: 0.95,
          speakRunEnglishVoice: isVocab ? undefined : englishVoice,
          signal: run.signal,
          owner: { userId: actor, isCurrent: active },
          voiceURI: usesRunChoice ? cloudVoice : isAnswer ? plan.voiceURI : null,
          recordedGender: usesRunChoice
            ? choice
            : isAnswer
              ? (plan.recordedGender ?? gender)
              : "female",
          cloudOnly: isAnswer && plan.strict,
          cloudAllowed: isAnswer && plan.cloudAllowed,
          onPlaybackStart: () => {
            start = performance.now();
            if (controller.current === run) setAudible(true);
          },
          onend: () => {
            if (start !== undefined) duration = Math.max(0, performance.now() - start);
            if (controller.current === run) setAudible(false);
          },
        });
      } finally {
        if (controller.current === run) setAudible(false);
      }
      if (active() && duration === undefined) throw new Error("Audio did not finish");
      return duration ?? 0;
    };

    if (isVocab) setVocabSession(blocks);
    setFocused(true);
    setPlaying(true);
    setNotice("");
    let runCourse = course;
    let runBlocks = blocks;
    let cursor: typeof position | null = startAt;
    try {
      while (cursor && active()) {
        const item = runBlocks[cursor.block].cues[cursor.cue];
        setPosition(cursor);
        if (item.pending && runCourse) {
          const prepared = await resolveLesson(item, runCourse, run);
          if (!prepared || !active()) break;
          runCourse = prepared.course;
          runBlocks = prepared.blocks;
          cursor = prepared.position;
          continue;
        }
        const playPause = (ms: number) =>
          playPracticePause(ms, run.signal).catch(() => wait(ms, run.signal));
        await playDriveCue(item, speak, playPause, active, setPhase);
        if (!active()) break;
        cursor = nextDriveCue(runBlocks, cursor, repeatLesson.current);
      }
      if (active()) setNotice("Run complete.");
    } catch (error) {
      if (active()) {
        const item = cursor && runBlocks[cursor.block].cues[cursor.cue];
        setNotice(
          item?.pending && error instanceof Error
            ? error.message
            : "Audio stopped. Press Play to retry this cue.",
        );
      }
    } finally {
      if (controller.current === run) {
        controller.current = null;
        setPlaying(false);
        setAudible(false);
      }
    }
  }

  if (!isVocab && (loadFailed || (course && !blocks.length))) {
    return (
      <div className="space-y-3">
        <p role="status">This course has no audio practice cues right now.</p>
        <button
          type="button"
          className="min-h-11 rounded-xl border px-4"
          onClick={() => {
            setCourse(null);
            setLoadFailed(false);
            setAttempt((value) => value + 1);
          }}
        >
          Reload lessons
        </button>
      </div>
    );
  }
  if (!isVocab && (!course || !cue)) return <p role="status">Preparing audio blocks…</p>;

  if (focused && cue) {
    const phrase = cue.pending
      ? cue.title
      : phase === "answer" || phase === "practice"
        ? cue.answer
        : cue.prompt;
    return (
      <div className="lt-drive-player" data-testid="speak-focused-player">
        {!isVocab && (
          <button
            type="button"
            className="lt-drive-repeat"
            aria-label="Repeat lesson"
            aria-pressed={repeating}
            title={repeating ? "Repeat this lesson" : "Continue to the next lesson"}
            onClick={() => {
              repeatLesson.current = !repeatLesson.current;
              setRepeating(repeatLesson.current);
            }}
          >
            {repeating ? (
              <Repeat1 size={21} aria-hidden="true" />
            ) : (
              <SkipForward size={21} aria-hidden="true" />
            )}
            <span aria-hidden="true">{repeating ? "Repeat" : "Continue"}</span>
          </button>
        )}
        {!playing && (
          <button
            type="button"
            className="lt-drive-back"
            onClick={backToBlocks}
            aria-label={isVocab ? "Back to word selection" : "Back to blocks"}
          >
            <ArrowLeft size={23} aria-hidden="true" />
          </button>
        )}
        <button
          ref={centerButton}
          type="button"
          className="lt-drive-center"
          onClick={playing ? pause : () => void play()}
          aria-labelledby="drive-playback-action"
          aria-describedby={display === "phrases" ? "drive-current-phrase" : undefined}
        >
          <span id="drive-playback-action" className="sr-only">
            {playing ? "Pause playback" : "Resume playback"}
          </span>
          {display === "audio" ? (
            <span
              aria-hidden="true"
              className="lt-drive-waveform"
              data-testid="speak-waveform"
              data-audible={audible}
            >
              {Array.from({ length: 9 }, (_, index) => (
                <i key={index} />
              ))}
            </span>
          ) : (
            <span
              id="drive-current-phrase"
              className="lt-drive-phrase"
              data-testid="speak-phrase-screen"
            >
              {phrase}
            </span>
          )}
          {!playing && <Play className="lt-drive-resume" size={21} aria-hidden="true" />}
        </button>
        {(notice || preparing) && (
          <p className="lt-drive-notice" role="status">
            {preparing ? "Preparing this lesson’s words…" : notice}
          </p>
        )}
        <div className="lt-drive-display" role="group" aria-label="Playback display">
          <button
            type="button"
            aria-pressed={display === "audio"}
            onClick={() => setDisplay("audio")}
          >
            Audio
          </button>
          <button
            type="button"
            aria-pressed={display === "phrases"}
            onClick={() => setDisplay("phrases")}
          >
            Phrase
          </button>
        </div>
      </div>
    );
  }

  if (isVocab) {
    if (!vocab.size) {
      return <p className="text-sm">Save a word to My Vocab to build a Speak run.</p>;
    }
    const filter = vocabWordKey(query);
    const visible = [...vocab].filter(
      ([key, { translation }]) =>
        key.includes(filter) || vocabWordKey(translation).includes(filter),
    );
    const order = new Map(selected.map((key, index) => [key, index + 1]));
    const count = blocks.reduce((sum, entry) => sum + entry.cues.length, 0);
    const minutes = Math.ceil(blocks.reduce((sum, entry) => sum + entry.estimatedMs, 0) / 60_000);
    return (
      <div className="space-y-3">
        <label className="grid gap-1.5 text-sm font-semibold">
          Find a word or meaning
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-h-11 rounded-xl border border-border bg-background px-3"
          />
        </label>
        <ul className="max-h-[min(28dvh,22rem)] overflow-y-auto rounded-xl border border-border">
          {visible.map(([key, { word, translation }]) => (
            <li key={key} className="border-b border-border last:border-b-0">
              <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
                <input
                  type="checkbox"
                  checked={order.has(key)}
                  className="size-4 shrink-0 accent-gold"
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setSelected((previous) =>
                      checked ? [...previous, key] : previous.filter((item) => item !== key),
                    );
                    setPosition({ block: 0, cue: 0 });
                    setNotice("");
                  }}
                />
                <span className="min-w-0 break-words">
                  <span className="block font-semibold">{word}</span>
                  <span className="block text-sm text-muted-foreground">{translation}</span>
                </span>
                {order.has(key) && (
                  <span className="ml-auto text-sm tabular-nums text-gold" aria-hidden="true">
                    {order.get(key)}
                  </span>
                )}
              </label>
            </li>
          ))}
          {!visible.length && <li className="p-3 text-sm">No matching words.</li>}
        </ul>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {count} selected{count > 0 && ` · about ${minutes} min`}
        </p>
        <button
          ref={setupButton}
          type="button"
          disabled={!count}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gold px-5 font-semibold text-midnight disabled:opacity-50"
          onClick={() => {
            setPosition({ block: 0, cue: 0 });
            void play({ block: 0, cue: 0 });
          }}
        >
          <Play className="h-5 w-5" aria-hidden /> Start run
        </button>
        <SavedVocabRuns
          target={target}
          native={native}
          selection={selected.filter((key) => vocab.has(key))}
          onLoad={(keys) => {
            const available = keys.filter((key) => vocab.has(key));
            setSelected(available);
            setQuery("");
            setPosition({ block: 0, cue: 0 });
            setNotice("");
            return keys.length - available.length;
          }}
        />
      </div>
    );
  }

  if (!course || !cue || !block) return null;

  if (customizing && currentLesson) {
    return (
      <CustomizeDriveLesson
        lesson={currentLesson}
        selection={lessonSelections.get(currentLesson.id)}
        onCancel={() => setCustomizing(false)}
        onApply={(keys) => {
          const selections = new Map(lessonSelections).set(currentLesson.id, keys);
          const revised = buildDriveBlocks(customizeDriveLessons(course.lessons, selections));
          const start = firstDriveLessonCue(revised, currentLesson.id);
          if (start) setPosition(start);
          setLessonSelections(selections);
          setNotice("");
          setCustomizing(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <label className="grid gap-2 text-sm font-semibold">
        Starting lesson
        <select
          className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3"
          value={cue.lessonId}
          disabled={preparing}
          onChange={(event) => {
            const next = firstDriveLessonCue(blocks, event.target.value);
            if (next) setPosition(next);
            setNotice("");
          }}
        >
          {course.lessons.map((lesson) => {
            const separator = lesson.id.lastIndexOf(":");
            const stage = getModule(lesson.id.slice(0, separator))?.name;
            return (
              <option key={lesson.id} value={lesson.id}>
                {stage ? `${stage} · ` : ""}
                {lesson.id.slice(separator + 1)}. {lesson.title}
              </option>
            );
          })}
        </select>
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Starting block
        <select
          className="min-h-11 rounded-xl border border-border bg-background px-3"
          value={position.block}
          disabled={preparing}
          onChange={(event) => {
            setPosition({ block: Number(event.target.value), cue: 0 });
            setNotice("");
          }}
        >
          {blocks.map((entry, index) => (
            <option key={index} value={index}>
              Block {index + 1} ·{" "}
              {entry.cues.some((item) => item.pending)
                ? "time pending"
                : `~${Math.max(1, Math.round(entry.estimatedMs / 60_000))} min`}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {target === "Samoan" && samoanReview ? (
          <label className="grid gap-1 text-sm font-semibold">
            Samoan voice
            <select className="min-h-11 rounded-xl border border-border bg-background px-3"
              value={samoanReview.voice} disabled={preparing}
              onChange={(e) => {
                const next = testVoices.find((voice) => voice === e.target.value);
                if (next) samoanReview.select(next);
              }}>
              {testVoices.map((voice) => <option key={voice}>{voice}</option>)}
            </select>
          </label>
        ) : (
          <RunVoicePicker
            label={`${targetVoiceLanguage} voice`}
            voice={targetVoice}
            disabled={preparing}
            onChange={(voice) => saveRunVoice(targetVoiceKey, voice, setTargetVoice)}
          />
        )}
        {(target === "English" || native === "English") && (
          <RunVoicePicker
            label="English voice"
            voice={englishVoice}
            disabled={preparing}
            onChange={(voice) => saveRunVoice("lt-speak-english-voice", voice, setEnglishVoice)}
          />
        )}
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Block {position.block + 1} of {blocks.length} · Cue {position.cue + 1} of{" "}
          {block.cues.length}
        </p>
        <p className="mt-1 text-lg font-semibold">{cue.title}</p>
        <button
          type="button"
          className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold"
          disabled={preparing || (Boolean(cue.pending) && !fullAccess)}
          onClick={() => void customize()}
        >
          <SlidersHorizontal size={18} aria-hidden="true" /> Customize this lesson
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          ref={setupButton}
          type="button"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gold px-5 font-semibold text-midnight"
          disabled={preparing || (Boolean(cue.pending) && !fullAccess) || (target === "Samoan" && samoanReview?.status !== "ready")}
          onClick={() => void play()}
        >
          <Play className="h-5 w-5" aria-hidden />
          Play
        </button>
        {target === "Samoan" && samoanReview?.status === "loading" && <span role="status">Loading voice…</span>}
        {target === "Samoan" && samoanReview?.status === "error" && (
          <button type="button" className="min-h-12 text-gold" onClick={samoanReview.retry}>Retry audio</button>
        )}
        {position.cue > 0 && (
          <button
            type="button"
            className="min-h-12 rounded-xl border px-4"
            disabled={preparing}
            onClick={() => {
              setPosition({ block: position.block, cue: 0 });
              setNotice("");
            }}
          >
            Restart block
          </button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">Start before driving. Keep this player open.</p>
      {!!course.unavailable.length && (
        <p className="text-sm text-muted-foreground">
          {course.unavailable.length}{" "}
          {course.unavailable.length === 1 ? "lesson is" : "lessons are"} unavailable for this run.
        </p>
      )}
      {(notice || preparing || (cue.pending && !fullAccess)) && (
        <p role="status" className="text-sm">
          {preparing
            ? "Preparing this lesson’s words…"
            : notice || "This lesson’s Speak word list is unavailable."}
        </p>
      )}
    </div>
  );
}

function saveRunVoice(
  key: string,
  voice: SpeakEnglishVoice,
  update: (voice: SpeakEnglishVoice) => void,
) {
  update(voice);
  try {
    window.localStorage.setItem(key, voice);
  } catch {
    // The choice still applies to this run.
  }
}

function RunVoicePicker({
  label,
  voice,
  disabled,
  onChange,
}: {
  label: string;
  voice: SpeakEnglishVoice;
  disabled: boolean;
  onChange: (voice: SpeakEnglishVoice) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <select
        className="min-h-11 rounded-xl border border-border bg-background px-3"
        value={voice}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value === "male" ? "male" : "female")}
      >
        <option value="female">Female</option>
        <option value="male">Male</option>
      </select>
    </label>
  );
}
