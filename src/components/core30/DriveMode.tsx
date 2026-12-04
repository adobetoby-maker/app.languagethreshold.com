import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { nativeLanguageCode } from "@/data/languages";
import { packFor } from "@/data/language-packs/registry";
import type { Language, NativeLanguage } from "@/state/app-state";
import { useAuth } from "@/state/auth-state";
import { useSpeech } from "@/state/speech-state";
import { useSubscription } from "@/state/subscription-state";
import { foundationAccess } from "@/lib/core30-plan";
import { prepareBrowserPlayback } from "@/lib/browser-audio-session";
import {
  buildDriveBlocks,
  nextDriveCue,
  playDriveCue,
  type DrivePhase,
} from "@/lib/drive-lesson-run";
import { loadDriveLessons } from "@/lib/load-drive-lessons";
import { speakRemote } from "@/lib/tts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Course = {
  moduleId: string;
  target: Language;
  native: NativeLanguage;
  lessonNumber?: number;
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
  ...course
}: Course & { open: boolean; onClose(): void }) {
  const { isActive, loading } = useSubscription();
  const { user, loading: authLoading } = useAuth();
  const free =
    foundationAccess(course.moduleId, "core30", {
      loading: authLoading,
      signedIn: Boolean(user?.email),
    }) === "free";
  const ready = free || (!loading && isActive);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Speak</DialogTitle>
          <DialogDescription>
            Hear each prompt and the answer twice in {course.target}. Then say it aloud in the
            pause. Blocks play in order automatically.
          </DialogDescription>
        </DialogHeader>
        {open &&
          (ready ? (
            <DrivePlayer key={`${user?.id ?? ""}:${isActive}`} {...course} fullAccess={isActive} />
          ) : (
            <p role="status" className="text-sm">
              {loading || authLoading
                ? "Checking course access…"
                : "Open Study to sign in or unlock this course."}
            </p>
          ))}
      </DialogContent>
    </Dialog>
  );
}

function DrivePlayer({
  moduleId,
  target,
  native,
  lessonNumber,
  fullAccess,
}: Course & {
  fullAccess: boolean;
}) {
  const [course, setCourse] = useState<Awaited<ReturnType<typeof loadDriveLessons>> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [position, setPosition] = useState({ block: 0, cue: 0 });
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState("");
  const [phase, setPhase] = useState<DrivePhase | null>(null);
  const [display, setDisplay] = useState<"audio" | "phrases">("audio");
  const controller = useRef<AbortController | null>(null);
  const { user, isCurrentUser } = useAuth();
  const { accent, listeningPlan, stop: stopSpeech, voiceSettings } = useSpeech();

  const blocks = useMemo(() => buildDriveBlocks(course?.lessons ?? []), [course]);
  const block = blocks[position.block];
  const cue = block?.cues[position.cue];

  useEffect(() => {
    let mounted = true;
    void loadDriveLessons(moduleId, target, native, fullAccess).then(
      (result) => {
        if (!mounted) return;
        const loaded = buildDriveBlocks(result.lessons);
        if (lessonNumber !== undefined) {
          const id = `${moduleId}:${lessonNumber}`;
          const block = loaded.findIndex(({ cues }) => cues.some((item) => item.lessonId === id));
          if (block >= 0) {
            setPosition({
              block,
              cue: loaded[block].cues.findIndex((item) => item.lessonId === id),
            });
          }
        }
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

  function pause() {
    controller.current?.abort();
    controller.current = null;
    setPlaying(false);
    setPhase(null);
  }

  async function play() {
    if (!cue || controller.current) return;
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
      await speakRemote(text, isAnswer ? accent : cueLocale, {
        rate: 0.95,
        signal: run.signal,
        owner: { userId: actor, isCurrent: active },
        voiceURI: isAnswer ? plan.voiceURI : null,
        recordedGender: isAnswer ? (plan.recordedGender ?? gender) : "female",
        cloudOnly: isAnswer && plan.strict,
        cloudAllowed: isAnswer && plan.cloudAllowed,
        onPlaybackStart: () => {
          start = performance.now();
        },
        onend: () => {
          if (start !== undefined) duration = Math.max(0, performance.now() - start);
        },
      });
      if (active() && duration === undefined) throw new Error("Audio did not finish");
      return duration ?? 0;
    };

    setPlaying(true);
    setNotice("");
    try {
      let cursor: typeof position | null = position;
      while (cursor && active()) {
        const item = blocks[cursor.block].cues[cursor.cue];
        setPosition(cursor);
        await playDriveCue(item, speak, (ms) => wait(ms, run.signal), active, setPhase);
        if (!active()) break;
        cursor = nextDriveCue(blocks, cursor);
      }
      if (active()) setNotice("Run complete.");
    } catch {
      if (active()) setNotice("Audio stopped. Press Play to retry this cue.");
    } finally {
      if (controller.current === run) {
        controller.current = null;
        setPlaying(false);
        setPhase(null);
      }
    }
  }

  if (loadFailed || (course && !blocks.length)) {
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
  if (!course || !cue) return <p role="status">Preparing audio blocks…</p>;

  const phaseLabel =
    phase === "practice"
      ? "Say it aloud"
      : phase === "answer"
        ? `Listen in ${target}`
        : phase === "prompt"
          ? "Listen to the cue"
          : "Ready to play";

  return (
    <div className="space-y-4">
      <fieldset className="grid grid-cols-2 gap-2" aria-label="Playback display">
        {(["audio", "phrases"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={display === mode}
            className="min-h-11 rounded-xl border border-border px-3 text-sm font-semibold aria-pressed:border-gold aria-pressed:text-gold"
            onClick={() => setDisplay(mode)}
          >
            {mode === "audio" ? "Audio only" : "Phrase screen"}
          </button>
        ))}
      </fieldset>
      <label className="grid gap-2 text-sm font-semibold">
        Starting block
        <select
          className="min-h-11 rounded-xl border border-border bg-background px-3"
          value={position.block}
          disabled={playing}
          onChange={(event) => {
            setPosition({ block: Number(event.target.value), cue: 0 });
            setNotice("");
          }}
        >
          {blocks.map((entry, index) => (
            <option key={index} value={index}>
              Block {index + 1} · ~{Math.max(1, Math.round(entry.estimatedMs / 60_000))} min
            </option>
          ))}
        </select>
      </label>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Block {position.block + 1} of {blocks.length} · Cue {position.cue + 1} of{" "}
          {block.cues.length}
        </p>
        <p className="mt-1 text-lg font-semibold">{cue.title}</p>
        {display === "audio" && <p className="mt-1 text-sm text-muted-foreground">{phaseLabel}</p>}
      </div>
      {display === "phrases" && (
        <div
          data-testid="speak-phrase-screen"
          className="flex min-h-[22dvh] flex-col items-center justify-center gap-3 rounded-2xl bg-[#090d13] p-6 text-center text-[#f1f2f3]"
        >
          <p className="text-sm font-semibold text-[#e8bd69]">{phaseLabel}</p>
          <p className="font-display text-3xl font-semibold leading-snug sm:text-4xl">
            {phase === "answer" || phase === "practice" ? cue.answer : cue.prompt}
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gold px-5 font-semibold text-midnight"
          onClick={playing ? pause : () => void play()}
        >
          {playing ? (
            <Pause className="h-5 w-5" aria-hidden />
          ) : (
            <Play className="h-5 w-5" aria-hidden />
          )}
          {playing ? "Pause" : "Play"}
        </button>
        {position.cue > 0 && !playing && (
          <button
            type="button"
            className="min-h-12 rounded-xl border px-4"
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
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </div>
  );
}
