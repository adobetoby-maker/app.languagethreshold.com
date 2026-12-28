import { financeReaderId } from "@/data/finance.ts";
import { interestLesson } from "@/data/interests-spanish";
import { orCleaningLesson } from "@/data/or-cleaning";
import { placeLesson } from "@/data/place-directions";
import { soundLesson } from "@/data/sound-like-a-native";
import { spanishBasicsLesson } from "@/data/spanish-basics";
import { japaneseBasicsLesson } from "@/data/japanese-basics";
// Built by TAC — 2026-10-15
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Languages, Pause, Play, Turtle, Volume2 } from "lucide-react";
import { ClickableText } from "@/components/reader/ClickableText";
import { WordCard, type WordCardRequest } from "@/components/reader/WordCard";
import { useApp } from "@/state/app-state";
import { useLibrary } from "@/state/library-state";
import { useSpeech } from "@/state/speech-state";
import { useReadingNoticeScope } from "@/hooks/use-listening-speaker";
import { getAvailableModuleLessons } from "@/data/module-starters";
import { getCurriculum, type LessonWord } from "@/data/curriculum";
import {
  authoredLessonReading,
  exactLessonLibraryId,
  libraryTranslationLanguage,
} from "@/lib/lesson-reading";
import { useLessonContent } from "@/lib/lesson-content";
import { pickContentPassage } from "@/lib/lesson-content-core";
import { languageTag } from "@/lib/lesson-words-core";
import { isTextPreview } from "@/data/language-packs/pack-rules";
import { packFor } from "@/data/language-packs/registry";
import { cn } from "@/lib/utils";
import { currentTutorLesson } from "@/lib/lesson-tutor-context";
import {
  historicalCoursePair,
  sameLanguage,
  workplaceCoursePack,
} from "@/data/language-packs/registry";
import { nativeLanguageName } from "@/data/languages";
import { catalogCourseLesson, catalogLessonPack } from "@/data/language-packs/catalog-lessons";
import { flagOf } from "@/data/language-packs/app-data";
import { getModule } from "@/data/modules";
import type { LibraryEntry } from "@/state/library-state";
import type { Language } from "@/state/app-state";

/** How long to wait for the reading library before treating a missing passage as absent. */
const LIBRARY_WAIT_MS = 6000;

export function LessonReader({
  moduleId,
  lessonNumber,
  readingTemplate,
  words,
  onInteract,
  onOpenFullReader,
  initialTranslationVisible = false,
  nativeCards = false,
  onRoundFinished,
}: {
  moduleId: string;
  /** Exact lesson identity for the authored passage. */
  lessonNumber?: number;
  readingTemplate?: string;
  /** The lesson's word list, shown when no passage exists for this language. */
  words: LessonWord[];
  /** Called on the learner's first real use of the passage (tap a word, play audio). */
  onInteract: () => void;
  onOpenFullReader: (passageId: string) => void;
  initialTranslationVisible?: boolean;
  nativeCards?: boolean;
  onRoundFinished?: () => void;
}) {
  const { state, dispatch } = useApp();
  const { state: lib, dispatch: libDispatch } = useLibrary();
  const { speakSentence, speakSentences, stop, playing, activeSentenceIndex, rate, setRate, samoanReview } =
    useSpeech();
  const language = state.selectedLanguage;
  const [cardIndex, setCardIndex] = useState(0);
  const [cardAudio, setCardAudio] = useState<{ text: string; index: number; rate: number } | null>(
    null,
  );
  useEffect(() => {
    if (!cardAudio || rate !== cardAudio.rate) return;
    speakSentence(cardAudio.text, cardAudio.index);
    setCardAudio(null);
  }, [cardAudio, rate, speakSentence]);
  const [showEnglish, setShowEnglish] = useState(initialTranslationVisible);
  const [wordReq, setWordReq] = useState<WordCardRequest | null>(null);
  const [waited, setWaited] = useState(false);

  // Generated lesson content fills modules without a hand-written lesson reading.
  const authoredContent = useLessonContent(moduleId, language, state.nativeLanguage);

  const sharedLessonCount = readingTemplate
    ? (getCurriculum(moduleId, state.selectedLanguage, state.nativeLanguage)?.lessons.filter(
        (lesson) => lesson.readingTemplate === readingTemplate,
      ).length ?? 0)
    : 0;
  const passageId = exactLessonLibraryId(
    readingTemplate,
    languageTag(language),
    getAvailableModuleLessons(moduleId, language, lib.entries),
    sharedLessonCount,
  );
  const entry = passageId ? (lib.entries.find((e) => e.id === passageId) ?? null) : null;
  // The seeds arrive after first paint; the first non-custom, non-missionary entry means they have.
  const libraryLoaded = lib.entries.some(
    (e) => e.section !== "custom" && e.section !== "missionary",
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setWaited(true), LIBRARY_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Stop any passage audio when the learner leaves the lesson.
  useEffect(() => () => stop(), [stop]);
  // A passage that could not play in HD belongs to this lesson: another lesson withdraws its
  // notice, so a retry never reads the old passage.
  useReadingNoticeScope(`${moduleId}:${lessonNumber ?? ""}:${language}`);

  const lessonPassage = useMemo(
    () => authoredLessonReading(moduleId, lessonNumber, language, state.nativeLanguage),
    [moduleId, language, state.nativeLanguage, lessonNumber],
  );
  const contentPassage = useMemo(() => {
    if (lessonPassage || !lessonNumber) return null;
    const generated = pickContentPassage(
      authoredContent.content,
      lessonNumber,
      state.nativeLanguage,
    );
    if (!generated) return null;
    return {
      id: `lesson-content-${moduleId}-${lessonNumber}`,
      title: generated.title,
      sentences: generated.target.map((target, i) => ({ target, en: generated.native[i] ?? "" })),
    };
  }, [lessonPassage, lessonNumber, authoredContent.content, state.nativeLanguage, moduleId]);
  const shown = lessonPassage ?? contentPassage ?? entry;
  // Hold the generic library reading back until we know whether this lesson has its own.
  const contentPending = !lessonPassage && !contentPassage && authoredContent.status === "loading";
  const sentences = useMemo(() => shown?.sentences ?? [], [shown]);
  // Chinese has no spaces to tap on; the full Reader adds pinyin and word lookup there.
  const lang = languageTag(language);
  const tappable = packFor(language)?.script.wordSeparator !== "none";
  // Reader library ids are seed-<code>-<module>-lesson-<n> for every authored track.
  const seedId = (n: number) => `seed-${lang}-${moduleId}-lesson-${n}`;
  // Only offer the exact passage shown; authored inline content has no library counterpart.
  // The military course is written in the workplace course with its default native.
  const workplace = workplaceCoursePack();
  const militaryReaderId =
    sameLanguage(language, workplace.code) &&
    state.nativeLanguage === nativeLanguageName(workplace.native.default) &&
    ["military", "foundation-military", "master-military"].includes(moduleId) &&
    lessonNumber
      ? seedId(lessonNumber)
      : null;
  // The basics, place, sound and interest courses are written in the historical course pair.
  const basicsReaderId =
    language === historicalCoursePair().target &&
    state.nativeLanguage === historicalCoursePair().native &&
    lessonNumber &&
    (interestLesson(moduleId, lessonNumber, language, state.nativeLanguage) ||
      placeLesson(moduleId, lessonNumber, language, state.nativeLanguage) ||
      spanishBasicsLesson(moduleId, lessonNumber, language, state.nativeLanguage) ||
      soundLesson(moduleId, lessonNumber, language, state.nativeLanguage)) &&
    lessonNumber
      ? seedId(lessonNumber)
      : null;
  const japaneseReaderId =
    language === "Japanese" &&
    state.nativeLanguage === "English" &&
    lessonNumber &&
    japaneseBasicsLesson(moduleId, lessonNumber, language, state.nativeLanguage)
      ? seedId(lessonNumber)
      : null;
  const cleaningReaderId =
    lessonNumber && orCleaningLesson(moduleId, lessonNumber, language, state.nativeLanguage)
      ? seedId(lessonNumber)
      : null;
  // A French or Italian course lesson (French 101 … Cognates) opens its own reading in the full
  // Reader, as Spanish course lessons open theirs (seed-<code>-<module>-lesson-<n>).
  const catalogPack = catalogLessonPack(language);
  const catalogReader: LibraryEntry | null =
    catalogPack &&
    contentPassage &&
    lessonNumber &&
    catalogCourseLesson(moduleId, lessonNumber, language)
      ? {
          id: seedId(lessonNumber),
          title: `${getModule(moduleId)?.name.split(" · ")[0] ?? catalogPack.name} ${lessonNumber}: ${contentPassage.title}`,
          subtitle: `${catalogPack.name} with ${state.nativeLanguage} support`,
          language: language as Language,
          targetLabel: catalogPack.name,
          flag: flagOf(catalogPack),
          section: "culture",
          category: "Culture",
          available: true,
          sentences: contentPassage.sentences.map(({ target, en }) => ({ target, en })),
        }
      : null;
  const openFullReader = (id: string) => {
    if (catalogReader && id === catalogReader.id)
      libDispatch({ type: "APPEND_LANGUAGE_SEEDS", language, payload: [catalogReader] });
    onOpenFullReader(id);
  };
  const fullReaderId =
    financeReaderId(moduleId, lessonNumber, language, state.nativeLanguage) ??
    catalogReader?.id ??
    cleaningReaderId ??
    japaneseReaderId ??
    basicsReaderId ??
    militaryReaderId ??
    (lessonPassage ? null : (entry?.id ?? null));
  const translationLanguage = lessonPassage
    ? state.nativeLanguage
    : contentPassage
      ? state.nativeLanguage
      : libraryTranslationLanguage(passageId);
  const translationAvailable = state.nativeLanguage === translationLanguage;

  if (contentPending || (!shown && !libraryLoaded && !waited)) {
    return (
      <div data-testid="lesson-reader-loading" aria-busy="true" className="space-y-2 py-1">
        <div className="h-5 w-1/2 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-16 animate-pulse rounded-xl bg-white/[0.06]" />
        <p className="text-xs text-muted-foreground">Loading this lesson's reading…</p>
      </div>
    );
  }

  if (!shown) {
    return (
      <div data-testid="lesson-reader-fallback">
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.05] px-3 py-2 text-xs leading-relaxed text-foreground/80">
          There is no matching reading passage for this lesson in {language} yet. Here are the
          lesson's words to study instead.
        </p>
        {words.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {words.map((w) => (
              <li
                key={`${w.kind}:${w.es}`}
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border/50 bg-card/30 px-3 py-2"
              >
                <span lang={lang} className="text-sm font-semibold text-foreground">
                  {w.es}
                </span>
                <span className="text-right text-xs text-muted-foreground">{w.en}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  function onWordClick(word: string, sentence: string, index: number, x: number, y: number) {
    onInteract();
    setWordReq({
      word,
      sentence,
      language,
      textId: shown?.id,
      lesson: lessonNumber
        ? (currentTutorLesson(
            `?module=${encodeURIComponent(moduleId)}&lesson=${lessonNumber}`,
            state,
          ) ?? undefined)
        : undefined,
      textTitle: shown?.title,
      passage: sentences.map((s) => s.target).join(" "),
      sentenceIndex: index,
      x,
      y,
    });
  }

  function playPassage() {
    onInteract();
    if (playing) {
      stop();
      return;
    }
    speakSentences(sentences.map((s, index) => ({ text: s.target, index })));
  }

  if (nativeCards && sentences.length) {
    const index = Math.min(cardIndex, sentences.length - 1);
    const line = sentences[index];
    const textOnly = isTextPreview(catalogPack) && !(catalogPack?.code === "sm" && samoanReview?.status === "ready");
    const play = (speed: number) => {
      onInteract();
      setRate(speed);
      setCardAudio({ text: line.target, index, rate: speed });
    };
    return (
      <div data-testid="lesson-reader" className="lt-native-reading">
        <div className="lt-native-reading-progress">
          <span>See it</span>
          <span>
            {index + 1} / {sentences.length}
          </span>
        </div>
        <p className="lt-native-reading-hint">
          {textOnly
            ? "Text preview · Read the sentence aloud and check its meaning."
            : "Connect the meaning. Listen, notice, and read aloud."}
        </p>
        <article className="lt-native-reading-card" aria-label="Lesson phrase">
          <p className="lt-native-reading-language">{language}</p>
          <p lang={lang} className="lt-native-reading-target">
            {tappable ? (
              <ClickableText
                text={line.target}
                language={language}
                onWordClick={(word, sentence, x, y) => onWordClick(word, sentence, index, x, y)}
              />
            ) : (
              line.target
            )}
          </p>
          {translationAvailable && <p className="lt-native-reading-translation">{line.en}</p>}
          {!textOnly && (
            <div className="flex gap-2">
              <button onClick={() => play(1)}>
                <Volume2 size={20} /> Listen
              </button>
              <button onClick={() => play(0.7)}>
                <Turtle size={20} aria-hidden /> Slow
              </button>
            </div>
          )}
        </article>
        <div className="lt-native-reading-actions">
          <button
            disabled={index === 0}
            onClick={() => {
              stop();
              setCardIndex(index - 1);
              document.querySelector("main.lt-scroll-safe")?.scrollTo({ top: 0 });
            }}
          >
            ← Previous
          </button>
          <button
            onClick={() => {
              stop();
              onInteract();
              if (index + 1 < sentences.length) {
                setCardIndex(index + 1);
                document.querySelector("main.lt-scroll-safe")?.scrollTo({ top: 0 });
              } else onRoundFinished?.();
            }}
          >
            {index + 1 < sentences.length ? "Next →" : "Finish round"}
          </button>
        </div>
        {fullReaderId && (
          <details className="lt-native-extra">
            <summary>More reading options</summary>
            <button
              type="button"
              data-testid="lesson-open-full-reader"
              onClick={() => openFullReader(fullReaderId)}
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {contentPassage && !catalogReader
                ? "Open the longer module reading"
                : "Open in full Reader"}
            </button>
          </details>
        )}
        {wordReq && (
          <WordCard
            request={wordReq}
            onClose={() => setWordReq(null)}
            onXp={(n) => dispatch({ type: "ADD_XP", payload: n })}
          />
        )}
      </div>
    );
  }

  return (
    <div data-testid="lesson-reader">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold text-foreground">{shown.title}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playPassage}
            aria-label={playing ? "Stop passage audio" : "Play whole passage"}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/50 bg-card/30 px-3 text-xs font-semibold text-foreground hover:border-gold/40"
          >
            {playing ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            {playing ? "Stop" : "Play passage"}
          </button>
          {translationAvailable && (
            <button
              type="button"
              onClick={() => setShowEnglish((v) => !v)}
              aria-pressed={showEnglish}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-xs font-semibold",
                showEnglish
                  ? "border-gold/50 bg-gold/10 text-gold"
                  : "border-border/50 bg-card/30 text-foreground hover:border-gold/40",
              )}
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              {translationLanguage}
            </button>
          )}
        </div>
      </div>

      {!translationAvailable && (
        <p className="mt-3 text-xs text-muted-foreground">
          A translation into {state.nativeLanguage} is not available for this reading yet.
        </p>
      )}
      <div lang={lang} className="mt-3 space-y-2">
        {sentences.map((s, index) => (
          <div
            key={index}
            data-sentence-index={index}
            className={cn(
              "flex items-start gap-1 rounded-xl border px-3 py-2 transition-colors",
              activeSentenceIndex === index
                ? "border-gold/50 bg-gold/[0.07]"
                : "border-border/40 bg-card/20",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="font-display text-[17px] leading-[1.8] text-foreground">
                {tappable ? (
                  <ClickableText
                    text={s.target}
                    language={language}
                    onWordClick={(w, sentence, x, y) => onWordClick(w, sentence, index, x, y)}
                  />
                ) : (
                  s.target
                )}
              </p>
              {showEnglish && translationAvailable && (
                <p
                  lang={languageTag(translationLanguage)}
                  className="mt-1 text-sm leading-relaxed text-muted-foreground"
                >
                  {s.en}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onInteract();
                speakSentence(s.target, index);
              }}
              aria-label={`Play sentence ${index + 1}`}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gold hover:bg-gold/10"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        {tappable
          ? "Tap any word to see what it means here, hear it, and save it."
          : "Open the full Reader for pinyin and word lookup."}
      </p>

      {fullReaderId && (
        <button
          type="button"
          data-testid="lesson-open-full-reader"
          onClick={() => openFullReader(fullReaderId)}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-xs font-semibold text-foreground underline decoration-gold/50 underline-offset-4 hover:text-gold"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          {contentPassage && !catalogReader
            ? "Open the longer module reading"
            : "Open in full Reader"}
        </button>
      )}

      {wordReq && (
        <WordCard
          request={wordReq}
          onClose={() => setWordReq(null)}
          onXp={(n) => dispatch({ type: "ADD_XP", payload: n })}
        />
      )}
    </div>
  );
}
