import { useRatingConversation } from "@/hooks/use-rating-conversation";
import {
  externalTutorHref,
  localSiteGuideReply,
  resolveSiteGuideHref,
  type SiteGuideContext,
} from "@/lib/site-guide";
import { useOverlayHistory } from "@/hooks/use-overlay-history";
import { useReaderSidePanel } from "@/hooks/use-reader-side-panel";
import {
  currentTutorLesson,
  resolveTutorLesson,
  tutorLessonThread,
} from "@/lib/lesson-tutor-context";
import { recentConversationMessages } from "@/lib/conversation-history";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { Sparkles, Send, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/state/app-state";
import { useAuth } from "@/state/auth-state";
import { useLibrary, flagFor } from "@/state/library-state";
import { useTutor, type TutorMessage } from "@/state/tutor-state";
import { getModule } from "@/data/modules";
import { getMissionArea } from "@/data/missionary-content";
import { getOrthoArea } from "@/data/orthopedics-content";
import { getModuleAreaContext } from "@/data/module-content-registry";
import { getPatternsForLanguage } from "@/data/grammar-patterns";
import { VOCAB_MASTERY_THRESHOLD } from "@/state/app-state";
import { useAiGate } from "@/state/ai-gate-state";

const LEVEL_TO_CEFR: Record<string, string> = {
  Beginner: "A1–A2",
  Intermediate: "B1–B2",
  Advanced: "C1",
  Fluent: "C2",
};

const QUICK_PROMPTS = [
  { label: "Help me get started", value: () => "Help me get started using this site" },
  { label: "Find a feature", value: () => "I want to " },
  {
    label: "Explain selected word 🔍",
    value: (w?: string) =>
      w
        ? `Can you explain the word "${w}" in more depth — its nuances, common collocations, and a vivid example?`
        : `Pick a useful word from the current passage and explain its nuances and usage.`,
  },
  {
    label: "Grammar question ✏️",
    value: () => `I have a grammar question about the current passage: `,
  },
  {
    label: "Tell me about the culture 🌍",
    value: () =>
      `Tell me a vivid cultural insight related to this passage — something a native speaker would just know.`,
  },
  {
    label: "Quiz me on this passage 🎯",
    value: () =>
      `Quiz me with 3 short comprehension questions about the current passage. Wait for my answers between questions.`,
  },
];

export function TutorPanel() {
  const { state: appState, dispatch } = useApp();
  const { selected } = useLibrary();
  const tutor = useTutor();
  useOverlayHistory(tutor.state.open, () => tutor.setOpen(false));
  const { gated } = useAiGate();
  const { session, canUseReader } = useAuth();
  const actor = session?.user.id;

  const lessonSearch = typeof window === "undefined" ? "" : window.location.search;
  const lessonReference = useMemo(
    () =>
      currentTutorLesson(lessonSearch, {
        currentTab: appState.currentTab,
        activeModuleId: appState.activeModuleId,
        selectedLanguage: appState.selectedLanguage,
        nativeLanguage: appState.nativeLanguage,
      }),
    [
      lessonSearch,
      appState.currentTab,
      appState.activeModuleId,
      appState.selectedLanguage,
      appState.nativeLanguage,
    ],
  );
  const lesson = useMemo(
    () => (lessonReference ? resolveTutorLesson(lessonReference) : null),
    [lessonReference],
  );
  const threadId = lessonReference ? tutorLessonThread(lessonReference) : selected.id;
  const ratingSession = useRatingConversation("chat", JSON.stringify([threadId, tutor.state.open]));
  const messages = tutor.messagesFor(threadId);
  const sourceContext = tutor.contextFor(threadId);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sidePanel = useReaderSidePanel({
    enabled: tutor.state.open && appState.currentTab === "reader",
    side: "right",
    width: 440,
    avoidWordCard: true,
  });

  useEffect(() => () => abortRef.current?.abort(), [actor]);

  // Pull in pending prefill from Word Card / external triggers
  useEffect(() => {
    if (!tutor.state.open) return;
    const pending = tutor.consumePrefill();
    if (pending) setInput(pending.text);
  }, [tutor.state.open, tutor]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  // Lock body scroll while the tutor sheet is open (mobile rubber-band prevention)
  useEffect(() => {
    if (!tutor.state.open || sidePanel) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [tutor.state.open, sidePanel]);

  const cefr = useMemo(() => LEVEL_TO_CEFR[appState.level] ?? "A1", [appState.level]);
  const passage = useMemo(
    () =>
      sourceContext?.passage ??
      (lesson?.reading
        ? lesson.reading.sentences
            .map((sentence) => sentence.target)
            .join(" ")
            .slice(0, 2000)
        : undefined) ??
      selected.sentences
        .slice(0, 4)
        .map((s) => s.target)
        .join(" "),
    [selected, sourceContext, lesson],
  );

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    const reply = localSiteGuideReply(trimmed, {
      moduleId: appState.activeModuleId,
      language: appState.selectedLanguage,
      nativeLanguage: appState.nativeLanguage,
      currentTab: appState.currentTab,
    });
    if (reply) {
      setError(null);
      setInput("");
      tutor.addMessage(threadId, {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
      });
      tutor.addMessage(threadId, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: reply,
        createdAt: Date.now(),
      });
      return;
    }
    gated(() => doSend(trimmed));
  };

  const doSend = async (trimmed: string) => {
    // Raw fetch does not run the server-function middleware that authenticates word lookups.
    // Keep the draft and selected sentence intact if sign-out has started.
    if ((actor && !canUseReader(actor)) || (!session?.access_token && !import.meta.env.DEV)) {
      setError("Sign in again to ask Tutor about this passage.");
      return;
    }
    const settleRating = ratingSession.begin();
    setError(null);
    // Reader context belongs to the first contextual turn only. Later free-form
    // questions in the same thread should not be steered by a stale word card.
    const readerContext = tutor.takeReaderContext(sourceContext?.textTitle ?? selected.title);
    const userMsg: TutorMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };
    tutor.addMessage(threadId, userMsg);
    dispatch({ type: "ADD_XP", payload: 10 });
    dispatch({ type: "INC_COUNTER", payload: "tutorMessages" });

    setInput("");
    setStreaming(true);

    const assistantId = crypto.randomUUID();
    tutor.addMessage(threadId, {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({
          messages: recentConversationMessages([...messages, userMsg]),
          context: {
            language: appState.selectedLanguage,
            site: { currentTab: appState.currentTab },
            level: cefr,
            nativeLanguage: appState.nativeLanguage,
            textTitle: sourceContext?.textTitle ?? lesson?.title ?? selected.title,
            lesson: lessonReference ?? undefined,
            passage,
            lastWord: sourceContext?.selectedWord,
            selectedWord: sourceContext?.selectedWord,
            selectedSentence: sourceContext?.selectedSentence,
            wordExplanation: sourceContext?.wordExplanation,
            readerContext,
            module: (() => {
              const mod = getModule(appState.activeModuleId);
              if (!mod) return undefined;
              const assignment = appState.moduleAssignments[mod.id] ?? null;
              const area = getMissionArea(assignment);
              const ortho = mod.id === "orthopedics" ? getOrthoArea(assignment) : null;
              const moduleArea =
                mod.id !== "lds-missionary" && mod.id !== "orthopedics"
                  ? getModuleAreaContext(mod.id, assignment)
                  : null;
              return {
                id: mod.id,
                name: mod.name,
                learnDirection: mod.learnDirection,
                userRole: ortho?.learnerRole ?? moduleArea?.learnerRole ?? mod.userRole,
                aiPersona: mod.aiPersona,
                missionArea: area
                  ? {
                      name: area.name,
                      region: area.region,
                      languages: area.languages,
                      cultureNote: area.cultureNote,
                    }
                  : undefined,
                orthoArea: ortho
                  ? {
                      name: ortho.name,
                      counterpart: ortho.counterpart,
                      learnerRole: ortho.learnerRole,
                      toneNote: ortho.toneNote,
                      vocab: ortho.vocab.slice(0, 20),
                    }
                  : undefined,
                moduleArea: moduleArea
                  ? {
                      name: moduleArea.name,
                      counterpart: moduleArea.counterpart,
                      learnerRole: moduleArea.learnerRole,
                      toneNote: moduleArea.toneNote,
                      vocab: moduleArea.vocab,
                      phrases: moduleArea.phrases,
                      sampleExchange: moduleArea.sampleExchange,
                    }
                  : undefined,
              };
            })(),
            userVocabWords:
              appState.vocabLang === appState.selectedLanguage && appState.userVocab.length
                ? appState.userVocab.slice(0, 15).map((v) => v.word)
                : undefined,
            activePatterns: (() => {
              const patterns = getPatternsForLanguage(appState.selectedLanguage);
              return patterns
                .filter((p) => (appState.patternProgress[p.id] ?? 0) < VOCAB_MASTERY_THRESHOLD)
                .slice(0, 8)
                .map((p) => ({ name: p.name, pattern: p.pattern }));
            })(),
          },
        }),
      });

      if (!resp.ok || !resp.body) {
        const j = await resp.json().catch(() => ({ error: "Request failed" }));
        if (resp.status === 401 || resp.status === 403)
          throw new Error("Sign in again to ask Tutor about this passage.");
        if (j.error === "AI request failed.")
          throw new Error("Tutor couldn’t answer just now. Please try again in a moment.");
        throw new Error(j.error ?? `Request failed (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      let fullReply = "";

      while (!done) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line || line.startsWith(":")) continue;
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (delta) {
              fullReply += delta;
              tutor.appendDelta(threadId, assistantId, delta);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
      if (!done || !fullReply.trim() || controller.signal.aborted)
        throw new Error("The reply was interrupted. Please try again.");
      settleRating(true);
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      const msg = e instanceof Error ? e.message : "Something went wrong";
      setError(msg);
      tutor.appendDelta(threadId, assistantId, `\n\n_⚠ ${msg}_`);
      toast.error("Tutor error", { description: msg });
    } finally {
      settleRating(false);
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();

  // The bottom-nav Tutor button dispatches this instead of importing the panel,
  // keeping AppSidebar free of tutor-state coupling.
  useEffect(() => {
    const open = () => tutor.setOpen(true);
    window.addEventListener("lt:open-tutor", open);
    return () => window.removeEventListener("lt:open-tutor", open);
  }, [tutor]);

  // Closed state: desktop floating pill only. Mobile uses the bottom-nav Tutor slot.
  if (!tutor.state.open) {
    return (
      <button
        onClick={() => tutor.setOpen(true)}
        className="lt-tutor-above-nav tutor-pulse fixed right-4 z-40 hidden min-h-11 items-center gap-2 rounded-full border border-gold/60 bg-gradient-to-br from-gold/30 via-card/90 to-card/90 px-5 py-3 font-display text-sm text-foreground shadow-luxe backdrop-blur transition-transform hover:scale-[1.03] desktop:right-6 desktop:inline-flex"
        aria-label="Open AI Tutor"
      >
        <Sparkles className="h-4 w-4 text-gold" />
        <span className="text-gold">✦</span> Ask Tutor
      </button>
    );
  }

  return (
    <div
      className={
        sidePanel
          ? "pointer-events-none fixed inset-0 z-40"
          : "fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px]"
      }
      style={{
        paddingTop: "max(12px, env(safe-area-inset-top))",
        paddingBottom: "max(12px, env(safe-area-inset-bottom))",
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) tutor.setOpen(false);
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={sidePanel ? undefined : true}
        aria-label="Language Threshold Tutor"
        data-reader-panel="tutor"
        data-reader-panel-side={sidePanel?.side}
        className="lt-tutor-panel pointer-events-auto relative flex w-full max-w-[min(100%,440px)] flex-col overflow-hidden rounded-2xl border border-gold/40 bg-card/95 shadow-luxe backdrop-blur-xl"
        style={{
          maxHeight: "calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
          ...(sidePanel
            ? {
                position: "fixed",
                left: sidePanel.left,
                top: sidePanel.top,
                width: sidePanel.width,
                maxHeight: sidePanel.maxHeight,
              }
            : {}),
        }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" />
            <span className="font-display text-sm">
              <span className="text-gold">✦</span> Language Threshold Tutor
            </span>
            <span className="text-base">{flagFor(appState.selectedLanguage)}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!ratingSession.ready || streaming || !!error || !!input.trim()}
              className="min-h-11 rounded-lg border border-border px-2 text-sm disabled:opacity-40"
              title="Complete three successful exchanges to finish"
              onClick={() => {
                if (ratingSession.finish()) tutor.setOpen(false);
              }}
            >
              Finish chat
            </button>
            {messages.length > 0 && (
              <button
                onClick={() => {
                  tutor.clearThread(threadId);
                  tutor.setOpen(false);
                }}
                aria-label="Clear conversation"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background/50 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              onClick={() => tutor.setOpen(false)}
              aria-label="Close tutor"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background/50 hover:text-foreground"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {lesson && (
          <div
            className="shrink-0 border-b border-gold/25 bg-gold/5 px-4 py-2 text-xs"
            role="status"
          >
            <p className="font-semibold">
              Lesson {lesson.lessonNumber} · {lesson.title}
            </p>
            <p>{lesson.objective}</p>
            {lesson.teaching && (
              <p>Lesson support: {lesson.teaching.stage} · practice, not an exam rating</p>
            )}
          </div>
        )}
        {sourceContext && (
          <div className="shrink-0 border-b border-sky-500/20 bg-sky-500/[0.07] px-4 py-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
              {lesson ? "Context from lesson" : "Context from Reader"} · sentence{" "}
              {sourceContext.sentenceIndex === undefined
                ? "selected"
                : sourceContext.sentenceIndex + 1}
            </p>
            <p className="mt-1 text-xs font-semibold text-foreground">
              “{sourceContext.selectedWord}”
            </p>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {sourceContext.selectedSentence}
            </p>
          </div>
        )}

        {/* Messages — flex-1 + min-h-0 so the panel sizes to content then scrolls */}
        <div
          ref={scrollRef}
          className="custom-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 [-webkit-overflow-scrolling:touch]"
        >
          {messages.length === 0 && (
            <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-center">
              <div className="mx-auto mb-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-gold/50 text-gold">
                ✦
              </div>
              <p className="font-display text-sm text-foreground/90">
                I'm your {appState.selectedLanguage} tutor and site guide.
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                Ask about the language, or tell me what you want to do here.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              siteContext={{
                moduleId: appState.activeModuleId,
                language: appState.selectedLanguage,
                nativeLanguage: appState.nativeLanguage,
                currentTab: appState.currentTab,
              }}
            />
          ))}

          {streaming &&
            messages[messages.length - 1]?.role === "assistant" &&
            !messages[messages.length - 1]?.content && (
              <div className="flex gap-2 text-muted-foreground">
                <span className="h-2 w-2 animate-pulse rounded-full bg-gold" />
                <span className="h-2 w-2 animate-pulse rounded-full bg-gold [animation-delay:120ms]" />
                <span className="h-2 w-2 animate-pulse rounded-full bg-gold [animation-delay:240ms]" />
              </div>
            )}
        </div>

        {/* Quick prompts */}
        <div
          aria-label="Quick tutor prompts"
          role="group"
          className="flex shrink-0 gap-2 overflow-x-auto overscroll-x-contain border-t border-border/60 px-3 py-2"
        >
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.label}
              onClick={() => setInput(q.value(sourceContext?.selectedWord))}
              className="min-h-11 shrink-0 whitespace-nowrap rounded-full border border-border/70 bg-background/40 px-3 py-2 font-sans text-sm text-foreground transition-colors hover:border-gold/60 hover:text-gold"
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex shrink-0 items-end gap-2 border-t border-border/60 bg-background/30 p-3"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            aria-label="Message your tutor"
            placeholder="Ask your tutor…"
            rows={1}
            className="custom-scroll min-h-11 max-h-32 flex-1 resize-none rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none"
          />
          {streaming ? (
            <button
              type="button"
              onClick={stop}
              className="min-h-11 rounded-lg border border-border/70 bg-background/60 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:border-destructive/60 hover:text-destructive"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-gold text-midnight transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </form>

        {error && (
          <div className="shrink-0 border-t border-destructive/40 bg-destructive/10 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-destructive">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  siteContext,
}: {
  message: TutorMessage;
  siteContext: SiteGuideContext;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-midnight px-3.5 py-2 text-sm text-ivory shadow-sm">
          {message.content}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <div className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-[11px] text-gold">
        ✦
      </div>
      <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-gold/30 bg-gold/[0.06] px-3.5 py-2 text-sm text-foreground/95">
        <div className="prose prose-sm prose-invert max-w-none font-sans not-italic [&_code]:font-mono [&_p]:m-0 [&_p+p]:mt-2 [&_strong]:text-gold">
          <ReactMarkdown
            rehypePlugins={[rehypeRaw]}
            components={{
              a: ({ href, children }) => {
                const known = href ? resolveSiteGuideHref(href, siteContext) : null;
                if (known)
                  return (
                    <a
                      href={known}
                      className="inline-flex min-h-11 items-center rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 font-semibold text-foreground underline underline-offset-4"
                    >
                      {children}
                    </a>
                  );
                const external = href ? externalTutorHref(href) : null;
                if (external)
                  return (
                    <a
                      href={external}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4"
                    >
                      {children}
                    </a>
                  );
                return <span>{children}</span>;
              },
            }}
          >
            {message.content || " "}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
