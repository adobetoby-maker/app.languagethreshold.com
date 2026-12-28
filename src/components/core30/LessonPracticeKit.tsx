import { useSpeech } from "@/state/speech-state";
import { notifyRatingSessionCompleted } from "@/lib/app-rating";
import { useAuth } from "@/state/auth-state";
import { soundSpellingMatches } from "@/lib/sound-practice-core";
import { playFlashcardSuccess } from "@/lib/sound-effects";
// Built by TAC — 2026-10-15
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Headphones,
  Keyboard,
  Layers,
  Loader2,
  PenLine,
  Puzzle,
  RotateCcw,
  Repeat,
  Volume2,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useHandwritingReader, type WriteOutcome } from "@/hooks/use-handwriting-reader";
import { AnswerFeedback } from "@/components/core30/AnswerFeedback";
import { HandwritingPad, type HandwritingPadHandle } from "@/components/core30/HandwritingPad";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VerbPractice } from "@/components/core30/VerbPractice";
import { GameRound } from "@/components/core30/LessonVerbGames";
import { advanceLessonRecall, buildLessonRecall, recallFormLines } from "@/lib/lesson-recall";
import type { SpanishPattern } from "@/data/spanish-basics";
import { compareAnswer } from "@/lib/answer-feedback";
import { checkHandwritten } from "@/lib/handwriting-check";
import { useApp, type Language } from "@/state/app-state";
import { useFlashcards } from "@/state/flashcard-state";
import { isTextPreview } from "@/data/language-packs/pack-rules";
import { packFor, type LanguagePack } from "@/data/language-packs/registry";
import { getModule } from "@/data/modules";
import { useListeningSpeaker } from "@/hooks/use-listening-speaker";
import { lessonCardFaces, type LessonCardDirection } from "@/lib/lesson-card-direction";
import type { LessonWord } from "@/data/curriculum";
import type { LessonVerb } from "@/lib/lesson-content-core";
import {
  advanceDeck,
  buildListenOptions,
  buildMatchTiles,
  clearMatchMismatch,
  EMPTY_MATCH_BOARD,
  groupByKind,
  MATCH_MISMATCH_MS,
  matchTileState,
  shuffle,
  splitRounds,
  tapMatchTile,
  vocabKey,
  wordsToAdd,
  type MatchBoard,
  type MatchTile,
  type MatchTileState,
  typedAnswerHint,
} from "@/lib/lesson-practice";
import { isCorrectTypedAnswer, languageCode, languageTag } from "@/lib/lesson-words-core";
import { practiceKeys, typeInPlaceholder } from "@/data/language-packs/ui-text";

export type PracticeMode = "study" | "flashcards" | "match" | "verbs" | "listen" | "type" | "write";

export interface LessonPracticeKitProps {
  words: LessonWord[];
  moduleId: string;
  lessonNumber: number;
  onActivity?: (activity: PracticeMode) => void;
  /** Uncontrolled starting mode (default "study"). Ignored when `mode` is passed. */
  initialMode?: PracticeMode;
  /** Controlled mode: pass with `onModeChange` so a parent can switch the kit (e.g. open Match). */
  mode?: PracticeMode;
  onModeChange?: (mode: PracticeMode) => void;
  /**
   * The language being learned (required: no default language). It selects the pack that sets
   * the speech locale, the language names in labels, the typing check, and the language "Add to
   * my flashcards" saves under. Each word's `es` is this language; `en` is the native language.
   */
  language: string;
  /** The learner's native language, used only for labels (required). */
  nativeLanguage: string;
  matchingBatchSize?: number;
  listeningItems?: LessonWord[];
  /**
   * The lesson's authored verbs join the combined Recall deck. Optional verb-reference
   * cards remain under More recall tools; Type it keeps its conjugation drill.
   * The standalone six-tab kit ignores them.
   */
  verbs?: LessonVerb[];
  verbPattern?: SpanishPattern;
  writingResponse?: ReactNode;
}

interface KitLanguages {
  exactSpelling?: boolean;
  /** The pack of `target`; null when it has none (speech and typing fail closed). */
  pack: LanguagePack | null;
  /** Target language name, e.g. "Spanish". */
  target: string;
  /** Native language name, e.g. "English". */
  native: string;
}

// No default pair: a kit part rendered outside LessonPracticeKit is a bug, not a Spanish lesson.
const KitLanguageContext = createContext<KitLanguages | null>(null);
const useKitLanguages = (): KitLanguages => {
  const languages = useContext(KitLanguageContext);
  if (!languages) throw new Error("Lesson practice parts must render inside LessonPracticeKit");
  return languages;
};

const MODES: { id: PracticeMode; label: string; Icon: typeof BookOpen }[] = [
  { id: "study", label: "Study", Icon: BookOpen },
  { id: "flashcards", label: "Cards", Icon: Layers },
  { id: "match", label: "Match", Icon: Puzzle },
  { id: "listen", label: "Listen", Icon: Headphones },
  { id: "type", label: "Type", Icon: Keyboard },
  { id: "write", label: "Write", Icon: PenLine },
];

/** Optional drills beneath the primary combined Recall deck. */
const RECALL_MODES = MODES.filter(
  ({ id }) => id === "study" || id === "flashcards" || id === "match",
);
const VERBS_TAB = { id: "verbs" as PracticeMode, label: "Verbs", Icon: Repeat };

// ─── Shared styling ───────────────────────────────────────────────────────────

const primaryBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2 text-sm font-bold text-background transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const ghostBtn =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border/50 bg-card/30 px-4 py-2 text-sm font-semibold text-foreground transition-all duration-200 hover:border-gold/40 hover:bg-gold/5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const panel = "rounded-xl border border-border/50 bg-card/30 p-4";

// ─── Target-language speech (the learner's listening voice from Settings) ─────

function useTextOnly(pack: Parameters<typeof isTextPreview>[0]) {
  const { samoanReview } = useSpeech();
  return isTextPreview(pack) && !(pack?.code === "sm" && samoanReview?.status === "ready");
}

/**
 * Every tap on a target-language word in the kit (match tiles, cards, verb forms, study rows,
 * listening, typing and writing) is read by the learner's chosen listening voice: recorded HD
 * audio first, then the HD voice. A device voice is used only when the learner chose it.
 *
 * `card` is what the mode shows right now. Moving on from it withdraws a standing "could not
 * play in HD" notice, so its retry never reads out the previous card; audio that is already
 * playing is left alone. Modes that speak the next word as they advance leave it out.
 */
function useTargetSpeaker(card?: string | number | null): (text: string) => void {
  const { pack } = useKitLanguages();
  const { speak } = useListeningSpeaker("lesson-kit", pack, card);
  const textOnly = useTextOnly(pack);
  return useCallback((text: string) => {
    if (!textOnly) speak(text);
  }, [textOnly, speak]);
}

function SpeakButton({
  text,
  speak,
  className,
}: {
  text: string;
  speak: (text: string) => void;
  className?: string;
}) {
  const { target, pack } = useKitLanguages();
  if (useTextOnly(pack)) return null;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        speak(text);
      }}
      aria-label={`Play ${target} audio: ${text}`}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold transition-all duration-200 hover:bg-gold/20 active:scale-95",
        className,
      )}
    >
      <Volume2 className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function ProgressBar({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/30" aria-hidden="true">
      <div className="h-full bg-gold transition-all duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}

function DoneNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/10 p-3 text-sm text-foreground">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

// ─── 1. Study list ────────────────────────────────────────────────────────────

function WordRow({ word, speak }: { word: LessonWord; speak: (text: string) => void }) {
  const { target } = useKitLanguages();
  return (
    <li className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p lang={languageTag(target)} className="break-words text-base font-semibold text-gold">
          {word.es}
        </p>
        <p className="break-words text-sm text-foreground">{word.en}</p>
        {word.note ? (
          <p className="mt-0.5 break-words text-xs text-muted-foreground">{word.note}</p>
        ) : null}
      </div>
      <SpeakButton text={word.es} speak={speak} />
    </li>
  );
}

function StudyMode({ words, onComplete }: { words: LessonWord[]; onComplete: () => void }) {
  const speak = useTargetSpeaker();
  const [done, setDone] = useState(false);
  const { terms, phrases } = useMemo(() => groupByKind(words), [words]);

  return (
    <div className="space-y-4">
      {terms.length > 0 && (
        <section aria-label="Terms">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Terms ({terms.length})
          </h4>
          <ul className="space-y-2">
            {terms.map((word) => (
              <WordRow key={`${word.kind}-${word.es}`} word={word} speak={speak} />
            ))}
          </ul>
        </section>
      )}
      {phrases.length > 0 && (
        <section aria-label="Phrases">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Phrases ({phrases.length})
          </h4>
          <ul className="space-y-2">
            {phrases.map((word) => (
              <WordRow key={`${word.kind}-${word.es}`} word={word} speak={speak} />
            ))}
          </ul>
        </section>
      )}
      {done ? (
        <DoneNotice>Nice. Now try the cards, match, listen, type and write modes.</DoneNotice>
      ) : (
        <button
          type="button"
          className={cn(primaryBtn, "w-full")}
          onClick={() => {
            setDone(true);
            onComplete();
          }}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Done studying
        </button>
      )}
    </div>
  );
}

// ─── 2. Flashcards ────────────────────────────────────────────────────────────

function FlashcardsMode({ words, onComplete }: { words: LessonWord[]; onComplete: () => void }) {
  const { target, native } = useKitLanguages();
  const [direction, setDirection] = useState<LessonCardDirection>("native-to-target");
  const [queue, setQueue] = useState<number[]>(() => shuffle(words.map((_, i) => i)));
  const speak = useTargetSpeaker(queue[0] ?? null);
  const [flipped, setFlipped] = useState(false);
  const total = words.length;
  const finished = queue.length === 0;

  const answer = (outcome: "got" | "again") => {
    if (outcome === "got") void playFlashcardSuccess();
    const next = advanceDeck(queue, outcome);
    setQueue(next);
    setFlipped(false);
    if (next.length === 0) onComplete();
  };

  const restart = () => {
    setQueue(shuffle(words.map((_, i) => i)));
    setFlipped(false);
  };

  const word = finished ? null : words[queue[0]];
  const faces = word ? lessonCardFaces(word, direction) : null;
  const shown = faces ? (flipped ? faces.back : faces.front) : null;
  const shownIsTarget = shown?.role === "target";
  const shownLang = languageTag(shownIsTarget ? target : native);

  return (
    <div className="stable-word-practice space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Card direction"
          className="inline-flex rounded-xl border border-border/50 bg-card/30 p-1"
        >
          {(
            [
              ["native-to-target", `${languageCode(native)} to ${languageCode(target)}`],
              ["target-to-native", `${languageCode(target)} to ${languageCode(native)}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={direction === id}
              onClick={() => {
                setDirection(id);
                setFlipped(false);
              }}
              className={cn(
                "min-h-11 cursor-pointer rounded-lg px-3 text-xs font-bold transition-all duration-200",
                direction === id
                  ? "bg-gold text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-sm font-semibold text-muted-foreground">
          {total - queue.length} / {total}
        </span>
      </div>
      <ProgressBar value={total - queue.length} total={total} />

      {finished || !word ? (
        <div className="space-y-3">
          <DoneNotice>Deck finished: all {total} cards marked Got it.</DoneNotice>
          <button type="button" className={cn(ghostBtn, "w-full")} onClick={restart}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Go again
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            data-testid="flashcard"
            onClick={() => setFlipped((v) => !v)}
            aria-label={flipped ? "Show the front of the card" : "Flip the card"}
            className={cn(
              "flex h-[200px] overflow-y-auto overscroll-contain w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border p-5 text-center transition-all duration-300",
              flipped ? "border-gold/50 bg-gold/10" : "border-border/50 bg-card/30",
            )}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {shownIsTarget ? target : native}
            </span>
            <span
              lang={shownLang}
              className={cn(
                "break-words text-2xl font-bold",
                shownIsTarget ? "text-gold" : "text-foreground",
              )}
            >
              {shown?.text}
            </span>
            {flipped && word.note ? (
              <span className="break-words text-xs text-muted-foreground">{word.note}</span>
            ) : null}
          </button>
          <div data-testid="lesson-cards-grading" className="flex items-center gap-2">
            <SpeakButton text={word.es} speak={speak} />
            <button
              type="button"
              onClick={() => answer("again")}
              className={cn(ghostBtn, "flex-1")}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Again
            </button>
            <button
              type="button"
              onClick={() => answer("got")}
              className={cn(primaryBtn, "flex-1")}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Got it
            </button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Tap the card to flip. Already know it? Grade either side.
          </p>
        </>
      )}
    </div>
  );
}

/** The lesson's primary Recall flow: one deck with short practice breaks. */
function RecallSequence({
  words,
  verbs,
  pattern,
  onComplete,
}: {
  words: LessonWord[];
  verbs: LessonVerb[];
  pattern?: SpanishPattern;
  onComplete: () => void;
}) {
  const { target, native, pack } = useKitLanguages();
  const sequence = useMemo(
    () => buildLessonRecall(words, verbs, target, pattern),
    [words, verbs, target, pattern],
  );
  const [queue, setQueue] = useState(() => sequence);
  const speak = useTargetSpeaker(queue[0]?.id ?? null);
  const [revealed, setRevealed] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
    },
    [],
  );
  const pauseGrading = () => {
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    setTransitioning(true);
    transitionTimer.current = setTimeout(() => setTransitioning(false), 300);
  };
  const [direction, setDirection] = useState<LessonCardDirection>("native-to-target");
  const reported = useRef(false);
  const current = queue[0];
  const totalCards = sequence.filter((item) => item.kind === "card").length;
  const remainingCards = queue.filter((item) => item.kind === "card").length;
  useEffect(() => {
    if (sequence.length && !queue.length && !reported.current) {
      reported.current = true;
      onComplete();
    }
  }, [sequence.length, queue.length, onComplete]);
  const advance = (again = false) => {
    if (!current) return;
    if (current.kind === "card" && !again) void playFlashcardSuccess();
    setQueue((pending) => advanceLessonRecall(pending, current.id, again));
    setRevealed(false);
    pauseGrading();
  };
  const faces = current?.kind === "card" ? lessonCardFaces(current.word, direction) : null;
  const face = revealed ? faces?.back : faces?.front;
  const formLines = current?.kind === "card" && pack ? recallFormLines(current, pack) : [];
  if (!sequence.length) return <p role="status">No lesson cards are available yet.</p>;
  return (
    <section
      data-testid="lesson-recall-deck"
      data-current-id={current?.id}
      className="space-y-4"
      aria-label="Lesson recall deck"
    >
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span data-testid="recall-progress">
          {totalCards - remainingCards} / {totalCards} cards
        </span>
        <span>{sequence.length - totalCards} practice breaks</span>
      </div>
      <ProgressBar value={sequence.length - queue.length} total={sequence.length} />
      {!current ? (
        <>
          <DoneNotice>
            Round complete. All {totalCards} cards recalled.{" "}
            {sequence.length - totalCards - skipped} practice breaks completed
            {skipped ? `; ${skipped} skipped` : ""}.
          </DoneNotice>
          <button
            type="button"
            className={ghostBtn}
            onClick={() => {
              setQueue(sequence);
              setRevealed(false);
              setSkipped(0);
              reported.current = false;
            }}
          >
            Start another round
          </button>
        </>
      ) : current.kind === "card" ? (
        <div key="recall-card" data-testid="recall-step" data-kind="card" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gold">{current.label}</p>
            <button
              type="button"
              className="min-h-11 text-sm text-muted-foreground"
              aria-label="Reverse card direction"
              aria-disabled={transitioning}
              onClick={() => {
                if (transitioning) return;
                setDirection((value) =>
                  value === "native-to-target" ? "target-to-native" : "native-to-target",
                );
                setRevealed(false);
                pauseGrading();
              }}
            >
              {direction === "native-to-target" ? `${native} → ${target}` : `${target} → ${native}`}
            </button>
          </div>
          {/* One card: the face flips on tap as before. On the back, a verb's authored
              conjugations keep their table (person on the left, form on the right), and each
              row can be tapped to hear that form. */}
          <div className="flex min-h-64 max-h-[55dvh] w-full flex-col overflow-y-auto rounded-3xl border border-border bg-card text-center text-foreground">
            <button
              type="button"
              data-testid="flashcard"
              aria-disabled={transitioning}
              aria-label={revealed ? "Show the front of the card" : "Flip the card"}
              onClick={() => {
                if (transitioning) return;
                setRevealed((value) => !value);
                pauseGrading();
              }}
              className="flex w-full flex-1 cursor-pointer flex-col items-center gap-5 rounded-3xl px-5 py-8 text-center"
            >
              <span className="text-sm text-muted-foreground">
                {face?.role === "target" ? target : native}
              </span>
              <span
                data-testid="recall-card-text"
                lang={languageTag(face?.role === "target" ? target : native)}
                className="my-auto break-words font-serif text-3xl leading-snug"
              >
                {face?.text}
              </span>
              {revealed && current.word.note && (
                <span className="text-sm text-muted-foreground">{current.word.note}</span>
              )}
            </button>
            {revealed && formLines.length > 0 && (
              <ul
                data-testid="recall-verb-forms"
                aria-label={`Forms of ${current.word.es}`}
                className="grid w-full border-t border-border px-3 pb-3 pt-3 text-left text-base"
              >
                {formLines.map((line) => (
                  <li key={line.id}>
                    {/* Read out as the whole line ("yo conecto"); the authored form is spoken. */}
                    <button
                      type="button"
                      data-testid="recall-verb-form"
                      onClick={() => speak(line.form)}
                      aria-label={`${line.text}, play ${target} audio`}
                      className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl px-2 py-1 text-left transition-colors duration-200 hover:bg-gold/10 active:bg-gold/15"
                    >
                      <span data-testid="recall-verb-person" className="text-muted-foreground">
                        {line.subject}
                      </span>
                      <span
                        data-testid="recall-verb-answer"
                        lang={languageTag(target)}
                        className="text-foreground"
                      >
                        {line.form}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div data-testid="lesson-cards-grading" className="flex items-center gap-2">
            <SpeakButton text={current.word.es} speak={speak} />
            <button
              type="button"
              aria-disabled={transitioning}
              className={cn(ghostBtn, "flex-1")}
              onClick={() => {
                if (!transitioning) advance(true);
              }}
            >
              Again
            </button>
            <button
              type="button"
              className={cn(primaryBtn, "flex-1")}
              aria-disabled={transitioning}
              onClick={() => {
                if (transitioning) return;
                if (revealed) advance();
                else {
                  setRevealed(true);
                  pauseGrading();
                }
              }}
            >
              {revealed ? "Got it" : `Reveal ${direction === "native-to-target" ? target : native}`}
            </button>
          </div>
        </div>
      ) : current.kind === "match" ? (
        <div key={current.id} data-testid="recall-step" data-kind="match" className="space-y-3">
          <h4 className="font-serif text-2xl">Match the cards</h4>
          <MatchMode words={current.words} maxPairs={4} onComplete={() => advance()} />
        </div>
      ) : (
        <div key={current.id} data-testid="recall-step" data-kind="verb-game" className="space-y-3">
          <h4 className="font-serif text-2xl">
            {current.game === "choice"
              ? "Choose the verb form"
              : current.game === "matching"
                ? "Match the verb forms"
                : "Type the verb form"}
          </h4>
          <GameRound
            game={current.game}
            language={target}
            source={current.source}
            replay={() => {}}
            onComplete={() => advance()}
            onSkip={() => {
              setSkipped((count) => count + 1);
              advance();
            }}
          />
        </div>
      )}
      {current?.kind === "match" && (
        <button
          type="button"
          className="min-h-11 text-sm text-muted-foreground underline"
          onClick={() => {
            setSkipped((count) => count + 1);
            advance();
          }}
        >
          Skip this activity
        </button>
      )}
    </section>
  );
}

// ─── 3. Memory match ──────────────────────────────────────────────────────────

const MATCH_TILE_STYLE: Record<MatchTileState, string> = {
  matched: "pointer-events-none border-border/20 bg-transparent opacity-25",
  wrong: "border-red-500/60 bg-red-500/10",
  selected: "border-gold bg-gold/20",
  idle: "border-border/50 bg-card/30 hover:border-gold/40",
};

function MatchMode({
  words,
  onComplete,
  maxPairs,
}: {
  words: LessonWord[];
  onComplete: () => void;
  maxPairs?: number;
}) {
  const { target, native } = useKitLanguages();
  const terms = useMemo(() => words.filter((w) => w.kind === "term"), [words]);
  const [rounds, setRounds] = useState(() => splitRounds(shuffle(terms), maxPairs));
  const [roundIndex, setRoundIndex] = useState(0);
  const speak = useTargetSpeaker(roundIndex);
  const [tiles, setTiles] = useState<MatchTile[]>(() =>
    rounds[0] ? buildMatchTiles(rounds[0]) : [],
  );
  const [board, setBoard] = useState<MatchBoard>(EMPTY_MATCH_BOARD);
  const [finished, setFinished] = useState(false);
  const { matched, mistakes } = board;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const round = rounds[roundIndex] ?? [];
  const roundDone = round.length > 0 && matched.length === round.length;
  const lastRound = roundIndex >= rounds.length - 1;

  if (terms.length < 2) {
    return (
      <div className={cn(panel, "text-sm text-muted-foreground")}>
        This lesson has too few single-word terms for a matching game. Try the cards or type mode.
      </div>
    );
  }

  const tap = (tile: MatchTile) => {
    const result = tapMatchTile(board, tiles, tile);
    if (result.outcome === "ignored") return;
    if (result.speak) speak(result.speak);
    setBoard(result.board);
    if (result.outcome === "matched") {
      if (result.board.matched.length === round.length && lastRound) {
        setFinished(true);
        onComplete();
      }
      return;
    }
    if (result.outcome === "mismatch") {
      // Both tiles show red, then clear together so the learner can try them again.
      timer.current = setTimeout(() => setBoard(clearMatchMismatch), MATCH_MISMATCH_MS);
    }
  };

  const nextRound = () => {
    const next = roundIndex + 1;
    setRoundIndex(next);
    setTiles(buildMatchTiles(rounds[next]));
    setBoard((previous) => ({ ...EMPTY_MATCH_BOARD, mistakes: previous.mistakes }));
  };

  const restart = () => {
    const nextRounds = splitRounds(shuffle(terms), maxPairs);
    setRounds(nextRounds);
    setRoundIndex(0);
    setTiles(buildMatchTiles(nextRounds[0]));
    setBoard(EMPTY_MATCH_BOARD);
    setFinished(false);
  };

  const totalPairs = terms.length;
  const donePairs =
    rounds.slice(0, roundIndex).reduce((sum, r) => sum + r.length, 0) + matched.length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span>
          Round {Math.min(roundIndex + 1, rounds.length)} of {rounds.length}
        </span>
        <span className="font-mono">
          {donePairs} / {totalPairs} pairs
        </span>
      </div>
      <ProgressBar value={donePairs} total={totalPairs} />

      <div className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => {
          const tileState = matchTileState(board, tile);
          const isMatched = tileState === "matched";
          const isWrong = tileState === "wrong";
          // The first tile stays the selection (pressed) while both show red.
          const isSelected = board.selected === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              data-testid="match-tile"
              data-matched={isMatched ? "true" : "false"}
              data-wrong={isWrong ? "true" : "false"}
              disabled={isMatched}
              aria-pressed={isSelected}
              onClick={() => tap(tile)}
              lang={languageTag(tile.side === "es" ? target : native)}
              className={cn(
                "min-h-[56px] cursor-pointer break-words rounded-xl border px-2 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97]",
                tile.side === "es" ? "text-gold" : "text-foreground",
                // Red wins over the selection highlight, so BOTH tiles of a wrong pair show it.
                MATCH_TILE_STYLE[tileState],
              )}
            >
              {tile.text}
            </button>
          );
        })}
      </div>
      {/* Colour is not the only signal: the miss is also announced. */}
      <span className="sr-only" aria-live="polite">
        {board.wrong.length > 0 ? "Not a match. Try again." : ""}
      </span>

      {roundDone && !lastRound && (
        <button type="button" className={cn(primaryBtn, "w-full")} onClick={nextRound}>
          Next round
        </button>
      )}
      {finished && (
        <div className="space-y-3">
          <DoneNotice>
            All {totalPairs} terms matched
            {mistakes === 0
              ? " with no misses."
              : ` with ${mistakes} miss${mistakes === 1 ? "" : "es"}.`}
          </DoneNotice>
          <button type="button" className={cn(ghostBtn, "w-full")} onClick={restart}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Play again
          </button>
        </div>
      )}
    </div>
  );
}

// ─── 4. Listening check ───────────────────────────────────────────────────────

function ListenMode({
  words,
  onComplete,
  contextual = false,
}: {
  words: LessonWord[];
  onComplete: () => void;
  contextual?: boolean;
}) {
  const { target, native } = useKitLanguages();
  const [order, setOrder] = useState<LessonWord[]>(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  // The card is the run, not the word: Next speaks the upcoming word before it is shown, and
  // that newer word already takes the place of an older notice.
  const speak = useTargetSpeaker(finished ? "score" : "run");

  const current = order[index];
  const options = useMemo(
    () => (current ? buildListenOptions(words, current) : []),
    [words, current],
  );

  if (words.length === 0 || !current) return null;

  const pick = (option: string) => {
    if (picked !== null) return;
    setPicked(option);
    if (option === current.en) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= order.length) {
      setFinished(true);
      onComplete();
      return;
    }
    const upcoming = order[index + 1];
    setIndex(index + 1);
    setPicked(null);
    speak(upcoming.es);
  };

  const restart = () => {
    setOrder(shuffle(words));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="stable-word-practice space-y-3">
        <DoneNotice>
          Listening check finished: {score} / {order.length} correct.
        </DoneNotice>
        <button type="button" className={cn(ghostBtn, "w-full")} onClick={restart}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Go again
        </button>
      </div>
    );
  }

  return (
    <div className="stable-word-practice space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span>
          {contextual ? "Message" : "Word"} {index + 1} of {order.length}
        </span>
        <span className="font-mono">Score {score}</span>
      </div>
      <ProgressBar value={index + (picked !== null ? 1 : 0)} total={order.length} />

      <div
        data-testid="lesson-listening-prompt"
        className={cn(
          panel,
          "flex h-[176px] overflow-y-auto overscroll-contain flex-col items-center justify-center gap-2 py-3 text-center",
        )}
      >
        <button
          type="button"
          onClick={() => speak(current.es)}
          aria-label={`Play the ${target} ${contextual ? "message" : "word"}`}
          className="inline-flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border border-gold/40 bg-gold/15 text-gold transition-all duration-200 hover:bg-gold/25 active:scale-95"
        >
          <Volume2 className="h-7 w-7" aria-hidden="true" />
        </button>
        <p className="text-sm text-muted-foreground">Listen, then pick the {native} meaning.</p>
        <p
          aria-hidden={picked === null}
          lang={languageTag(target)}
          className={cn("break-words text-lg font-bold text-gold", picked === null && "invisible")}
        >
          {current.es}
        </p>
      </div>

      <div
        data-testid="lesson-listening-options"
        className="grid h-60 content-start gap-2 overflow-y-auto overscroll-contain"
      >
        {options.map((option) => {
          const isAnswer = option === current.en;
          const isPicked = picked === option;
          return (
            <button
              key={option}
              type="button"
              disabled={picked !== null}
              onClick={() => pick(option)}
              className={cn(
                "flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 break-words rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-all duration-200 disabled:cursor-default",
                picked === null &&
                  "border-border/50 bg-card/30 hover:border-gold/40 active:scale-[0.99]",
                picked !== null &&
                  isAnswer &&
                  "border-emerald-500/60 bg-emerald-500/10 text-foreground",
                picked !== null && isPicked && !isAnswer && "border-red-500/60 bg-red-500/10",
                picked !== null && !isAnswer && !isPicked && "border-border/30 opacity-60",
              )}
            >
              <span>{option}</span>
              {picked !== null && isAnswer && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
              )}
              {picked !== null && isPicked && !isAnswer && (
                <XCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        data-testid="lesson-listening-next"
        disabled={picked === null}
        className={cn(primaryBtn, "w-full")}
        onClick={next}
      >
        {index + 1 >= order.length ? "See score" : "Next word"}
      </button>
    </div>
  );
}

// ─── 5. Type it ───────────────────────────────────────────────────────────────

function TypeMode({ words, onComplete }: { words: LessonWord[]; onComplete: () => void }) {
  const { target, exactSpelling, pack } = useKitLanguages();
  const specialChars = pack ? practiceKeys(pack) : [];
  const [order, setOrder] = useState<LessonWord[]>(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const speak = useTargetSpeaker(finished ? null : index);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = order[index];
  if (words.length === 0 || !current) return null;
  // The pack's taught near miss (wrong mark, protected pair, missing article), once graded.
  const typedHint =
    result === "wrong" && pack !== null && !exactSpelling
      ? typedAnswerHint(value, current.es, pack)
      : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (result !== null || !value.trim()) return;
    const correct = exactSpelling
      ? soundSpellingMatches(value, current.es)
      : pack !== null && isCorrectTypedAnswer(value, current.es, pack);
    setResult(correct ? "right" : "wrong");
    if (correct) setScore((s) => s + 1);
    speak(current.es);
  };

  const next = () => {
    if (index + 1 >= order.length) {
      setFinished(true);
      onComplete();
      return;
    }
    setIndex(index + 1);
    setValue("");
    setResult(null);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };

  const restart = () => {
    setOrder(shuffle(words));
    setIndex(0);
    setValue("");
    setResult(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="stable-word-practice space-y-3">
        <DoneNotice>
          Typing practice finished: {score} / {order.length} correct.
        </DoneNotice>
        <button type="button" className={cn(ghostBtn, "w-full")} onClick={restart}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Go again
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stable-word-practice space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span>
          {index + 1} of {order.length} · {current.kind}
        </span>
        <span className="font-mono">Score {score}</span>
      </div>
      <ProgressBar value={index + (result !== null ? 1 : 0)} total={order.length} />

      <div
        data-testid="typing-prompt"
        className={cn(panel, "h-28 overflow-y-auto overscroll-contain text-center")}
      >
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Type this in {target}
        </p>
        <p className="break-words text-xl font-bold text-foreground">{current.en}</p>
      </div>

      <input
        ref={inputRef}
        data-testid="type-input"
        type="text"
        lang={languageTag(target)}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        readOnly={result !== null}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        aria-label={`Your ${target} answer`}
        placeholder={typeInPlaceholder(pack, target)}
        className={cn(
          "min-h-12 w-full rounded-xl border bg-background px-3 text-base text-foreground outline-none transition-colors duration-200 focus:border-gold",
          result === "right" && "border-emerald-500/60",
          result === "wrong" && "border-red-500/60",
          result === null && "border-border/50",
        )}
      />

      {specialChars.length > 0 && (
        <details className="rounded-xl border border-border/50 px-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm">Accented letters</summary>
          <div className="flex flex-wrap gap-2 pb-2" aria-label={`${target} letters`}>
            {specialChars.map((char) => (
              <button
                key={char}
                type="button"
                disabled={result !== null}
                onClick={() => {
                  setValue((v) => v + char);
                  inputRef.current?.focus({ preventScroll: true });
                }}
                className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-border/50 bg-card/30 px-2 text-base font-semibold transition-all duration-200 hover:border-gold/40 active:scale-95"
              >
                {char}
              </button>
            ))}
          </div>
        </details>
      )}

      <button
        data-testid="typing-primary"
        type={result === null ? "submit" : "button"}
        disabled={result === null && !value.trim()}
        className={cn(primaryBtn, "w-full")}
        onClick={result !== null ? next : undefined}
      >
        {result === null ? "Check" : index + 1 >= order.length ? "See score" : "Next word"}
      </button>
      <div
        data-testid="typing-feedback"
        className="h-40 overflow-y-auto overscroll-contain"
        aria-live="polite"
      >
        {result !== null && (
          <>
            <AnswerFeedback
              given={value}
              expected={current.es}
              language={target}
              scoredCorrect={result === "right"}
              action={<SpeakButton text={current.es} speak={speak} className="h-9 w-9" />}
            />
            {typedHint ? (
              <p
                data-testid="typing-hint"
                className="break-words text-xs font-semibold text-foreground"
              >
                {typedHint.text}
              </p>
            ) : null}
            {current.note ? (
              <p className="break-words text-xs text-muted-foreground">{current.note}</p>
            ) : null}
          </>
        )}
      </div>
    </form>
  );
}

// ─── 6. Write it (handwriting) ────────────────────────────────────────────────

type WriteStage = "copy" | "answer";

type WriteStep =
  | { phase: "write" }
  | { phase: "reading"; ink: string }
  | { phase: "result"; ink: string; outcome: WriteOutcome };

function useOnline(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine !== false,
  );
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

function InkPreview({ png }: { png: string }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Your writing
      </p>
      <div className="rounded-xl border border-gold/30 bg-[#FAF8F3] p-2">
        <img
          data-testid="write-ink"
          src={`data:image/png;base64,${png}`}
          alt="Your writing"
          className="mx-auto max-h-28 w-auto max-w-full object-contain"
        />
      </div>
    </div>
  );
}

function WritingWorkspace({
  children,
  response,
  onClose,
}: {
  children: ReactNode;
  response?: ReactNode;
  onClose: () => void;
}) {
  const [activity, setActivity] = useState("words");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        data-testid="writing-workspace"
        className="inset-0 left-0 top-0 flex h-[100dvh] max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col gap-2 overflow-hidden rounded-none border-0 p-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] sm:rounded-none data-[state=open]:animate-none data-[state=closed]:animate-none duration-0 [&>button:last-child]:hidden"
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <header className="mx-auto grid w-full max-w-xl shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <DialogTitle className={response ? "sr-only" : "text-base"}>Writing practice</DialogTitle>
          {response && (
            <select
              aria-label="Writing activity"
              value={activity}
              onChange={(event) => setActivity(event.target.value)}
              className="min-h-11 w-full min-w-0 max-w-full rounded-lg border border-border bg-background px-2 text-base font-semibold sm:text-sm"
            >
              <option value="words">Words</option>
              <option value="response">Response</option>
            </select>
          )}
          <button type="button" onClick={onClose} className={ghostBtn}>
            Back to lesson
          </button>
        </header>
        <DialogDescription className="sr-only">
          Write on the pad with your finger. The lesson stays still. Use Back to lesson to leave
          writing practice.
        </DialogDescription>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          data-testid="writing-workspace-body"
        >
          <div className="mx-auto w-full max-w-xl">
            <div data-testid="writing-words" hidden={activity !== "words"}>
              {children}
            </div>
            {response && <div hidden={activity !== "response"}>{response}</div>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WriteMode({ words, onComplete }: { words: LessonWord[]; onComplete: () => void }) {
  const { target, native, pack } = useKitLanguages();
  const readInk = useHandwritingReader(target);
  const online = useOnline();
  const grouped = useMemo(() => groupByKind(words), [words]);
  // Copy goes through the single-word terms; a lesson with no terms copies what it has.
  const copyWords = useMemo(
    () => (grouped.terms.length > 0 ? grouped.terms : words),
    [grouped, words],
  );
  const [answerWords, setAnswerWords] = useState<LessonWord[]>(() => [
    ...shuffle(grouped.terms),
    ...shuffle(grouped.phrases),
  ]);

  const [stage, setStage] = useState<WriteStage>("copy");
  const [copyIndex, setCopyIndex] = useState(0);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [copyScore, setCopyScore] = useState(0);
  const [answerScore, setAnswerScore] = useState(0);
  const [copyFinished, setCopyFinished] = useState(false);
  const [answerFinished, setAnswerFinished] = useState(false);
  const [step, setStep] = useState<WriteStep>({ phase: "write" });
  const [attempt, setAttempt] = useState(0);
  const [inked, setInked] = useState(false);
  const padRef = useRef<HandwritingPadHandle>(null);
  const token = useRef(0);

  const list = stage === "copy" ? copyWords : answerWords;
  const index = stage === "copy" ? copyIndex : answerIndex;
  const word = list[index];
  const finished = stage === "copy" ? copyFinished : answerFinished;
  const speak = useTargetSpeaker(finished ? null : `${stage}:${index}`);

  /** A fresh pad: clears the writing. Used by Start over and when moving to another word. */
  const resetStep = () => {
    token.current += 1;
    setStep({ phase: "write" });
    setInked(false);
    setAttempt((n) => n + 1);
  };

  /** Back to the pad with the writing kept, so the learner can add to it or fix it. */
  const keepWriting = () => {
    token.current += 1;
    setStep({ phase: "write" });
  };

  const switchStage = (next: WriteStage) => {
    if (next === stage) return;
    resetStep();
    setStage(next);
  };

  if (words.length === 0 || (!word && !finished)) return null;

  const check = async () => {
    const ink = padRef.current?.toPngBase64();
    if (!ink || !word) return;
    const mine = ++token.current;
    setStep({ phase: "reading", ink });
    // The copied word is passed as a hint so a hard-to-read letter is resolved in its favour;
    // a word written from memory is read with no hint, so a wrong answer is not read as right.
    const outcome = await readInk(ink, stage === "copy" ? word.es : undefined);
    if (mine !== token.current) return;
    setStep({ phase: "result", ink, outcome });
    if (stage === "answer") speak(word.es);
  };

  const compareMyself = () => {
    const ink = padRef.current?.toPngBase64();
    if (!ink || !word) return;
    token.current += 1;
    setStep({ phase: "result", ink, outcome: { kind: "manual", message: null } });
    if (stage === "answer") speak(word.es);
  };

  const advance = (counted: boolean) => {
    if (stage === "copy") {
      if (counted) setCopyScore((s) => s + 1);
      if (copyIndex + 1 >= copyWords.length) setCopyFinished(true);
      else setCopyIndex(copyIndex + 1);
    } else {
      if (counted) setAnswerScore((s) => s + 1);
      if (answerIndex + 1 >= answerWords.length) {
        setAnswerFinished(true);
        onComplete();
      } else {
        setAnswerIndex(answerIndex + 1);
      }
    }
    resetStep();
  };

  const restart = () => {
    setAnswerWords([...shuffle(grouped.terms), ...shuffle(grouped.phrases)]);
    setCopyIndex(0);
    setAnswerIndex(0);
    setCopyScore(0);
    setAnswerScore(0);
    setCopyFinished(false);
    setAnswerFinished(false);
    setStage("copy");
    resetStep();
  };

  const toggle = (
    <div
      role="group"
      aria-label="Writing stage"
      className="grid w-full min-w-0 grid-cols-2 gap-1 rounded-xl border border-border/50 bg-card/30 p-1"
    >
      {(
        [
          ["copy", "Copy it"],
          ["answer", "Write the answer"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          data-testid={`write-stage-${id}`}
          aria-pressed={stage === id}
          onClick={() => switchStage(id)}
          className={cn(
            "min-h-11 min-w-0 cursor-pointer break-words rounded-lg px-2 py-2 text-xs font-bold transition-all duration-200",
            stage === id
              ? "bg-gold text-background"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (finished) {
    return (
      <div className="space-y-3">
        {toggle}
        {stage === "copy" ? (
          <>
            <DoneNotice>
              Copying finished: {copyScore} / {copyWords.length} words matched. Now write the
              answers from memory.
            </DoneNotice>
            <button
              type="button"
              className={cn(primaryBtn, "w-full")}
              onClick={() => switchStage("answer")}
            >
              Write the answers
            </button>
            <button
              type="button"
              className={cn(ghostBtn, "w-full")}
              onClick={() => {
                setCopyIndex(0);
                setCopyScore(0);
                setCopyFinished(false);
                resetStep();
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Copy again
            </button>
          </>
        ) : (
          <>
            <DoneNotice>
              Writing practice finished: {answerScore} / {answerWords.length} answers right.
            </DoneNotice>
            <button type="button" className={cn(ghostBtn, "w-full")} onClick={restart}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Go again
            </button>
          </>
        )}
      </div>
    );
  }

  const resultDone = step.phase === "result";
  const isLast = index + 1 >= list.length;
  const nextLabel = isLast ? (stage === "copy" ? "Finish copying" : "See score") : "Next word";
  const result = step.phase === "result" ? step : null;

  return (
    <div className="space-y-2" data-testid="write-work">
      {toggle}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground">
        <span>
          {index + 1} of {list.length} · {stage === "copy" ? "copy" : word.kind}
        </span>
        <span>{stage === "copy" ? `Matched ${copyScore}` : `Score ${answerScore}`}</span>
      </div>
      <ProgressBar value={index + (resultDone ? 1 : 0)} total={list.length} />

      {stage === "copy" ? (
        <div className={cn(panel, "h-28 overflow-y-auto p-3 text-center")}>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Copy this {target} word
          </p>
          <div className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-3">
            <p
              lang={languageTag(target)}
              data-testid="write-copy-word"
              className="min-w-0 break-words text-xl font-bold text-gold sm:text-3xl"
            >
              {word.es}
            </p>
            <SpeakButton text={word.es} speak={speak} />
          </div>
          <p className="mt-1 break-words text-sm text-muted-foreground">{word.en}</p>
        </div>
      ) : (
        <div className={cn(panel, "h-28 overflow-y-auto p-3 text-center")}>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Write this in {target}
          </p>
          <p
            data-testid="write-answer-prompt"
            className="break-words text-xl font-bold text-foreground"
          >
            {word.en}
          </p>
        </div>
      )}

      {/* The pad stays mounted for the whole word, hidden while reading or showing a result, so
          the writing survives a failed check, Check again and Try again. Only Start over (or a
          new word) gives a fresh pad. */}
      <HandwritingPad
        key={`${stage}-${index}-${attempt}`}
        ref={padRef}
        guideText={stage === "copy" ? word.es : undefined}
        onChange={setInked}
        label={stage === "copy" ? `Copy the word ${word.es}` : `Write the ${target} answer`}
        className={step.phase === "write" ? "lesson-writing-pad" : "hidden"}
      />
      {step.phase === "write" && (
        <>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="write-check"
              disabled={!inked}
              onClick={() => void check()}
              className={cn(primaryBtn, "min-w-0 flex-1 whitespace-normal break-words")}
            >
              Check
            </button>
            <button
              type="button"
              data-testid="write-compare"
              disabled={!inked}
              onClick={compareMyself}
              className={cn(ghostBtn, "min-w-0 flex-1 whitespace-normal break-words")}
            >
              {stage === "copy" ? "Done — compare" : "Show answer"}
            </button>
          </div>
          {!online && (
            <p className="text-center text-xs text-muted-foreground">
              You are offline. Use {stage === "copy" ? "Done — compare" : "Show answer"} to check
              your writing yourself.
            </p>
          )}
        </>
      )}

      {step.phase === "reading" && (
        <div className="space-y-3">
          <InkPreview png={step.ink} />
          <p
            role="status"
            className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Reading your handwriting…
          </p>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <InkPreview png={result.ink} />
          {result.outcome.kind === "read" ? (
            (() => {
              const text = result.outcome.text;
              const matched =
                stage === "copy"
                  ? pack !== null && compareAnswer(text, word.es, pack).verdict === "correct"
                  : pack !== null && checkHandwritten(text, word.es, word.kind, pack).accepted;
              return (
                <>
                  <AnswerFeedback
                    given={text}
                    expected={word.es}
                    language={target}
                    recognizedText={text}
                    scoredCorrect={matched}
                    compact
                    action={<SpeakButton text={word.es} speak={speak} className="h-9 w-9" />}
                  />
                  {word.note ? (
                    <p className="break-words text-xs text-muted-foreground">{word.note}</p>
                  ) : null}
                  {stage === "copy" && !matched ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          data-testid="write-try-again"
                          className={cn(primaryBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                          onClick={keepWriting}
                        >
                          Try again
                        </button>
                        <button
                          type="button"
                          data-testid="write-start-over"
                          className={cn(ghostBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                          onClick={resetStep}
                        >
                          Start over
                        </button>
                      </div>
                      <button
                        type="button"
                        className={cn(ghostBtn, "w-full")}
                        onClick={() => advance(true)}
                      >
                        My writing matches
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        className={cn(primaryBtn, "w-full")}
                        onClick={() => advance(matched)}
                      >
                        {nextLabel}
                      </button>
                      {stage === "answer" && !matched && (
                        <button
                          type="button"
                          className={cn(ghostBtn, "w-full")}
                          onClick={() => advance(true)}
                        >
                          I wrote it correctly
                        </button>
                      )}
                    </div>
                  )}
                </>
              );
            })()
          ) : (
            <>
              {result.outcome.message ? (
                <p className="text-xs text-muted-foreground">{result.outcome.message}</p>
              ) : null}
              <div data-testid="write-reveal" className={cn(panel, "text-center")}>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {stage === "copy" ? "The word" : `The ${target} answer`}
                </p>
                <div className="flex items-center justify-center gap-3">
                  <p
                    lang={languageTag(target)}
                    className="break-words text-2xl font-bold text-gold"
                  >
                    {word.es}
                  </p>
                  <SpeakButton text={word.es} speak={speak} />
                </div>
                {word.note ? (
                  <p className="mt-1 break-words text-xs text-muted-foreground">{word.note}</p>
                ) : null}
              </div>
              <p className="text-center text-sm text-muted-foreground">
                {stage === "copy"
                  ? "Does your writing match the word?"
                  : `Did you write it right? The prompt was in ${native}.`}
              </p>
              {/* Check again sends the same writing; Start over is the only way to clear it. */}
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="write-check-again"
                  className={cn(primaryBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                  onClick={() => void check()}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Check again
                </button>
                <button
                  type="button"
                  data-testid="write-start-over"
                  className={cn(ghostBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                  onClick={resetStep}
                >
                  Start over
                </button>
              </div>
              <div className="flex gap-2">
                {stage === "copy" ? (
                  <>
                    <button
                      type="button"
                      className={cn(ghostBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                      onClick={() => advance(true)}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Matches
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={cn(ghostBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                      onClick={() => advance(false)}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Missed it
                    </button>
                    <button
                      type="button"
                      className={cn(primaryBtn, "min-w-0 flex-1 whitespace-normal break-words")}
                      onClick={() => {
                        void playFlashcardSuccess();
                        advance(true);
                      }}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Got it
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Verbs (authored lesson content) ──────────────────────────────────────────

/** VerbPractice with the kit's target-language voice. */
function VerbsPane({
  verbs,
  mode,
  onComplete,
}: {
  verbs: LessonVerb[];
  mode: "study" | "conjugate";
  onComplete: () => void;
}) {
  const speak = useTargetSpeaker();
  const { target, native } = useKitLanguages();
  return (
    <VerbPractice
      verbs={verbs}
      mode={mode}
      language={target}
      nativeLanguage={native}
      speak={speak}
      onComplete={onComplete}
    />
  );
}

/** Type it: spell the lesson's words, or conjugate its verbs. */
function TypeKindSwitch({
  kind,
  onChange,
}: {
  kind: "words" | "verbs";
  onChange: (kind: "words" | "verbs") => void;
}) {
  return (
    <div
      role="group"
      aria-label="What to type"
      data-testid="type-kind-switch"
      className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-border/50 bg-card/30 p-1"
    >
      {(
        [
          { id: "words", label: "Words", Icon: Keyboard },
          { id: "verbs", label: "Verbs", Icon: Repeat },
        ] as const
      ).map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          data-testid={`type-kind-${id}`}
          aria-pressed={kind === id}
          onClick={() => onChange(id)}
          className={cn(
            "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all duration-200",
            kind === id
              ? "bg-gold text-background"
              : "text-muted-foreground hover:bg-gold/10 hover:text-foreground",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

// ─── Kit shell ────────────────────────────────────────────────────────────────

export function LessonPracticeKit({
  words,
  moduleId,
  lessonNumber,
  onActivity,
  initialMode = "study",
  mode: controlledMode,
  onModeChange,
  language,
  nativeLanguage,
  matchingBatchSize,
  listeningItems,
  verbs,
  verbPattern,
  writingResponse,
}: LessonPracticeKitProps) {
  const { state, dispatch } = useApp();
  const { user: ratingUser, isCurrentUser: ratingIsCurrentUser } = useAuth();
  const languages = useMemo(
    () => ({
      target: language,
      native: nativeLanguage,
      pack: packFor(language),
      // Exact spelling only in the sound lab, and only for the pair it was authored for.
      exactSpelling:
        /^(foundation-|master-)?sound-like-a-native$/.test(moduleId) &&
        getModule(moduleId)?.authoredPair?.target === language &&
        getModule(moduleId)?.authoredPair?.native === nativeLanguage,
    }),
    [language, nativeLanguage, moduleId],
  );
  const targetLang = language as Language;
  const textOnly = useTextOnly(languages.pack);
  const { addCard, hasCard } = useFlashcards();
  const [internalMode, setInternalMode] = useState<PracticeMode>(initialMode);
  // Verbs show only inside a lesson (controlled kit) that has them.
  const lessonVerbs = controlledMode !== undefined && verbs && verbs.length > 0 ? verbs : null;
  const requestedMode = controlledMode ?? internalMode;
  const mode: PracticeMode = requestedMode === "verbs" && !lessonVerbs ? "study" : requestedMode;
  const [typeKind, setTypeKind] = useState<"words" | "verbs">("words");
  const recallTabs = lessonVerbs ? [...RECALL_MODES, VERBS_TAB] : RECALL_MODES;
  const setMode = (next: PracticeMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };
  const [completed, setCompleted] = useState<ReadonlySet<PracticeMode>>(new Set());
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const fired = useRef<Set<PracticeMode>>(new Set());

  const complete = useCallback(
    (activity: PracticeMode) => {
      if (fired.current.has(activity)) return;
      fired.current.add(activity);
      setCompleted(new Set(fired.current));
      onActivity?.(activity);
      if (activity === "study" && ratingUser && ratingIsCurrentUser(ratingUser.id))
        notifyRatingSessionCompleted("study", ratingUser.id);
    },
    [onActivity, ratingUser, ratingIsCurrentUser],
  );

  const addAll = () => {
    const known = new Set<string>();
    for (const item of state.vocabByLanguage?.[targetLang] ?? []) known.add(vocabKey(item.word));
    if (state.selectedLanguage === targetLang) {
      for (const item of state.userVocab) known.add(vocabKey(item.word));
    }
    const fresh = wordsToAdd(words, (es) => known.has(vocabKey(es)) || hasCard(targetLang, es));
    for (const word of fresh) {
      addCard({
        language: targetLang,
        word: word.es,
        translation: word.en,
        example: "",
        exampleTranslation: "",
        moduleId,
      });
    }
    if (fresh.length > 0) {
      dispatch({
        type: "ADD_VOCAB_ITEMS",
        lang: targetLang,
        payload: fresh.map((word) => ({
          word: word.es,
          translation: word.en,
          category: "saved",
          correctCount: 0,
          moduleId,
        })),
      });
    }
    setAddedCount(fresh.length);
  };

  const addWords =
    words.length > 0 ? (
      <div className="border-t border-border/40 pt-3">
        <button
          type="button"
          onClick={addAll}
          disabled={addedCount !== null}
          className={cn(ghostBtn, "w-full")}
        >
          {addedCount === null ? (
            <>
              <Layers className="h-4 w-4" aria-hidden="true" />
              Add these words to my flashcards
            </>
          ) : addedCount > 0 ? (
            <>
              <Check className="h-4 w-4 text-gold" aria-hidden="true" />
              Added {addedCount}
            </>
          ) : (
            <>
              <Check className="h-4 w-4 text-gold" aria-hidden="true" />
              Added 0 (already in your flashcards)
            </>
          )}
        </button>
      </div>
    ) : null;

  const modeTabShown = controlledMode === undefined || recallTabs.some((m) => m.id === mode);

  return (
    <KitLanguageContext.Provider value={languages}>
      <section
        data-testid="practice-kit"
        data-module={moduleId}
        data-lesson={lessonNumber}
        aria-label={`Lesson ${lessonNumber} practice kit`}
        className="space-y-3 overflow-x-hidden"
      >
        {/* Inside a lesson the kit is controlled and the lesson's own section bar is the only
            navigation, so the kit shows no "ways to practice" count or six-way tab row. Recall
            keeps a small Study / Cards / Match switch, since it covers all three. */}
        {controlledMode === undefined ? (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {MODES.length} ways to practice
              </p>
              <span className="font-mono text-xs text-muted-foreground">
                {completed.size} / {MODES.length} done
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Practice mode"
              className="grid grid-cols-6 gap-1 rounded-xl border border-border/50 bg-card/30 p-1"
            >
              {MODES.map(({ id, label, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`practice-tab-${id}`}
                    aria-selected={active}
                    aria-controls={`practice-panel-${id}`}
                    data-testid={`practice-mode-${id}`}
                    onClick={() => setMode(id)}
                    className={cn(
                      "relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-bold transition-all duration-200",
                      active
                        ? "bg-gold text-background"
                        : "text-muted-foreground hover:bg-gold/10 hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                    {completed.has(id) && (
                      <Check
                        className={cn(
                          "absolute right-1 top-1 h-3 w-3",
                          active ? "text-background" : "text-gold",
                        )}
                        aria-label="completed"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        <div
          id={`practice-panel-${mode}`}
          role="tabpanel"
          aria-labelledby={modeTabShown ? `practice-tab-${mode}` : undefined}
          aria-label={
            modeTabShown ? undefined : (MODES.find((m) => m.id === mode)?.label ?? "Practice")
          }
        >
          {words.length === 0 ? (
            <div className={cn(panel, "text-sm text-muted-foreground")}>
              This lesson has no vocabulary list yet.
            </div>
          ) : (
            <>
              {controlledMode !== undefined && (
                <div hidden={mode !== "study"}>
                  <RecallSequence
                    words={words}
                    verbs={verbs ?? []}
                    pattern={verbPattern}
                    onComplete={() => complete("study")}
                  />
                </div>
              )}
              {mode === "study" && controlledMode === undefined && (
                <StudyMode words={words} onComplete={() => complete("study")} />
              )}
              {mode === "flashcards" && (
                <FlashcardsMode words={words} onComplete={() => complete("flashcards")} />
              )}
              {mode === "match" && (
                <MatchMode
                  words={words}
                  maxPairs={matchingBatchSize}
                  onComplete={() => complete("match")}
                />
              )}
              {mode === "listen" && textOnly && (
                <div className={panel}>
                  <p>Recordings for {language} are not available in this preview.</p>
                  <button type="button" className={ghostBtn} onClick={() => setMode("type")}>
                    Practice with Type it
                  </button>
                </div>
              )}
              {mode === "listen" && !textOnly && (
                <ListenMode
                  words={listeningItems ?? words}
                  contextual={listeningItems !== undefined && listeningItems !== words}
                  onComplete={() => complete("listen")}
                />
              )}
              {mode === "type" && lessonVerbs && (
                <TypeKindSwitch kind={typeKind} onChange={setTypeKind} />
              )}
              {mode === "type" && (!lessonVerbs || typeKind === "words") && (
                <TypeMode words={words} onComplete={() => complete("type")} />
              )}
              {mode === "type" && lessonVerbs && typeKind === "verbs" && (
                <VerbsPane
                  key="conjugate"
                  verbs={lessonVerbs}
                  mode="conjugate"
                  onComplete={() => complete("type")}
                />
              )}
              {mode === "verbs" && lessonVerbs && (
                <VerbsPane
                  key="study"
                  verbs={lessonVerbs}
                  mode="study"
                  onComplete={() => complete("verbs")}
                />
              )}
              {mode === "write" && (
                <WritingWorkspace response={writingResponse} onClose={() => setMode("study")}>
                  <WriteMode words={words} onComplete={() => complete("write")} />
                </WritingWorkspace>
              )}
            </>
          )}
        </div>

        {controlledMode !== undefined && recallTabs.some((item) => item.id === mode) && (
          <details data-testid="recall-tools" className="rounded-xl border border-border/50 px-3">
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">
              More recall tools
            </summary>
            <div
              role="tablist"
              aria-label="Recall practice"
              data-testid="practice-recall-switch"
              className={cn(
                "grid gap-1 rounded-xl border border-border/50 bg-card/30 p-1",
                recallTabs.length > 3 ? "grid-cols-4" : "grid-cols-3",
              )}
            >
              {recallTabs.map(({ id, label, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`practice-tab-${id}`}
                    aria-selected={active}
                    aria-controls={`practice-panel-${id}`}
                    data-testid={`practice-mode-${id}`}
                    onClick={() => setMode(id)}
                    className={cn(
                      "relative flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all duration-200",
                      active
                        ? "bg-gold text-background"
                        : "text-muted-foreground hover:bg-gold/10 hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                    {completed.has(id) && (
                      <Check className="h-3 w-3 text-gold" aria-label="completed" />
                    )}
                  </button>
                );
              })}
            </div>
            {addWords}
          </details>
        )}

        {controlledMode === undefined || !recallTabs.some((item) => item.id === mode)
          ? addWords
          : null}
      </section>
    </KitLanguageContext.Provider>
  );
}
