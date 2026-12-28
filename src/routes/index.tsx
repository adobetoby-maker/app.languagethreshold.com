import { HdAudioPolicy } from "@/state/hd-audio-policy";
import { useFinanceCourse } from "@/hooks/use-finance-course";
import { financeTrack } from "@/data/finance-courses.ts";
import { V6AppNavigation } from "@/components/core30/V6AppChrome";
import { VerbExitReminder } from "@/components/verbs/VerbExitReminder";
import { TutorSiteGuide } from "@/components/tutor/TutorSiteGuide";
import { SpeakingPrivacyPrompt } from "@/components/speak/SpeakingPrivacyPrompt";
import { consumeSpeakingAuthNavigation } from "@/lib/speaking-auth-return";
import { legacyExamsLocation } from "@/lib/exam-navigation";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { AppProvider, useApp } from "@/state/app-state";
import { AuthProvider, useAuth } from "@/state/auth-state";
import { LibraryProvider } from "@/state/library-state";
import { NotesProvider } from "@/state/notes-state";
import { GrammarProvider } from "@/state/grammar-state";
import { FlashcardProvider } from "@/state/flashcard-state";
import { SpeechProvider } from "@/state/speech-state";
import { SpeakProvider } from "@/state/speak-state";
import { TutorProvider } from "@/state/tutor-state";
import { MatchProvider } from "@/state/match-state";
import { LeaderboardProvider } from "@/state/leaderboard-state";
import { DailyChallengeProvider } from "@/state/daily-challenge-state";
import { MatchChallengeBridge } from "@/components/games/MatchChallengeBridge";
import { DeferredGameProviders } from "@/components/games/DeferredGameProviders";
import { TopNav } from "@/components/TopNav";
import { AppDemo } from "@/components/onboarding/AppTour";
import { AppSidebar } from "@/components/AppSidebar";
import { SaveProgressBanner } from "@/components/SaveProgressBanner";
import { MobilePwaPrompt } from "@/components/MobilePwaPrompt";
import { SubscriptionGate } from "@/components/SubscriptionGate";
import { SubscriptionProvider, useSubscription } from "@/state/subscription-state";
import { catalogLessonPack } from "@/data/language-packs/catalog-lessons";
import { onrampFor } from "@/lib/language-onramp";
import { AiGateProvider } from "@/state/ai-gate-state";
import { TabShell } from "@/components/TabShell";
import { TutorPanel } from "@/components/tutor/TutorPanel";
import { LevelUpOverlay } from "@/components/LevelUpOverlay";
import { CefrCompletionBridge } from "@/components/CefrCompletionBridge";
import { MatchmakingOverlay } from "@/components/match/MatchmakingOverlay";
import { MatchAchievementsBridge } from "@/components/match/MatchAchievementsBridge";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { FirstRunEntry } from "@/components/onboarding/FirstRunEntry";
import { PushReminderSync } from "@/components/PushReminderSync";
import { AppRatingPrompt } from "@/components/AppRatingPrompt";
import { AppRatingSummary } from "@/components/AppRatingSummary";
import { GlobalVocabCapture } from "@/components/vocab/GlobalVocabCapture";
import { TeamActivityBridge } from "@/components/team/TeamActivityBridge";
import {
  getModule,
  linkLearningPair,
  moduleSupportsLearningPair,
  packCourseModuleId,
} from "@/data/modules";
import type { Language, NativeLanguage } from "@/data/languages";
import {
  isDefaultTeamLearningEntry,
  learningLinkIdentity,
  moduleLessonUrl,
} from "@/lib/learning-link";
import { appNavigationLocation, appTab } from "@/lib/app-navigation";
import { useLessonReturnGuard } from "@/lib/lesson-return";

export const Route = createFileRoute("/")({
  beforeLoad: ({ location }) => {
    const destination = legacyExamsLocation(location.href);
    if (destination)
      throw redirect({
        href: destination,
        reloadDocument: true,
        replace: true,
        headers: {
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
  },
  component: Index,
  head: () => ({
    links: [{ rel: "canonical", href: "https://app.languagethreshold.com" }],
    meta: [
      { title: "Language Threshold - Job-Specific Language Training for Nurses, Foremen & Teams" },
      {
        name: "description",
        content:
          "Role-specific AI language training: medical, construction and mission Spanish plus 7 more languages. Bilingual reading, AI conversation practice, Field Prep roleplay.",
      },
    ],
  }),
});

function GatedTabShell({ navigationOwner }: { navigationOwner: string | null }) {
  const { state, profileReadyUserId } = useApp();
  const { user, loading } = useAuth();
  useLessonReturnGuard(state.currentTab);
  if (loading || (user && (profileReadyUserId !== user.id || navigationOwner !== user.id)))
    return (
      <p role="status" className="py-6 text-sm text-muted-foreground">
        Opening your learning space…
      </p>
    );
  return (
    <>
      {!user && state.currentTab === "reader" && <ProductIntro />}
      <SpeakingPrivacyPrompt
        startup
        ready={state.hydrated && state.onboardingComplete}
        skipStartup={
          state.currentTab === "speak" ||
          state.currentTab === "core30" ||
          (typeof window !== "undefined" &&
            (new URLSearchParams(window.location.search).has("lesson") ||
              ["settings", "add-word"].includes(
                new URLSearchParams(window.location.search).get("panel") ?? "",
              )))
        }
      />
      <SubscriptionGate currentTab={state.currentTab}>
        <DeferredGameProviders>
          <TabShell />
        </DeferredGameProviders>
      </SubscriptionGate>
    </>
  );
}

function ProductIntro() {
  // A French or Italian learner is pointed at their own 101 course, never at Spanish 101.
  const { state } = useApp();
  const catalogPack = catalogLessonPack(state.selectedLanguage);
  const onramp = catalogPack ? onrampFor(state.selectedLanguage, state.nativeLanguage) : null;
  return (
    <section className="mx-auto mb-8 mt-4 max-w-5xl rounded-3xl border border-gold/25 bg-card/60 px-6 py-10 sm:px-10">
      <p className="mb-3 text-sm font-semibold text-gold-ink">
        Job-specific language training for nurses, foremen, teams, coaches, and missionaries
      </p>
      <h1 className="max-w-3xl text-4xl font-bold leading-tight text-foreground sm:text-5xl">
        Practice the conversations your work actually needs.
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground">
        Build enough confidence to hold a basic conversation, then use it while you are learning it.
        {catalogPack ? (
          // French and Italian have no Field Prep scenarios yet: the intro promises only what opens.
          " Choose role-specific lessons and practice with an AI speaking partner."
        ) : (
          <>
            {" "}
            Choose role-specific lessons, practice with an AI speaking partner, and rehearse real
            situations in Field Prep.
          </>
        )}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link
          to="/pricing"
          className="rounded-xl bg-gold px-5 py-3 font-semibold text-background hover:opacity-90"
        >
          Start the 7-day free trial
        </Link>
        <a
          href="#learning-space"
          className="rounded-xl border border-border px-5 py-3 font-semibold text-foreground hover:border-gold/50"
        >
          Try the free lessons
        </a>
        {!catalogPack ? (
          <a
            href="/?tab=core30&module=foundation-spanish-basics&target=Spanish&native=English"
            className="rounded-xl border border-gold/50 px-5 py-3 font-semibold text-foreground hover:bg-gold/10"
          >
            New to Spanish? Start Spanish 101
          </a>
        ) : onramp ? (
          <a
            href={onramp.start.href}
            className="rounded-xl border border-gold/50 px-5 py-3 font-semibold text-foreground hover:bg-gold/10"
          >
            New to {catalogPack.name}? Start {onramp.start.label}
          </a>
        ) : null}
      </div>
      <div className="mt-8 grid gap-3 text-sm sm:grid-cols-3">
        {[
          ["Medical", "Rehearse an intake, explain care, and check understanding."],
          ["Construction", "Run a morning brief, give directions, and reinforce safety."],
          ["Mission & teams", "Prepare for the conversations your assignment calls for."],
        ].map(([title, copy]) => (
          <div key={title} className="rounded-xl border border-border/70 bg-background/50 p-4">
            <p className="font-semibold text-foreground">{title}</p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{copy}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// Apply learning links after account restoration, so saved state cannot replace the assignment.
// This powers the "Start Free →" CTAs from the marketing site.
function UrlModuleBridge({ onReady }: { onReady: (identity: string) => void }) {
  const { state, dispatch, profileReadyUserId } = useApp();
  const { user, loading: authLoading } = useAuth();
  const { roofingEntry, teamEntryReady } = useSubscription();
  const userId = user?.id ?? null;
  const appliedFor = useRef<string | null>(null);
  const [navigationReadyFor, setNavigationReadyFor] = useState<string | null>(null);

  useEffect(() => {
    const identity = learningLinkIdentity({
      hydrated: state.hydrated,
      authLoading,
      userId,
      profileReadyUserId,
      appliedFor: appliedFor.current,
    });
    if (identity === null) return;
    const defaultEntry = userId && isDefaultTeamLearningEntry(window.location.href);
    if (defaultEntry && !teamEntryReady) return;
    appliedFor.current = identity;
    const speakingReturn = userId ? consumeSpeakingAuthNavigation() : null;
    if (speakingReturn) window.history.replaceState(window.history.state, "", speakingReturn);
    else if (defaultEntry && roofingEntry !== null)
      window.history.replaceState(
        window.history.state,
        "",
        moduleLessonUrl({
          moduleId: roofingEntry.moduleId,
          target: "Spanish",
          native: "English",
          lesson: roofingEntry.lesson || undefined,
          way: roofingEntry.lesson ? "see" : undefined,
        }),
      );
    const params = new URLSearchParams(window.location.search);
    const moduleId = params.get("module");
    const coreLink = moduleId === "core";
    const tab = appTab(params.get("tab"));
    if (!tab && state.currentTab === "speak") dispatch({ type: "SET_TAB", payload: "core30" });
    // A French or Italian link may leave out `native` (the pack default is used).
    const linkPair = linkLearningPair(params.get("target"), params.get("native"));
    const requestedPair = linkPair !== null;
    const requestedTarget = (linkPair?.target ?? "") as Language,
      requestedNative = (linkPair?.native ?? "") as NativeLanguage;
    // A French or Italian learner (or a link that asks for French or Italian) opens the same
    // course in their own language ("roofing" → "roofing-fr"); a module their library does not
    // have is not opened, so the link never switches them to another language's course.
    const packModuleId =
      moduleId && !coreLink
        ? packCourseModuleId(moduleId, requestedPair ? requestedTarget : state.selectedLanguage)
        : undefined;
    const linkedModule = getModule(packModuleId === undefined ? moduleId : packModuleId);
    const targetLanguage =
      linkedModule?.learnDirection === "en-target" ? "English" : linkedModule?.languages?.[0];
    if (
      packModuleId === undefined &&
      targetLanguage &&
      (linkedModule?.learnDirection === "en-target" ||
        !linkedModule?.languages?.includes(state.selectedLanguage)) &&
      state.selectedLanguage !== targetLanguage
    ) {
      dispatch({ type: "SET_LANGUAGE", payload: targetLanguage });
    }
    if (
      requestedPair &&
      (coreLink ||
        packModuleId !== undefined ||
        (linkedModule &&
          moduleSupportsLearningPair(linkedModule, requestedTarget, requestedNative)))
    ) {
      if (state.selectedLanguage !== requestedTarget)
        dispatch({ type: "SET_LANGUAGE", payload: requestedTarget });
      if (state.nativeLanguage !== requestedNative)
        dispatch({ type: "SET_NATIVE_LANGUAGE", payload: requestedNative });
    }
    if (coreLink && state.activeModuleId !== null)
      dispatch({ type: "SET_ACTIVE_MODULE", payload: null });
    if (linkedModule && linkedModule.id !== state.activeModuleId) {
      dispatch({ type: "PURCHASE_MODULE", payload: linkedModule.id });
      dispatch({ type: "SET_ACTIVE_MODULE", payload: linkedModule.id });
      if (moduleId === "lds-missionary") {
        dispatch({ type: "SET_TAB", payload: "discussions" });
      }
    }
    if (tab) dispatch({ type: "SET_TAB", payload: tab });
    // This state update is batched with the URL's app-state actions. A ref alone would
    // let the writer below run against the previous render and erase the incoming link.
    setNavigationReadyFor(identity);
    onReady(identity);
    // Apply the URL once per identity, after local and cloud state are ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.hydrated,
    authLoading,
    userId,
    profileReadyUserId,
    teamEntryReady,
    roofingEntry,
    onReady,
  ]);

  // A French or Italian learner never keeps another language's module active (a course switch
  // from Spanish with Soccer open, or older saved state): the same course in their language opens
  // instead, or none when their library has no such module.
  useEffect(() => {
    if (navigationReadyFor === null || !state.hydrated) return;
    const own = packCourseModuleId(state.activeModuleId, state.selectedLanguage);
    if (own === undefined || own === state.activeModuleId) return;
    dispatch({ type: "SET_ACTIVE_MODULE", payload: own });
  }, [navigationReadyFor, state.hydrated, state.activeModuleId, state.selectedLanguage, dispatch]);

  useEffect(() => {
    const identity = userId ?? "guest";
    const next = appNavigationLocation(window.location.href, {
      ready:
        navigationReadyFor === identity &&
        state.hydrated &&
        !authLoading &&
        (!userId || profileReadyUserId === userId),
      moduleId: state.activeModuleId,
      target: state.selectedLanguage,
      native: state.nativeLanguage,
      tab: state.currentTab,
    });
    if (next && next !== window.location.pathname + window.location.search + window.location.hash)
      window.history.replaceState(window.history.state, "", next);
  }, [
    navigationReadyFor,
    userId,
    authLoading,
    profileReadyUserId,
    state.hydrated,
    state.activeModuleId,
    state.selectedLanguage,
    state.nativeLanguage,
    state.currentTab,
  ]);

  return null;
}

function SpeechBridge({ children }: { children: ReactNode }) {
  const { state, dispatch } = useApp();
  const { isActive } = useSubscription();
  const finance = financeTrack(state.activeModuleId ?? "");
  const financeCourse = useFinanceCourse(
    finance?.authoredPair?.target === state.selectedLanguage &&
      finance?.authoredPair?.native === state.nativeLanguage
      ? state.activeModuleId
      : null,
    state.currentTab,
  );
  const hdOnly =
    finance?.authoredPair?.target === state.selectedLanguage &&
    finance?.authoredPair?.native === state.nativeLanguage;
  useEffect(() => {
    const report = (event: Event) => toast.error((event as CustomEvent<string>).detail);
    window.addEventListener("lt:finance-hd-unavailable", report);
    return () => window.removeEventListener("lt:finance-hd-unavailable", report);
  }, []);
  return (
    <HdAudioPolicy.Provider value={hdOnly}>
      <SpeechProvider
        allowRemoteSpeech={isActive}
        language={state.selectedLanguage}
        hdOnly={
          finance?.authoredPair?.target === state.selectedLanguage &&
          finance?.authoredPair?.native === state.nativeLanguage
        }
        onXp={(n) => dispatch({ type: "ADD_XP", payload: n })}
        onAchievement={(name) => dispatch({ type: "ADD_ACHIEVEMENT", payload: name })}
        hasAchievement={(name) => state.achievements.includes(name)}
      >
        {financeCourse.status === "ready" ? (
          children
        ) : (
          <main className="mx-auto max-w-3xl p-8 text-foreground">
            <h1 className="mb-4 font-serif text-2xl font-semibold">{finance?.name}</h1>
            <p role="status">
              {financeCourse.status === "error"
                ? "This course could not load. Check your connection and try again."
                : "Loading your money conversations…"}
            </p>
            {financeCourse.status === "error" && (
              <button
                type="button"
                className="mt-4 min-h-11 rounded-lg border border-border px-4 py-2"
                onClick={financeCourse.retry}
              >
                Retry course
              </button>
            )}
            <button
              type="button"
              className="mt-4 min-h-11 rounded-lg border border-border px-4 py-2"
              onClick={() => {
                dispatch({ type: "SET_ACTIVE_MODULE", payload: null });
                dispatch({ type: "SET_TAB", payload: "modules" });
              }}
            >
              Back to courses
            </button>
          </main>
        )}
      </SpeechProvider>
    </HdAudioPolicy.Provider>
  );
}

function SpeakBridge({ children }: { children: ReactNode }) {
  const { state } = useApp();
  return <SpeakProvider language={state.selectedLanguage}>{children}</SpeakProvider>;
}

function Index() {
  const [navigationOwner, setNavigationOwner] = useState<string | null>(null);
  const [matchOpen, setMatchOpen] = useState(false);
  const [personalizationOpen, setPersonalizationOpen] = useState(false);
  // Lets non-prop-connected children (e.g. GamesHub tab) open the overlay.
  useEffect(() => {
    const handler = () => setMatchOpen(true);
    window.addEventListener("lt:open-match", handler);
    return () => window.removeEventListener("lt:open-match", handler);
  }, []);
  useEffect(() => {
    const handler = () => setPersonalizationOpen(true);
    window.addEventListener("lt:open-personalization", handler);
    return () => window.removeEventListener("lt:open-personalization", handler);
  }, []);
  return (
    <AuthProvider>
      <AppProvider>
        <SubscriptionProvider>
          <AiGateProvider>
            <MatchProvider>
              <LeaderboardProvider>
                <LibraryProvider>
                  <NotesProvider>
                    <GrammarProvider>
                      <FlashcardProvider>
                        <UrlModuleBridge onReady={setNavigationOwner} />
                        <SpeechBridge>
                          <SpeakBridge>
                            <TutorProvider>
                              <DailyChallengeProvider>
                                <div className="lt-app-shell lt-v6-app bg-background text-foreground">
                                  {/* Left sidebar (desktop) + bottom nav (mobile) */}
                                  <AppSidebar onOpenMatch={() => setMatchOpen(true)} />

                                  {/* Main column */}
                                  <div className="lt-main-column flex min-h-0 min-w-0 flex-1 flex-col">
                                    <TopNav />
                                    <AppRatingSummary />
                                    <V6AppNavigation />
                                    <SaveProgressBanner />
                                    <MobilePwaPrompt />
                                    {/* Shared bottom-strip budget reserves the nav,
                                              Tutor action, and Reader mini-player together. */}
                                    <main
                                      id="learning-space"
                                      className="lt-scroll-safe lt-safe-top-main min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6 sm:pb-10"
                                    >
                                      <AppDemo />
                                      <AppRatingPrompt />
                                      <GatedTabShell navigationOwner={navigationOwner} />
                                    </main>
                                  </div>
                                </div>

                                <FirstRunEntry />
                                {personalizationOpen && (
                                  <OnboardingWizard onClose={() => setPersonalizationOpen(false)} />
                                )}
                                <TutorSiteGuide />
                                <TutorPanel />
                                <LevelUpOverlay />
                                <CefrCompletionBridge />
                                <MatchmakingOverlay
                                  open={matchOpen}
                                  onClose={() => setMatchOpen(false)}
                                />
                                <MatchAchievementsBridge />
                                <MatchChallengeBridge />
                                <PushReminderSync />
                                <VerbExitReminder />
                                <GlobalVocabCapture />
                                <TeamActivityBridge />
                              </DailyChallengeProvider>
                            </TutorProvider>
                            <Toaster
                              theme="dark"
                              position="bottom-right"
                              toastOptions={{
                                style: {
                                  background: "var(--card)",
                                  color: "var(--foreground)",
                                  border:
                                    "1px solid color-mix(in oklab, var(--gold) 40%, transparent)",
                                },
                              }}
                            />
                          </SpeakBridge>
                        </SpeechBridge>
                      </FlashcardProvider>
                    </GrammarProvider>
                  </NotesProvider>
                </LibraryProvider>
              </LeaderboardProvider>
            </MatchProvider>
          </AiGateProvider>
        </SubscriptionProvider>
      </AppProvider>
    </AuthProvider>
  );
}
