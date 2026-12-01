import { financeTrack } from "@/data/finance-courses";
import { useState, useMemo } from "react";
import { moduleMatchesSearch } from "@/lib/module-search";
import { Search, Sparkles, CheckCircle2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useApp } from "@/state/app-state";
import { useSubscription } from "@/state/subscription-state";
import {
  MODULES,
  moduleBlurbFor,
  moduleSupportsLearningPair,
  type AppModule,
} from "@/data/modules";
import type { TabKey } from "@/state/app-state";
import { moduleLearningPaths, type ModuleLearningPath } from "@/lib/module-order";
import { ModuleLearningStages } from "./ModuleLearningStages";
import { getCurriculum } from "@/data/curriculum";
import { NextTripBanner } from "@/components/travel/NextTripBanner";
import { useLibrary } from "@/state/library-state";
import { getAvailableModuleLessons } from "@/data/module-starters";
import { catalogLessonPack } from "@/data/language-packs/catalog-lessons";
import { historicalCoursePack } from "@/data/language-packs/registry";

/**
 * The categories the historical course (Spanish, English support) shows. French and Italian keep
 * the same category row; a category they have no modules in yet shows its unavailable state
 * (owner decision 1: same structure, never fewer screens).
 */
function historicalCategories(): Set<AppModule["category"]> {
  const course = historicalCoursePack().name;
  return new Set(
    MODULES.filter((module) => moduleSupportsLearningPair(module, course, "English")).map(
      (module) => module.category,
    ),
  );
}

const CATEGORY_ORDER: AppModule["category"][] = [
  "Core Basics",
  "English for Work",
  "Finance",
  "Faith",
  "Medical",
  "Trades",
  "Service",
  "Education",
  "Agriculture",
  "Sports",
  "Travel",
];

const CATEGORY_META: Record<AppModule["category"], { emoji: string; color: string }> = {
  "Core Basics": { emoji: "🌱", color: "text-emerald-400 border-emerald-400/40 bg-emerald-400/10" },
  "English for Work": {
    emoji: "🗣️",
    color: "text-indigo-400 border-indigo-400/40 bg-indigo-400/10",
  },
  Finance: { emoji: "🏦", color: "text-foreground border-border bg-card" },
  Faith: { emoji: "🙏", color: "text-violet-400 border-violet-400/40 bg-violet-400/10" },
  Medical: { emoji: "🏥", color: "text-sky-400 border-sky-400/40 bg-sky-400/10" },
  Trades: { emoji: "🔧", color: "text-amber-400 border-amber-400/40 bg-amber-400/10" },
  Service: { emoji: "🍽️", color: "text-rose-400 border-rose-400/40 bg-rose-400/10" },
  Education: { emoji: "📚", color: "text-emerald-400 border-emerald-400/40 bg-emerald-400/10" },
  Agriculture: { emoji: "🌾", color: "text-lime-400 border-lime-400/40 bg-lime-400/10" },
  Sports: { emoji: "⚽", color: "text-orange-400 border-orange-400/40 bg-orange-400/10" },
  Travel: { emoji: "✈️", color: "text-cyan-400 border-cyan-400/40 bg-cyan-400/10" },
};

function moduleDestinationTab(moduleId: string): TabKey {
  if (moduleId === "lds-missionary") return "missionary";
  if (moduleId === "orthopedics") return "orthopedics";
  if (moduleId === "soccer") return "soccer";
  if (moduleId === "baseball") return "baseball";
  if (moduleId === "or-evs") return "orEvs";
  if (moduleId === "fmg") return "fmg";
  if (moduleId === "rock-climbing") return "climbing";
  if (moduleId === "sport-fishing") return "fishing";
  return "reader";
}

interface ModuleCardProps {
  module: AppModule;
  isActive: boolean;
  hasPlan: boolean;
  path: ModuleLearningPath<AppModule>;
  activeId: string | null;
  onSelectStage: (module: AppModule) => void;
  onStudyCards: () => void;
}

function ModuleCard({
  module,
  isActive,
  hasPlan,
  path,
  activeId,
  onSelectStage,
  onStudyCards,
}: ModuleCardProps) {
  const { state } = useApp();
  const meta = CATEGORY_META[module.category];
  const topVocab = module.vocabFocus.slice(0, 5);

  return (
    <div
      data-module-id={module.id}
      data-module-name={module.name}
      className={
        "group relative flex flex-col rounded-2xl border p-5 transition-all duration-200 " +
        (isActive
          ? "border-gold/70 bg-gradient-to-br from-gold/10 via-card/90 to-card/90 shadow-luxe"
          : "border-border/50 bg-card/60 hover:border-gold/30 hover:bg-card/80 hover:shadow-md")
      }
    >
      {/* Active badge */}
      {isActive && (
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-gold/50 bg-gold/20 px-2.5 py-1">
          <CheckCircle2 className="h-3 w-3 text-gold" />
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-gold">Active</span>
        </div>
      )}

      {/* Emoji */}
      <div className="mb-3 text-4xl leading-none">{module.emoji}</div>

      {/* Name + category */}
      <div className="mb-1 flex items-start gap-2">
        <h3 className="flex-1 font-display text-base not-italic leading-snug text-foreground">
          {module.name}
        </h3>
      </div>

      {/* Category badge */}
      <span
        className={`mb-2 self-start rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] ${meta.color}`}
      >
        {meta.emoji} {module.category}
      </span>

      {/* User role */}
      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
        Role: {module.userRole}
      </p>

      {/* Blurb */}
      <p className="mb-4 flex-1 text-xs leading-relaxed text-foreground/75">
        {moduleBlurbFor(module, state.selectedLanguage)}
      </p>

      {/* Vocab focus chips */}
      <div className="mb-4 flex flex-wrap gap-1">
        {topVocab.map((kw) => (
          <span
            key={kw}
            className="rounded-full border border-border/60 bg-background/40 px-2 py-0.5 font-mono text-[9px] text-muted-foreground"
          >
            {kw}
          </span>
        ))}
        {module.vocabFocus.length > 5 && (
          <span className="rounded-full border border-border/40 px-2 py-0.5 font-mono text-[9px] text-muted-foreground/60">
            +{module.vocabFocus.length - 5}
          </span>
        )}
      </div>

      <div className="mb-4">
        <ModuleLearningStages path={path} activeId={activeId} onSelect={onSelectStage} />
      </div>
      {/* Plan status */}
      <div className="flex items-center justify-between gap-2">
        {hasPlan ? (
          <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-emerald-400">
            ✓ Included with your plan
          </span>
        ) : (
          <Link
            to="/pricing"
            className="font-mono text-[9px] uppercase tracking-[0.15em] text-gold/70 hover:text-gold transition-colors"
          >
            Pro plan →
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={onStudyCards}
        className="mt-3 w-full rounded-full border border-gold/50 bg-gold/10 px-3 py-2 text-sm font-semibold text-gold transition-colors hover:bg-gold/20"
      >
        Study {module.name} flashcards →
      </button>
    </div>
  );
}

export function ModulesPage() {
  const { state, dispatch } = useApp();
  const library = useLibrary();
  const { status, teamActive, demoMode } = useSubscription();
  const hasPlan = teamActive || status === "active" || status === "trialing";
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<AppModule["category"] | "All">("All");
  const availableModules = useMemo(
    () =>
      MODULES.filter((module) =>
        moduleSupportsLearningPair(module, state.selectedLanguage, state.nativeLanguage),
      ),
    [state.nativeLanguage, state.selectedLanguage],
  );

  const paths = useMemo(() => moduleLearningPaths(availableModules, MODULES), [availableModules]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paths.filter((path) => {
      const matchesCat = activeCategory === "All" || path.module.category === activeCategory;
      const modules = [
        path.module,
        ...path.stages.flatMap((stage) => (stage.module ? [stage.module] : [])),
      ];
      return matchesCat && (!q || modules.some((m) => moduleMatchesSearch(m, q)));
    });
  }, [paths, search, activeCategory]);
  const groups = [
    { category: activeCategory === "All" ? null : activeCategory, modules: filtered },
  ];

  const handleActivate = (module: AppModule) => {
    dispatch({ type: "SET_ACTIVE_MODULE", payload: module.id });
    const destination =
      financeTrack(module.id) ||
      getCurriculum(module.id, state.selectedLanguage, state.nativeLanguage) ||
      /^(foundation|master)-/.test(module.id)
        ? "core30"
        : state.selectedLanguage === "English" && module.learnDirection !== "en-target"
          ? "reader"
          : moduleDestinationTab(module.id);
    const hasReading =
      getAvailableModuleLessons(module.id, state.selectedLanguage, library.state.entries).length >
      0;
    dispatch({
      type: "SET_TAB",
      payload: destination === "reader" && !hasReading ? "guide" : destination,
    });
  };

  const totalModules = paths.length;
  // English for Work teaches English to speakers of other languages, so a learner studying Spanish
  // has none of its modules (moduleSupportsLearningPair). Show only categories with modules.
  const catalogPack = catalogLessonPack(state.selectedLanguage);
  const categoryCounts = useMemo(() => {
    const kept = catalogPack ? historicalCategories() : null;
    return CATEGORY_ORDER.map((category) => ({
      category,
      count: paths.filter((path) => path.module.category === category).length,
    })).filter(({ category, count }) => count > 0 || Boolean(kept?.has(category)));
  }, [paths, catalogPack]);
  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Page header */}
      <div className="border-b border-border/60 bg-card/30 px-4 py-3 sm:px-6 sm:py-5 backdrop-blur">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-4 w-4 text-gold" />
            <span className="font-display text-sm not-italic">
              <span className="text-gold">✦</span> Module Library
            </span>
            <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
              {totalModules} modules in the library
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {hasPlan
              ? "Your plan includes every module. Choose a specialty to focus your reading, tutor, and practice."
              : demoMode
                ? "Explore every specialty in the public demo. A Pro or Team plan includes the full library."
                : "Preview any specialty. A Pro or Team plan includes the full library."}
          </p>
          {/* Search */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules, roles, or keywords…"
              className="w-full rounded-xl border border-border/60 bg-background/60 py-2.5 pl-9 pr-4 text-base text-foreground placeholder:text-muted-foreground focus:border-gold/50 focus:outline-none"
            />
          </div>

          <details data-testid="module-filters" className="mt-2">
            <summary className="min-h-11 cursor-pointer text-sm font-semibold">
              Categories · {activeCategory}
            </summary>
            {/* Category filter */}
            <div className="mt-3 flex gap-1.5 flex-wrap">
              <button
                onClick={() => setActiveCategory("All")}
                className={
                  "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] transition-colors " +
                  (activeCategory === "All"
                    ? "border-gold/60 bg-gold/15 text-gold"
                    : "border-border/50 bg-background/30 text-muted-foreground hover:text-foreground")
                }
              >
                All {search ? `(${filtered.length})` : `(${totalModules})`}
              </button>
              {categoryCounts.map(({ category: cat, count }) => {
                const meta = CATEGORY_META[cat];
                if (count === 0 && catalogPack)
                  return (
                    <span
                      key={cat}
                      aria-disabled="true"
                      data-testid={`category-unavailable-${cat}`}
                      className="rounded-full border border-border/40 bg-background/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground opacity-70"
                    >
                      {meta.emoji} {cat} · Coming soon in {catalogPack.name}
                    </span>
                  );
                return (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={
                      "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] transition-colors " +
                      (activeCategory === cat
                        ? `border-gold/60 bg-gold/15 text-gold`
                        : "border-border/50 bg-background/30 text-muted-foreground hover:text-foreground")
                    }
                  >
                    {meta.emoji} {cat} ({count})
                  </button>
                );
              })}
            </div>
          </details>
        </div>
      </div>

      {/* Module grid */}
      <div className="lt-scroll-safe custom-scroll flex-1 overflow-y-auto px-4 py-3 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {activeCategory === "Travel" && (
            <NextTripBanner
              onPracticeTravel={() => dispatch({ type: "SET_TAB", payload: "speak" })}
            />
          )}
          {groups.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-muted-foreground text-sm">No modules match "{search}"</p>
              <button
                onClick={() => setSearch("")}
                className="mt-2 font-mono text-[10px] uppercase tracking-widest text-gold hover:opacity-80"
              >
                Clear search
              </button>
            </div>
          ) : (
            groups.map(({ category, modules }) => {
              const meta = category ? CATEGORY_META[category] : { emoji: "📚" };
              const isEnglishForWork = category === "English for Work";
              return (
                <section key={category ?? "all"}>
                  {/* Category heading */}
                  {isEnglishForWork ? (
                    <div className="mb-4 rounded-2xl border border-indigo-400/30 bg-indigo-400/5 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{meta.emoji}</span>
                        <div className="flex-1">
                          <h2 className="font-display text-lg font-semibold text-indigo-300">
                            English for Work
                          </h2>
                          <p className="text-xs text-indigo-300/70">
                            For professionals learning English on the job — native language as your
                            foundation.
                          </p>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-indigo-400/60">
                          {modules.length} module{modules.length !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4 flex items-center gap-3">
                      <span className="text-2xl">{meta.emoji}</span>
                      <h2 className="font-display text-lg not-italic text-foreground">
                        {category ?? "All modules · A–Z"}
                      </h2>
                      <div className="flex-1 border-t border-border/40" />
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                        {modules.length} module{modules.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  )}

                  {/* Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {modules.map((path) => {
                      const m = path.module;
                      return (
                        <ModuleCard
                          key={m.id}
                          module={m}
                          isActive={path.stages.some(
                            (stage) => stage.module?.id === state.activeModuleId,
                          )}
                          hasPlan={hasPlan}
                          path={path}
                          activeId={state.activeModuleId}
                          onSelectStage={handleActivate}
                          onStudyCards={() => {
                            dispatch({ type: "SET_ACTIVE_MODULE", payload: m.id });
                            dispatch({ type: "SET_TAB", payload: "flashcards" });
                          }}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
        <Link
          to="/module-request"
          className="mt-2 inline-block text-xs font-semibold text-gold underline underline-offset-2"
        >
          Need a different specialty? Request a custom module for $20 →
        </Link>
      </div>
    </div>
  );
}
