// Built by TAC — 2026-10-19
// The Core 60 path: a trade's three stages in order (a free Foundation, the Core 30, the Master 20).
// Each stage is its own module with its own lesson numbers (Foundation 1-10, Core 1-30, Master
// 1-20). Pure data and lookups, so the path card (AppGuide) and its tests share one definition.
// Roofing's path is the hand-written row in CORE60_PATHS. Every other trade gets its path from the
// Core 60 manifest (src/data/core60/manifest.ts): listing a trade's Foundation and/or Master there
// is enough; a stage that is not listed yet shows "Coming soon" and cannot be opened.

import { isFoundationModule, isMasterModule } from "./core30-plan.ts";
import { getCurriculum } from "../data/curriculum.ts";
import { HANDWRITTEN_MODULES, getModule, moduleSupportsLearningPair } from "../data/modules.ts";
import { catalogManifestEntries } from "../data/language-packs/catalog-modules.ts";
import { core60Manifest } from "../data/core60-stages.ts";
import {
  entryNativeLanguage,
  manifestStageModuleId,
  type Core60ManifestEntry,
} from "./core60-stage-core.ts";
import { sameLanguage } from "../data/language-packs/registry.ts";
import type { Language, NativeLanguage } from "../data/languages.ts";

export type Core60Stage = "foundation" | "core" | "master";

export interface Core60PathConfig {
  /** Label of the trade's Core 30 ("Roofing"). */
  tradeLabel: string;
  foundationId: string;
  masterId: string;
  /** Lessons per stage, shown before a stage's curriculum has loaded or exists. */
  lessons: Record<Core60Stage, number>;
  /** Which stages exist. A missing one is shown as "Coming soon". Absent = both exist. */
  available?: Record<"foundation" | "master", boolean>;
  /**
   * Stages of the same trade written for another language pair (an unscoped map only). The base
   * module is shared, so a second language's Foundation and Master ids are listed here instead of
   * being dropped; a pair-scoped map never has any.
   */
  also?: Core60PathConfig[];
}

/** Hand-written rows, keyed by the trade's Core 30 module id (roofing). Manifest trades: core60Paths(). */
export const CORE60_PATHS: Record<string, Core60PathConfig> = {
  roofing: {
    tradeLabel: "Roofing",
    foundationId: "foundation-roofing",
    masterId: "master-roofing",
    lessons: { foundation: 10, core: 30, master: 20 },
  },
};

/** A path row for each manifest trade (skipping trades with a hand-written row or no module). */
export function core60PathsFromManifest(
  manifest: readonly Core60ManifestEntry[],
  handWritten: Record<string, Core60PathConfig> = CORE60_PATHS,
  targetLanguage?: string,
  nativeLanguage?: string,
): Record<string, Core60PathConfig> {
  const out: Record<string, Core60PathConfig> = {};
  for (const entry of manifest) {
    if (targetLanguage && !sameLanguage(entry.language, targetLanguage)) continue;
    if (nativeLanguage && entryNativeLanguage(entry) !== nativeLanguage) continue;
    const base = getModule(entry.base);
    if (!base || handWritten[entry.base]) continue;
    const row: Core60PathConfig = {
      tradeLabel: entry.tradeLabel ?? base.name,
      foundationId: manifestStageModuleId(entry, "foundation"),
      masterId: manifestStageModuleId(entry, "master"),
      lessons: {
        foundation: 10,
        core:
          getCurriculum(entry.base, entry.language, entryNativeLanguage(entry) ?? "")?.lessons.length ??
          30,
        master: 20,
      },
      available: { foundation: Boolean(entry.foundation), master: Boolean(entry.master) },
    };
    const first = out[entry.base];
    if (!first) out[entry.base] = row;
    else if (first.foundationId !== row.foundationId || first.masterId !== row.masterId)
      (first.also ??= []).push(row);
  }
  return out;
}

/** The Core 60 manifest plus the catalog packs' modules (French, Italian: catalog-modules.ts). */
function pathEntries(): readonly Core60ManifestEntry[] {
  return [...core60Manifest(), ...catalogManifestEntries(HANDWRITTEN_MODULES)];
}

/** A learner's path map, filtered before a shared base id can select a different language. */
export function core60PathsForPair(
  targetLanguage: Language,
  nativeLanguage: NativeLanguage,
): Record<string, Core60PathConfig> {
  const handWritten = Object.fromEntries(
    Object.entries(CORE60_PATHS).filter(([, path]) =>
      [path.foundationId, path.masterId].every((id) => {
        const module = getModule(id);
        return module && moduleSupportsLearningPair(module, targetLanguage, nativeLanguage);
      }),
    ),
  );
  return {
    ...handWritten,
    ...core60PathsFromManifest(pathEntries(), handWritten, targetLanguage, nativeLanguage),
  };
}

/** Pair-safe path for learner-facing navigation and placement; stage ids remain progress ids. */
export function core60PathOfPair(
  moduleId: string | null | undefined,
  targetLanguage: Language,
  nativeLanguage: NativeLanguage,
): Core60Path | null {
  return core60PathOf(moduleId, core60PathsForPair(targetLanguage, nativeLanguage));
}

let allPaths: Record<string, Core60PathConfig> | null = null;

/** Every trade's path: the hand-written rows, then one per manifest trade. */
export function core60Paths(): Record<string, Core60PathConfig> {
  allPaths ??= { ...CORE60_PATHS, ...core60PathsFromManifest(pathEntries()) };
  return allPaths;
}

export interface Core60Step {
  stage: Core60Stage;
  moduleId: string;
  /** "Foundation · 10 lessons · free" */
  label: string;
  lessons: number;
  /** False for a stage that does not exist yet: shown as "Coming soon", not clickable. */
  available: boolean;
}

export interface Core60Path {
  tradeModuleId: string;
  tradeLabel: string;
  current: Core60Stage;
  steps: Core60Step[];
}

/** The path a module sits on (any of its three stages), or null when its trade has none. */
export function core60PathOf(
  moduleId: string | null | undefined,
  paths: Record<string, Core60PathConfig> = core60Paths(),
): Core60Path | null {
  if (!moduleId) return null;
  const rows = Object.entries(paths).flatMap(([tradeModuleId, config]) =>
    [config, ...(config.also ?? [])].map((row) => [tradeModuleId, row] as const),
  );
  for (const [tradeModuleId, config] of rows) {
    const available = config.available ?? { foundation: true, master: true };
    let current: Core60Stage | null = null;
    if (moduleId === config.foundationId && available.foundation) current = "foundation";
    else if (moduleId === tradeModuleId) current = "core";
    else if (moduleId === config.masterId && available.master) current = "master";
    if (!current) continue;
    return {
      tradeModuleId,
      tradeLabel: config.tradeLabel,
      current,
      steps: [
        {
          stage: "foundation",
          moduleId: config.foundationId,
          label: `Foundation · ${config.lessons.foundation} lessons · free`,
          lessons: config.lessons.foundation,
          available: available.foundation,
        },
        {
          stage: "core",
          moduleId: tradeModuleId,
          label: `Core 30 · ${config.lessons.core} lessons`,
          lessons: config.lessons.core,
          available: true,
        },
        {
          stage: "master",
          moduleId: config.masterId,
          label: `Master 20 · ${config.lessons.master} lessons`,
          lessons: config.lessons.master,
          available: available.master,
        },
      ],
    };
  }
  return null;
}

/** A continuation only points to the immediately following published stage. */
export function nextCore60Step(path: Core60Path | null): Core60Step | undefined {
  if (!path) return;
  const index = path.steps.findIndex((step) => step.stage === path.current);
  if (index < 0) return;
  const next = path.steps[index + 1];
  return next?.available ? next : undefined;
}

/** True when the module's trade has a path whose three stages all exist (the full banner text). */
export function core60PathComplete(moduleId: string | null | undefined): boolean {
  const path = core60PathOf(moduleId);
  return Boolean(path && path.steps.every((step) => step.available));
}

/** "Foundation" / "Master" for those stages' modules, null for a Core 30 module. */
export function core60StageName(
  moduleId: string | null | undefined,
): "Foundation" | "Master" | null {
  if (isFoundationModule(moduleId)) return "Foundation";
  if (isMasterModule(moduleId)) return "Master";
  return null;
}

/**
 * The entrance, day 45 and day 90 exams and the "How Core 30 works" page belong to the Core 30.
 * A Foundation and a Master have their own checkpoints (not built yet), so they hide both.
 */
export function hasCore30Checkpoints(moduleId: string | null | undefined): boolean {
  return core60StageName(moduleId) === null;
}

/** The beginner nudge ("New to Spanish? Start here.") shows on the Core 30 page until the Foundation is mastered. */
export function showFoundationNudge(path: Core60Path, foundationMastered: number): boolean {
  return (
    path.current === "core" &&
    Boolean(path.steps[0]?.available) &&
    foundationMastered < (path.steps[0]?.lessons ?? 0)
  );
}

/**
 * A lesson's name on a button: "Master Lesson 3" / "Foundation Lesson 3", and plain "Lesson 3" for
 * a Core 30 module (its labels do not change).
 */
export function stageLessonLabel(moduleId: string | null | undefined, n: number): string {
  const stage = core60StageName(moduleId);
  return stage ? `${stage} Lesson ${n}` : `Lesson ${n}`;
}

/** The short form for the lesson runner's previous / next buttons: "Master 3", "Foundation 3", "Lesson 3". */
export function stageLessonShort(moduleId: string | null | undefined, n: number): string {
  return core60StageName(moduleId) ? `${core60StageName(moduleId)} ${n}` : `Lesson ${n}`;
}

/** The eyebrow above a stage page's heading: "Core 60 · Roofing · Step 2 of 3". Null off the path. */
export function core60Eyebrow(path: Core60Path): string {
  const step = path.steps.findIndex((s) => s.stage === path.current) + 1;
  return `Core 60 · ${path.tradeLabel} · Step ${step} of ${path.steps.length}`;
}

/** The page banner for a Core 30 module whose trade does not have both its Foundation and Master yet. */
export const CORE30_WITHOUT_PATH_TEXT =
  "Core 30 is ready for this module. The free Foundation and Master 20 are coming soon.";

export const CORE30_FOUNDATION_ONLY_TEXT =
  "Core 30 is ready for this module. The free Foundation is ready too; Master 20 is coming soon.";
export const CORE30_MASTER_ONLY_TEXT =
  "Core 30 is ready for this module. Master 20 is ready; the free Foundation is coming soon.";

/**
 * The banner text for a Core 30 module page that is not the whole Core 60 yet, or null when all
 * three stages exist (the page keeps the Core 30 purpose text). It names what is live: no stage
 * yet, only the Foundation, or only the Master 20.
 */
export function core30PathBannerText(
  moduleId: string | null | undefined,
  paths: Record<string, Core60PathConfig> = core60Paths(),
): string | null {
  if (!moduleId) return null;
  const path = core60PathOf(moduleId, paths);
  if (!path) return CORE30_WITHOUT_PATH_TEXT;
  const foundation = path.steps.find((step) => step.stage === "foundation")?.available ?? false;
  const master = path.steps.find((step) => step.stage === "master")?.available ?? false;
  if (foundation && master) return null;
  if (foundation) return CORE30_FOUNDATION_ONLY_TEXT;
  if (master) return CORE30_MASTER_ONLY_TEXT;
  return CORE30_WITHOUT_PATH_TEXT;
}
