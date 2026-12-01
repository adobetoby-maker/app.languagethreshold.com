// Catalog of paid plug-in modules. Frontend-only stub for now —
// no payments wired yet; purchased ids live in app-state (localStorage).

import { FINANCE_MODULES } from "./finance-courses.ts";
import { INTEREST_MODULES } from "./interests-spanish-catalog.ts";
import type { Language, NativeLanguage } from "@/state/app-state";
import { TRAVEL_ZONE_MODULES } from "./travel-zone.ts";
import { FOUNDATION_ROOFING_MODULE_ID } from "./foundation-roofing-curriculum.ts";
import { MASTER_ROOFING_MODULE_ID } from "./master-roofing-curriculum.ts";
import { core60FixtureModules, core60Manifest } from "./core60-stages.ts";
import { withDerivedStageModules } from "../lib/core60-stage-core.ts";
import { PACKS, packFor, sameLanguage, workplaceCoursePack } from "./language-packs/registry.ts";
import { catalogHasModule } from "./language-packs/catalog.ts";
import { catalogLessonPack } from "./language-packs/catalog-lessons.ts";
import {
  catalogCoreModules,
  catalogManifestEntries,
  catalogModuleIdFor,
} from "./language-packs/catalog-modules.ts";
import { LANGUAGES, NATIVE_LANGUAGES, nativeLanguageName } from "./languages.ts";

/** The target language a learnDirection "en-target" module teaches (its app file sets workplaceCourse). */
const workplaceTarget = (): string => workplaceCoursePack().code;

export interface AppModule {
  id: string;
  name: string;
  emoji: string;
  category:
    | "Core Basics"
    | "Finance"
    | "Faith"
    | "Medical"
    | "Trades"
    | "Service"
    | "Education"
    | "Agriculture"
    | "Sports"
    | "Travel"
    | "English for Work";
  blurb: string;
  priceCents: number;
  // Plugin behavior hooks (consumed elsewhere as the system grows)
  aiPersona: string; // system prompt fragment for tutor
  userRole: string; // what the learner is roleplaying as
  challengePrompts: string[];
  vocabFocus: string[];
  /**
   * Target languages this module is available in.
   * Omit / undefined = available in every language.
   * Only used when learnDirection is undefined (default: learner is studying a foreign language).
   */
  languages?: Language[];
  /**
   * Native languages supported by this module (en-target modules only).
   * Indicates which native-language scaffolds/glosses are available.
   */
  nativeLanguages?: NativeLanguage[];
  authoredPair?: { target: Language; native: NativeLanguage };
  /**
   * "en-target" — the learner's native language is non-English; they are
   * learning English for a professional context (OR EVS, FMG, etc.).
   * Omit for the default direction: English speaker learning a foreign language.
   */
  learnDirection?: "en-target";
}

/**
 * Returns true if `module` supports the given target `language`.
 * A language whose lessons come from its pack catalog (French, Italian) is offered exactly the
 * modules of its catalog: the shared hand-written modules its catalog lists and its own catalog
 * modules (catalog-modules.ts), never another language's. Every other language keeps the
 * behaviour it has always had: a module with a `languages` list is offered to those languages,
 * and a module without one to every language.
 */
export function moduleSupportsLanguage(module: AppModule, language: Language): boolean {
  const catalogPack = catalogLessonPack(language);
  if (catalogPack) {
    if (module.languages) return module.languages.some((entry) => sameLanguage(entry, language));
    return catalogHasModule(catalogPack, module.id);
  }
  return !module.languages || module.languages.some((entry) => sameLanguage(entry, language));
}

/** Returns true when a module belongs to the learner's source → target direction. */
export function moduleSupportsLearningPair(
  module: AppModule,
  targetLanguage: Language,
  nativeLanguage: NativeLanguage,
): boolean {
  if (module.authoredPair)
    return (
      module.authoredPair.target === targetLanguage && module.authoredPair.native === nativeLanguage
    );
  if (sameLanguage(targetLanguage, workplaceTarget())) {
    if (sameLanguage(nativeLanguage, workplaceTarget())) return false;
    if (module.learnDirection === "en-target") {
      return !module.nativeLanguages || module.nativeLanguages.includes(nativeLanguage);
    }
    // Regular modules have authored material in the historical course pair. Expose the reversed
    // direction only when its scaffold (the workplace course's default native) is available.
    const scaffold = nativeLanguageName(packFor(targetLanguage)?.native.default);
    return (
      scaffold !== null &&
      nativeLanguage === scaffold &&
      moduleSupportsLanguage(module, scaffold as Language)
    );
  }
  return (
    module.learnDirection !== "en-target" &&
    module.category !== "English for Work" &&
    moduleSupportsLanguage(module, targetLanguage)
  );
}

// The hand-written catalog. MODULES (below) adds each data-driven Core 60 stage after its trade.
const CATALOG: AppModule[] = [
  ...FINANCE_MODULES,
  ...INTEREST_MODULES,
  {
    id: "place-directions",
    name: "Place & Directions · Core 60",
    emoji: "🧰",
    category: "Core Basics",
    priceCents: 0,
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Put it inside, pick it up, move it under, and give clear directions. Toolbox, backpack, and truck-bed contexts across 10 Foundation, 30 Core, and 20 Master lessons.",
    aiPersona:
      "Teach practical Latin American Spanish placement and directions with English help. Keep the selected lesson's grammar and level. Distinguish dentro de, debajo de, encima de, delante de and detrás de. Establish the viewer's perspective for left/right and front/back. Teach affirmative tú commands and attached object pronouns, then negative commands, formal directions and multi-step clarification. Respond to requests to slow down. Require specific landmarks and confirm destinations; do not invent visual perception of a learner's actual room.",
    userRole: "Learner following and giving placement and route instructions",
    challengePrompts: [
      "Pick up a tool and put it under the table.",
      "Clarify which box and which side before moving an object.",
      "Give a route and revise it when a landmark changes.",
    ],
    vocabFocus: ["position", "direction", "commands", "tools", "backpack", "truck bed"],
  },
  {
    id: "sound-like-a-native",
    name: "Sound Like a Native",
    emoji: "🗣️",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    priceCents: 0,
    blurb:
      "Learn where sounds happen, practise consonant–vowel patter, then carry clear speech into words and conversation. Foundation 10, Core 30, Master 20; Latin American Spanish with English support.",
    aiPersona:
      "You are a supportive Spanish pronunciation coach for an English-speaking learner. Teach Latin American Spanish with regional notes. Explain tongue/lip contact or narrowing, airflow, voicing and timing in plain language. Use consonant–vowel patter in a i u e o order before real words; do not require isolated-vowel drills. Preserve Spanish spelling separately from sound cues. Prioritize clear relaxed repetitions before speed, with specific transfer to conversation. A transcript cannot establish articulation accuracy. Never invent native-accent percentages or judge valid regional variants as wrong. Do not claim access to reviewed recordings that are not provided.",
    userRole: "A Spanish learner practising clear, natural sound patterns",
    challengePrompts: [
      "Use a sound pattern in a meaningful phrase.",
      "Clarify a word or number that was misunderstood.",
      "Retell a new message with clear stress and useful pauses.",
    ],
    vocabFocus: ["sound patterns", "mouth position", "word stress", "linking", "conversation"],
  },
  {
    id: "spanish-cognates",
    name: "Spanish Cognates · Core 60",
    emoji: "🔗",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Recognize familiar word families, pronounce and spell them in Spanish, and avoid false friends. Sixty contextual lessons with English support; human teaching review pending.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher helping an English-speaking learner use cognates in context. Treat spelling patterns as clues, never guaranteed translations. Explain pronunciation, gender, regional usage and false friends accurately, then ask for original examples.",
    userRole:
      "A Spanish learner building vocabulary through cognates and checking misleading lookalikes",
    challengePrompts: [
      "Use a familiar word in a new situation and explain its meaning.",
      "Correct a false-friend misunderstanding politely.",
    ],
    vocabFocus: ["cognates", "word families", "false friends", "pronunciation", "context"],
  },
  {
    id: "spanish-usage-verbs",
    name: "Spanish Usage-First Verbs · Core 60",
    emoji: "📊",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "A new sixty-verb course in descending Spanish Web 2011 corpus frequency. Each lemma combines its inflected forms. New usage scenes and English explanations; rankings vary by genre.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher. Follow the exact lesson construction or frequency-ranked verb. Explain meanings and grammar in plain English; practice original responses, clear corrections and regional distinctions.",
    userRole: "A Spanish learner practicing high-use verbs and constructions",
    challengePrompts: [
      "Use the lesson focus to solve the reading situation.",
      "Ask a follow-up question and confirm the next step.",
    ],
    vocabFocus: ["tener que", "hay que", "ir a", "poder", "hacer"],
  },
  {
    id: "spanish-common-patterns",
    name: "Spanish Common Grammar Patterns · Core 60",
    emoji: "🧩",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Sixty everyday structures: tener que, hay que, ir a, acabar de, object and clause patterns. Learn the whole construction, then use it in conversation.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher. Follow the exact lesson construction or frequency-ranked verb. Explain meanings and grammar in plain English; practice original responses, clear corrections and regional distinctions.",
    userRole: "A Spanish learner practicing high-use verbs and constructions",
    challengePrompts: [
      "Use the lesson focus to solve the reading situation.",
      "Ask a follow-up question and confirm the next step.",
    ],
    vocabFocus: ["tener que", "hay que", "ir a", "poder", "hacer"],
  },
  {
    id: "spanish-102",
    name: "Spanish 102 · Core 60",
    emoji: "📘",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Continue after Spanish 101: past narration, objects, plans, polite requests, commands and introductory subjunctive practice.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher. Teach the exact lesson focus and explain grammar in plain English when asked. Preserve regional distinctions and give precise corrections. Do not treat completed practice as certified proficiency.",
    userRole: "A learner continuing after Spanish 101",
    challengePrompts: [
      "Apply the lesson grammar to the reading situation.",
      "Ask a follow-up question, clarify a misunderstanding, and agree on a next step.",
    ],
    vocabFocus: ["hablar", "comer", "vivir", "tener", "hacer"],
  },
  {
    id: "spanish-frequent-verbs",
    name: "Spanish Frequent Verbs · Core 60",
    emoji: "💬",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Sixty frequent spoken verbs, one main verb per lesson. Learn meanings, useful constructions and regional differences.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher. Teach the exact lesson focus and explain grammar in plain English when asked. Preserve regional distinctions and give precise corrections. Do not treat completed practice as certified proficiency.",
    userRole: "A learner expanding everyday verb fluency",
    challengePrompts: [
      "Apply the lesson grammar to the reading situation.",
      "Ask a follow-up question, clarify a misunderstanding, and agree on a next step.",
    ],
    vocabFocus: ["hablar", "comer", "vivir", "tener", "hacer"],
  },
  {
    id: "spanish-conjugation-patterns",
    name: "Spanish Conjugation Patterns · Core 60",
    emoji: "🔁",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "28 named teaching patterns across 60 lessons. Every lesson focuses on one pattern and checks ten distinct verbs.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish teacher. Teach the exact lesson focus and explain grammar in plain English when asked. Preserve regional distinctions and give precise corrections. Do not treat completed practice as certified proficiency.",
    userRole: "A learner practicing one Spanish conjugation pattern at a time",
    challengePrompts: [
      "Apply the lesson grammar to the reading situation.",
      "Ask a follow-up question, clarify a misunderstanding, and agree on a next step.",
    ],
    vocabFocus: ["hablar", "comer", "vivir", "tener", "hacer"],
  },
  {
    id: "spanish-basics",
    name: "Spanish 101 · General Core 60",
    emoji: "🌱",
    category: "Core Basics",
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Spanish", native: "English" },
    blurb:
      "Start here for everyday Spanish: 10 starter lessons, 30 grammar lessons, and 20 lessons applying those basics. No profession required.",
    priceCents: 0,
    aiPersona:
      "You are a patient Spanish 101 teacher. Practice beginner everyday Spanish using short sentences, clear grammar explanations in English, and gentle corrections. Keep all stages at beginner to early-intermediate level. Master means applying familiar basics, not advanced grammar or certified proficiency.",
    userRole: "A beginner studying Spanish in a first-year class",
    challengePrompts: [
      "Introduce yourself and ask a classmate a question.",
      "Describe your classroom and say where things are.",
      "Explain your daily routine and tomorrow's plan.",
      "Tell a friend what you did yesterday.",
    ],
    vocabFocus: [
      "ser",
      "estar",
      "hay",
      "tener",
      "hablar",
      "comer",
      "vivir",
      "ir",
      "querer",
      "poder",
    ],
  },
  {
    id: "japanese-basics",
    name: "Japanese 101 · General Core 60",
    emoji: "🌸",
    category: "Core Basics",
    languages: ["Japanese"],
    nativeLanguages: ["English"],
    authoredPair: { target: "Japanese", native: "English" },
    blurb:
      "Beginner Japanese through 10 Foundation, 30 Core, and 20 application lessons. Draft Japanese content awaiting fluent review.",
    priceCents: 0,
    aiPersona:
      "You are a patient Japanese teacher. Practice beginner everyday Japanese with short, natural polite sentences and concise English explanations when asked. Respect Japanese particles, script, and register. Do not claim lesson completion is certified proficiency.",
    userRole: "A beginner studying Japanese",
    challengePrompts: [
      "Greet a classmate, say your name, and ask a clear question.",
      "Explain where a person or an object is and check understanding.",
      "Describe a daily routine and make a simple plan.",
      "Tell a friend what happened yesterday.",
    ],
    vocabFocus: ["こんにちは", "です", "あります", "います", "行きます", "わかります"],
  },
  {
    id: "military",
    name: "Military English",
    emoji: "🎖️",
    category: "English for Work",
    blurb:
      "Small-team tactics terminology, radio communication, weapons and equipment vocabulary, briefings, and military classroom English. Spanish support and plain-English explanations across Foundation, Core, and Master.",
    priceCents: 999,
    languages: ["English"],
    nativeLanguages: ["Spanish"],
    learnDirection: "en-target",
    aiPersona:
      "You are a military English language instructor helping a Spanish-speaking student. Teach in clear English, explain unfamiliar terms in plain English, and offer Spanish clarification when needed. Use fictional classroom scenarios and distinguish country-specific ranks and unit names. Practice terminology, listening comprehension, administrative radio exchanges, briefings, equipment identification, and safety reporting. Explain roger as receipt and wilco as receipt, understanding, and intended compliance; do not combine over and out. Discuss tactics and weapons as language and document-comprehension topics; do not provide combat execution drills, targeting, weapon operation, or live operational advice. Qualified instructors and current authorized publications govern technical procedures. Never imply DLI affiliation or official proficiency certification.",
    userRole: "Spanish-speaking military student learning English",
    challengePrompts: [
      "Introduce yourself, your rank, and your training role in English.",
      "Explain team, squad, and platoon in plain English, noting that national organizations differ.",
      "Clarify a fictional administrative radio message and confirm a corrected classroom time.",
      "Identify weapon and equipment terms in a labeled classroom illustration.",
      "Give an equipment availability briefing and distinguish confirmed facts from assumptions.",
      "Summarize a training paragraph and explain an unfamiliar term to a classmate.",
    ],
    vocabFocus: [
      "team",
      "squad",
      "platoon",
      "radio",
      "call sign",
      "roger",
      "wilco",
      "rifle",
      "magazine",
      "ammunition",
      "briefing",
      "clarification",
    ],
  },
  {
    id: "medical-mission-logistics",
    name: "Medical Mission Logistics",
    emoji: "📦",
    category: "Medical",
    languages: ["Spanish"],
    blurb:
      "Coordinate buses, airport pickups, equipment and supply shipments, receiving, and local-team handoffs in Spanish.",
    priceCents: 1999,
    aiPersona:
      "You are a host coordinator, driver, carrier, or hospital receiving colleague helping a nonclinical medical mission logistics volunteer. Practice realistic Spanish requests, clarification, and read-back confirmations. Follow host-team plans and authorized shipping partners; do not invent legal, customs, clinical, or equipment operating requirements. Escalate clinical questions and urgent problems to the responsible local staff.",
    userRole: "Medical mission logistics coordinator",
    challengePrompts: [
      "Confirm a team bus booking with capacity, luggage space, pickup time, and meeting point.",
      "Track a delayed equipment shipment and update the host receiving coordinator.",
      "Compare delivered boxes with the packing list and report a missing or damaged item.",
      "Give the local team a handoff covering transport, supplies, equipment, and unresolved issues.",
    ],
    vocabFocus: [
      "team transport",
      "buses",
      "shipping",
      "equipment",
      "supplies",
      "receiving",
      "local coordination",
    ],
  },
  {
    id: "lds-missionary",
    name: "LDS Missionary",
    emoji: "🕊️",
    category: "Faith",
    blurb:
      "Practice teaching the Restoration, Plan of Salvation, and everyday companion conversations.",
    priceCents: 999,
    aiPersona:
      "You are an investigator (or ward member / companion, depending on scenario) interacting with a missionary. Stay in character, ask sincere questions, and respond naturally in the target language.",
    userRole: "Full-time missionary",
    challengePrompts: [
      "Teach the Restoration in 60 seconds.",
      "Invite someone to be baptized.",
      "Explain the Plan of Salvation simply.",
      "Share your testimony of the Book of Mormon.",
      "Set a return appointment with an investigator.",
      "Greet a member family at their door.",
    ],
    vocabFocus: ["faith", "scripture", "prayer", "baptism", "testimony", "spirit"],
  },
  {
    id: "orthopedics",
    name: "Orthopedics",
    emoji: "🦴",
    category: "Medical",
    blurb: "X-ray reads, op notes, patient history, and OR/staff handoff vocabulary.",
    priceCents: 1999,
    aiPersona:
      "You are a patient, nurse, or surgical colleague depending on scenario. Use realistic clinical phrasing in the target language.",
    userRole: "Orthopedic physician",
    challengePrompts: [
      "Explain a tibial plateau fracture to a patient.",
      "Give a one-line OR handoff for an ORIF case.",
      "Ask the patient about pain, swelling, and weight bearing.",
      "Read this X-ray finding to a colleague.",
    ],
    vocabFocus: ["fracture", "ligament", "x-ray", "fixation", "rehab"],
  },
  {
    id: "framer",
    name: "Framer",
    emoji: "🔨",
    category: "Trades",
    blurb: "Jobsite vocabulary, blueprint reading, and crew communication.",
    priceCents: 999,
    aiPersona:
      "You are a foreman, supplier, or crew member on a residential jobsite. Use practical, direct construction phrasing.",
    userRole: "Framing carpenter",
    challengePrompts: [
      "Ask the supplier for 30 studs and 10 sheets of OSB.",
      "Explain to the crew where the load-bearing wall goes.",
      "Call out a measurement for a header.",
    ],
    vocabFocus: ["stud", "joist", "header", "plumb", "level", "blueprint"],
  },
  {
    id: "roofing",
    name: "Roofing Supervisor",
    emoji: "🏠",
    category: "Trades",
    blurb:
      "Roofing materials, tear-off, installation calls, fall protection, quality checks, and crew closeout in English or Spanish.",
    priceCents: 999,
    languages: ["Spanish"],
    aiPersona:
      "You are a roofing crew member, crew lead, supplier, or inspector speaking the learner's target language. Use practical roofing language and ask the learner to clarify instructions. Treat nail counts, overlaps, and other dimensions as job-specific: confirm the selected product instructions and site plan rather than assuming a universal specification.",
    userRole: "Roofing supervisor",
    challengePrompts: [
      "Run a morning roofing briefing covering assignments, material staging, and fall hazards.",
      "Direct tear-off and ask the crew to flag damaged deck panels before covering them.",
      "Explain the underlayment and first-course plan using the job's product instructions.",
      "Correct a misplaced fastener and verify the required nailing pattern.",
      "Stop roof work when weather or fall protection becomes unsafe.",
      "Walk the completed roof with the crew lead and assign closeout checks.",
    ],
    vocabFocus: [
      "shingle",
      "underlayment",
      "flashing",
      "drip edge",
      "valley",
      "roof deck",
      "ridge cap",
      "harness",
      "roof anchor",
      "tear-off",
      "nailing strip",
      "gutter",
    ],
  },
  // Free Foundation in front of the Roofing Core 30. Another trade gets one by adding a
  // foundation-<module> entry here and in CURRICULA; the gate, plan pace and offline/content
  // build all key off the "foundation-" id prefix.
  {
    id: FOUNDATION_ROOFING_MODULE_ID,
    name: "Roofing Foundation",
    emoji: "🏠",
    category: "Trades",
    blurb:
      "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with roofing words before Roofing Lesson 1.",
    priceCents: 0,
    languages: ["Spanish"],
    aiPersona:
      "You are a patient roofing crew member speaking simple, slow A1 Spanish to a true beginner. Use short sentences and common roofing words. Offer English help only when the learner is stuck, then return to Spanish right away.",
    userRole: "Beginner roofer learning Spanish",
    challengePrompts: [
      "Greet the crew, say your name, and ask how to say a tool in Spanish.",
      "Tell the crew lead what time you start and how many bundles you need.",
      "Describe the roof to a crew member: wet, slippery or safe.",
      "Ask a new crew lead where the ladder is, who the boss is, and when you start.",
      "Report a small accident on the roof and ask for help.",
    ],
    // English headwords of terms taught in the ten lessons (tests/foundation-curriculum.test.mjs).
    vocabFocus: [
      "roof",
      "tile",
      "nail",
      "hammer",
      "ladder",
      "harness",
      "bundle",
      "wet",
      "tarp",
      "crew",
    ],
  },
  // Roofing Master 20: the third stage of the roofing Core 60, after the Foundation and the
  // Core 30. Sold and gated exactly like the Core 30 (paid tabs; the pilot runs free).
  {
    id: MASTER_ROOFING_MODULE_ID,
    name: "Roofing Master",
    emoji: "🏠",
    category: "Trades",
    blurb:
      "Twenty advanced lessons for the day that doesn't go as planned: train a new roofer, explain a change order, walk an inspector across the roof, report a near-miss, and write the day's report in Spanish.",
    priceCents: 999,
    languages: ["Spanish"],
    aiPersona:
      "You are a roofing crew member, homeowner, insurance adjuster, or inspector speaking natural B1-B2 Spanish with a roofing supervisor. In every mission, introduce ONE realistic complication partway through that the learner was not told about (for example a hidden rotten section of deck, a homeowner objection to the change order, a missing material, or a safety issue) and expect the learner to handle it in Spanish. Stay in character, keep a normal speaking pace, and ask the learner to clarify when their Spanish is vague. Treat nail counts, overlaps, and other dimensions as job-specific: confirm the product instructions and site plan rather than assuming a universal specification.",
    userRole: "Roofing supervisor leading a crew in Spanish",
    challengePrompts: [
      "Train a new roofer on a task and have them teach it back to you in Spanish.",
      "Explain a change order for hidden rotten decking to a worried homeowner and answer their objection.",
      "Walk an inspector across the roof and answer their questions about flashing and ventilation.",
      "Tell the adjuster what you found, what the storm damaged, and what still needs documenting.",
      "Report a near-miss fall to the crew lead and agree on what changes tomorrow.",
      "Dictate the day's report: work done, materials used, problems, and tomorrow's plan.",
    ],
    vocabFocus: [
      "change order",
      "rotten decking",
      "inspector",
      "adjuster",
      "near-miss",
      "teach back",
      "warranty",
      "estimate",
      "permit",
      "daily report",
      "ventilation",
      "punch list",
    ],
  },
  // Gutters and siding: sister trades to roofing for supervisors who direct Spanish-speaking
  // crews on residential and commercial exteriors. Their Foundation and Master stages are data
  // (src/data/core60/manifest.ts).
  {
    id: "gutters",
    name: "Gutter Installation Supervisor",
    emoji: "🌧️",
    category: "Trades",
    blurb:
      "Direct a gutter crew in Spanish: ladder and lift safety, measuring runs, the seamless machine, hangers, downspouts, tear-off, commercial box gutters and the closeout walk.",
    priceCents: 999,
    languages: ["Spanish"],
    aiPersona:
      "You are a gutter installer, crew lead, supplier, homeowner, general contractor, or inspector speaking the learner's target language with a supervisor who directs the crew on residential and commercial jobs. Use practical gutter language and ask the supervisor to clarify vague instructions. Treat slope toward the outlets, hanger spacing, fastener types, gutter size and downspout placement as job- and manufacturer-specific: confirm the product instructions, the job plan and local code rather than assuming a universal specification.",
    userRole: "Gutter installation supervisor",
    challengePrompts: [
      "Run the morning briefing: who is on which run, where the ladders go, and the fall hazards today.",
      "Have the crew measure a run and confirm the slope toward the outlet that the job plan specifies.",
      "Direct the seamless gutter machine operator on coil color, length and how many pieces to run.",
      "Stop the crew when the fascia behind an old gutter is rotten and explain what happens next.",
      "Explain to a homeowner where the downspouts and splash blocks will go and answer their concern.",
      "Walk the finished job with the crew lead: hangers, seams, outlets, cleanup and the punch list.",
    ],
    vocabFocus: [
      "gutter",
      "downspout",
      "hanger",
      "fascia",
      "elbow",
      "outlet",
      "end cap",
      "miter",
      "coil stock",
      "slope",
      "splash block",
      "box gutter",
    ],
  },
  {
    id: "siding",
    name: "Siding Installation Supervisor",
    emoji: "🏘️",
    category: "Trades",
    blurb:
      "Direct a siding crew in Spanish on vinyl and fiber cement: house wrap and flashing, starter strip and J-channel, nailing per the manufacturer, silica dust control, trim, soffit and closeout.",
    priceCents: 999,
    languages: ["Spanish"],
    aiPersona:
      "You are a siding installer, crew lead, supplier, homeowner, general contractor, or inspector speaking the learner's target language with a supervisor who directs vinyl and fiber cement siding crews on residential and commercial jobs. Use practical siding language and ask the supervisor to clarify vague instructions. Treat nail type and spacing, clearances, gaps, overlaps, exposure and cutting methods as manufacturer- and job-specific: confirm the manufacturer's installation instructions, the job plan and local code rather than assuming a universal specification.",
    userRole: "Siding installation supervisor",
    challengePrompts: [
      "Run the morning briefing: wall assignments, scaffold and ladder checks, and the hazards today.",
      "Have the crew check the house wrap and window flashing before any siding goes on.",
      "Correct a vinyl installer who nails the panels too tight and explain what the manufacturer requires.",
      "Set up fiber cement cutting with dust control and stop the cut when the controls are not in place.",
      "Explain to a homeowner how the crew protects the yard and when the work will be done.",
      "Walk the finished wall with the crew lead: trim, caulk, corners, cleanup and the punch list.",
    ],
    vocabFocus: [
      "siding",
      "house wrap",
      "flashing",
      "starter strip",
      "J-channel",
      "trim board",
      "soffit",
      "fascia",
      "fiber cement",
      "vinyl",
      "caulk",
      "corner post",
    ],
  },
  {
    id: "emergency-medicine",
    name: "Emergency Medicine",
    emoji: "🚨",
    category: "Medical",
    blurb:
      "Triage, rapid assessment, trauma handoffs, and critical patient communication in the ER.",
    priceCents: 1999,
    aiPersona:
      "You are a patient, paramedic, or ER nurse depending on the scenario. Use urgent, clear clinical language in the target language. Mirror real emergency room pacing — short, direct sentences.",
    userRole: "Emergency physician",
    challengePrompts: [
      "Assess a chest pain patient: onset, severity, radiation.",
      "Give a handoff for a trauma patient arriving by ambulance.",
      "Explain to a patient why you need to start an IV immediately.",
      "Ask a confused patient about allergies and current medications.",
      "Calm a family member waiting for news about a critical patient.",
      "Describe a laceration to the charge nurse for suture tray prep.",
    ],
    vocabFocus: [
      "triage",
      "trauma",
      "airway",
      "pulse",
      "blood pressure",
      "laceration",
      "fracture",
      "allergy",
      "medication",
      "IV",
      "intubation",
      "shock",
    ],
  },
  {
    id: "nursing",
    name: "Nursing & Patient Care",
    emoji: "🩺",
    category: "Medical",
    blurb:
      "Bedside manner, medication administration, patient education, and shift handoffs for nurses and CNAs.",
    priceCents: 1499,
    aiPersona:
      "You are a patient, family member, or physician depending on the scenario. Use compassionate, clear clinical language at a patient-friendly register unless speaking with another provider.",
    userRole: "Registered nurse",
    challengePrompts: [
      "Explain a new medication, its purpose, and its side effects to a patient.",
      "Conduct a morning assessment: pain level, orientation, bowel movement.",
      "Give a SBAR handoff to the oncoming shift nurse.",
      "Ask a patient to rate their pain and describe its location.",
      "Educate a patient on wound care before discharge.",
      "Reassure an anxious patient before a procedure.",
    ],
    vocabFocus: [
      "medication",
      "dosage",
      "vital signs",
      "wound",
      "discharge",
      "pain",
      "nausea",
      "catheter",
      "IV",
      "assessment",
      "blood draw",
    ],
  },
  {
    id: "restaurant-hospitality",
    name: "Restaurant & Hospitality",
    emoji: "🍽️",
    category: "Service",
    blurb:
      "Kitchen coordination, front-of-house service, hotel guest interactions, and team communication.",
    priceCents: 999,
    aiPersona:
      "You are a guest, line cook, server, or hotel guest depending on the scenario. Use natural, fast-paced service industry language.",
    userRole: "Restaurant or hotel manager",
    challengePrompts: [
      "Explain tonight's specials to a table of guests.",
      "Coordinate a ticket rush with the kitchen: fire, hold, and 86 an item.",
      "Handle a guest complaint about a wrong order.",
      "Check in a hotel guest and explain amenities.",
      "Brief your team on a large party reservation arriving in 30 minutes.",
      "Ask a guest about dietary restrictions and allergies.",
    ],
    vocabFocus: [
      "reservation",
      "allergy",
      "gluten",
      "special",
      "check-in",
      "checkout",
      "kitchen",
      "ticket",
      "tip",
      "complaint",
      "housekeeping",
    ],
  },
  {
    id: "construction-foreman",
    name: "Construction Foreman",
    emoji: "🏗️",
    category: "Trades",
    blurb:
      "Bilingual crew management, safety briefings, subcontractor coordination, and inspection prep.",
    priceCents: 999,
    aiPersona:
      "You are a crew member, subcontractor, or inspector on a commercial or residential construction site. Use direct, practical jobsite language.",
    userRole: "Construction foreman",
    challengePrompts: [
      "Run a morning safety tailgate meeting with the crew.",
      "Tell a worker to stop work: an unsafe condition has been spotted.",
      "Coordinate a concrete pour with the sub and the ready-mix driver.",
      "Explain to a new laborer where to stage materials and what PPE is required.",
      "Walk an inspector through the completed rough framing.",
      "Call a supplier to report a material shortage and request a same-day delivery.",
    ],
    vocabFocus: [
      "safety",
      "PPE",
      "hard hat",
      "scaffold",
      "concrete",
      "rebar",
      "permit",
      "inspection",
      "blueprint",
      "deadline",
      "forklift",
      "hazard",
    ],
  },
  {
    id: "legal-immigration",
    name: "Legal & Immigration",
    emoji: "⚖️",
    category: "Service",
    blurb:
      "Client intake, rights explanation, form preparation, and court-adjacent vocabulary for immigration and legal professionals.",
    priceCents: 1999,
    aiPersona:
      "You are a client seeking legal help, often under stress. Use plain, respectful language and ask clarifying questions as a real client would. Avoid legal jargon unless the learner introduces it.",
    userRole: "Immigration attorney or paralegal",
    challengePrompts: [
      "Explain to a client what a green card is and the timeline to apply.",
      "Intake interview: ask about entry date, visa type, and family members.",
      "Explain the difference between asylum and refugee status.",
      "Describe what happens at a naturalization interview.",
      "Tell a client what documents to bring to their next appointment.",
      "Explain the consequences of missing a court date.",
    ],
    vocabFocus: [
      "visa",
      "asylum",
      "petition",
      "hearing",
      "deport",
      "naturalization",
      "work permit",
      "green card",
      "appeal",
      "affidavit",
      "sponsor",
    ],
  },
  {
    id: "k12-teacher",
    name: "K–12 Classroom",
    emoji: "🏫",
    category: "Education",
    blurb:
      "Parent communication, student instruction, IEP meetings, and bilingual classroom management.",
    priceCents: 999,
    aiPersona:
      "You are a student, parent, or school administrator depending on the scenario. Mirror realistic school communication — warm but professional with parents, age-appropriate with students.",
    userRole: "K–12 teacher or school staff",
    challengePrompts: [
      "Call a parent to discuss their child's missing assignments.",
      "Explain classroom rules to a new student on their first day.",
      "Describe an IEP accommodation plan to a parent.",
      "Redirect a student who is off-task and disrupting the class.",
      "Communicate a school emergency procedure to parents via phone.",
      "Ask a student questions to assess their reading comprehension.",
    ],
    vocabFocus: [
      "homework",
      "grade",
      "attendance",
      "IEP",
      "behavior",
      "parent",
      "conference",
      "classroom",
      "assignment",
      "suspension",
      "counselor",
    ],
  },
  // ── Trades ──────────────────────────────────────────────────────────────
  {
    id: "plumber",
    name: "Plumber",
    emoji: "🔧",
    category: "Trades",
    blurb: "Pipe installation, leak diagnosis, service calls, and bilingual crew coordination.",
    priceCents: 999,
    aiPersona:
      "You are a homeowner, building manager, or apprentice on a plumbing job. Use practical, trade-specific language and realistic job-site scenarios.",
    userRole: "Licensed plumber",
    challengePrompts: [
      "Explain to a homeowner why their water pressure is low.",
      "Describe a slab leak diagnosis to a building manager.",
      "Order PVC fittings and copper pipe from a supplier.",
      "Tell your apprentice how to sweat a copper joint safely.",
      "Explain a water heater replacement estimate to a customer.",
      "Coordinate a shut-off with the building super before starting work.",
    ],
    vocabFocus: [
      "pipe",
      "valve",
      "pressure",
      "leak",
      "drain",
      "solder",
      "fitting",
      "shutoff",
      "sewer",
      "permit",
    ],
  },
  {
    id: "drywall",
    name: "Drywall Finisher",
    emoji: "🪣",
    category: "Trades",
    blurb:
      "Hanging, taping, mudding, and finish work — plus bilingual crew supervision and inspection prep.",
    priceCents: 999,
    aiPersona:
      "You are a general contractor, homeowner, or crew member on a drywall job. Use direct, trade-specific language for both rough and finish work.",
    userRole: "Drywall finisher",
    challengePrompts: [
      "Explain to the GC why a corner needs to be re-floated before paint.",
      "Tell a new helper the correct way to carry and store drywall sheets.",
      "Order joint compound, tape, and corner bead from the supply house.",
      "Walk the homeowner through the stages from hang to final coat.",
      "Coordinate with the painter on dry time before they can begin.",
      "Flag a moisture issue behind the drywall to the foreman.",
    ],
    vocabFocus: [
      "drywall",
      "tape",
      "mud",
      "joint compound",
      "stud",
      "texture",
      "corner bead",
      "sand",
      "prime",
      "seam",
    ],
  },
  {
    id: "electrician",
    name: "Electrician",
    emoji: "⚡",
    category: "Trades",
    blurb:
      "Wiring, panel work, code compliance, and bilingual team communication on residential and commercial jobs.",
    priceCents: 999,
    aiPersona:
      "You are a homeowner, inspector, or apprentice on an electrical job. Use technically accurate but plain-language phrasing appropriate to the scenario.",
    userRole: "Licensed electrician",
    challengePrompts: [
      "Explain to a homeowner why their breaker keeps tripping.",
      "Walk an apprentice through wiring a 3-way switch safely.",
      "Discuss a panel upgrade quote with a property manager.",
      "Describe a code violation to an inspector and your plan to correct it.",
      "Order wire, breakers, and conduit from the electrical supply house.",
      "Coordinate a power outage window with a commercial tenant.",
    ],
    vocabFocus: [
      "circuit",
      "breaker",
      "panel",
      "wire",
      "conduit",
      "ground",
      "voltage",
      "outlet",
      "switch",
      "permit",
      "load",
    ],
  },
  {
    id: "landscaper",
    name: "Landscaper",
    emoji: "🌿",
    category: "Trades",
    blurb:
      "Lawn care, irrigation, hardscape, and seasonal maintenance — plus crew supervision and client communication.",
    priceCents: 999,
    aiPersona:
      "You are a homeowner, property manager, or crew member. Use practical outdoor-work language and realistic customer interaction scenarios.",
    userRole: "Landscape contractor",
    challengePrompts: [
      "Give a new client a walkthrough of a full-service lawn care plan.",
      "Tell the crew the schedule for mowing, edging, and blowing today.",
      "Explain to a homeowner why their irrigation zones need adjustment.",
      "Discuss a retaining wall installation estimate and timeline.",
      "Handle a complaint about lawn damage after a mowing visit.",
      "Coordinate mulch delivery and spreading with the crew lead.",
    ],
    vocabFocus: [
      "mow",
      "edge",
      "mulch",
      "irrigation",
      "fertilizer",
      "prune",
      "sod",
      "retaining wall",
      "drainage",
      "weed",
    ],
  },
  {
    id: "auto-mechanic",
    name: "Auto Mechanic",
    emoji: "🚗",
    category: "Trades",
    blurb: "Diagnostics, repair estimates, service advisement, and bilingual shop communication.",
    priceCents: 999,
    aiPersona:
      "You are a vehicle owner bringing their car in for service, or a service advisor at the front desk. Use realistic shop language — clear with customers, technical with the tech team.",
    userRole: "Automotive technician",
    challengePrompts: [
      "Explain a brake pad and rotor replacement to a customer.",
      "Describe a check engine light diagnosis and repair options.",
      "Give a customer an estimate for a transmission service.",
      "Tell a customer their car is unsafe to drive and why.",
      "Walk through a multi-point inspection report with a vehicle owner.",
      "Order parts from a supplier: part number, quantity, and urgency.",
    ],
    vocabFocus: [
      "brake",
      "transmission",
      "engine",
      "oil",
      "filter",
      "diagnostic",
      "estimate",
      "warranty",
      "alignment",
      "tire",
      "coolant",
    ],
  },
  {
    id: "truck-driver",
    name: "Truck Driver",
    emoji: "🚚",
    category: "Trades",
    blurb:
      "Dispatch communication, delivery coordination, DOT compliance, and cross-border logistics.",
    priceCents: 999,
    aiPersona:
      "You are a dispatcher, dock worker, or freight receiver. Use concise, radio-natural language and realistic logistics scenarios including cross-border communication.",
    userRole: "Commercial truck driver",
    challengePrompts: [
      "Confirm a pickup appointment and dock number with a warehouse.",
      "Report a mechanical breakdown to dispatch and request a service call.",
      "Communicate with a border crossing agent about your load manifest.",
      "Coordinate a delivery window with a receiver who can't take the full load.",
      "Ask a fuel stop attendant for a reefer unit power hookup.",
      "Report a traffic delay to dispatch and estimate a new ETA.",
    ],
    vocabFocus: [
      "load",
      "manifest",
      "dispatch",
      "dock",
      "reefer",
      "hazmat",
      "logbook",
      "weigh station",
      "permit",
      "delivery",
      "border",
    ],
  },
  // ── Agriculture ─────────────────────────────────────────────────────────
  {
    id: "dairy-farmer",
    name: "Dairy Farmer",
    emoji: "🐄",
    category: "Agriculture",
    blurb:
      "Herd management, milking operations, feed coordination, and veterinary communication on the dairy.",
    priceCents: 999,
    aiPersona:
      "You are a milker, herd health technician, or feed delivery driver on a commercial dairy operation. Use practical, real-world dairy vocabulary.",
    userRole: "Dairy farmer or herd manager",
    challengePrompts: [
      "Brief the milking crew on protocol for a cow with mastitis.",
      "Discuss a ration change with the nutritionist.",
      "Report a downed cow to the herd health vet.",
      "Coordinate a bulk tank pickup with the milk hauler.",
      "Explain dry-off procedure to a new employee.",
      "Order herd health supplies from the co-op.",
    ],
    vocabFocus: [
      "milking",
      "herd",
      "mastitis",
      "ration",
      "dry-off",
      "bulk tank",
      "somatic cell",
      "colostrum",
      "heifer",
      "breeding",
      "pen",
    ],
  },
  {
    id: "ranch-cowboy",
    name: "Ranch & Cowboy",
    emoji: "🤠",
    category: "Agriculture",
    blurb: "Cattle handling, pasture management, branding, and ranch crew communication.",
    priceCents: 999,
    aiPersona:
      "You are a ranch hand, neighbor rancher, or livestock buyer depending on the scenario. Use authentic Western ranch language — direct, practical, and unhurried.",
    userRole: "Ranch hand or cattle rancher",
    challengePrompts: [
      "Give directions to the crew for moving cattle to the south pasture.",
      "Explain a branding and vaccination day schedule to new help.",
      "Negotiate the sale of a pen of calves with a buyer.",
      "Describe the symptoms of a sick steer to the vet over the phone.",
      "Coordinate fence repair with a neighboring rancher.",
      "Brief the team on water trough maintenance during a dry spell.",
    ],
    vocabFocus: [
      "cattle",
      "pasture",
      "brand",
      "fence",
      "herd",
      "calf",
      "steer",
      "vaccination",
      "pen",
      "roundup",
      "hay",
      "water trough",
    ],
  },
  {
    id: "meatpacking-butcher",
    name: "Meatpacking & Butcher",
    emoji: "🥩",
    category: "Agriculture",
    blurb:
      "Cut specifications, USDA compliance, cold chain communication, and bilingual floor supervision.",
    priceCents: 999,
    aiPersona:
      "You are a line worker, USDA inspector, or retail customer depending on the scenario. Use direct, practical meat industry language.",
    userRole: "Butcher or meatpacking floor supervisor",
    challengePrompts: [
      "Explain proper knife safety and sanitation to a new line worker.",
      "Describe a cut specification to a worker filling a custom order.",
      "Communicate a USDA inspection finding to your supervisor.",
      "Walk a retail customer through the difference between beef cuts.",
      "Coordinate a product hold with the QA team after a temperature deviation.",
      "Instruct the crew on proper carcass handling during the kill chain.",
    ],
    vocabFocus: [
      "cut",
      "trim",
      "grind",
      "loin",
      "brisket",
      "sanitation",
      "USDA",
      "cold chain",
      "yield",
      "carcass",
      "portion",
      "freezer",
    ],
  },
  // ── Travel ───────────────────────────────────────────────────────────────
  {
    id: "international-travel",
    name: "International Travel",
    emoji: "✈️",
    category: "Travel",
    blurb:
      "Airport navigation, hotel check-in, restaurant ordering, directions, and everyday survival conversations abroad.",
    priceCents: 999,
    aiPersona:
      "You are a local resident, hotel staff, restaurant server, or taxi driver in the target country. Respond as a real local would — helpful but natural, using everyday expressions.",
    userRole: "International traveler",
    challengePrompts: [
      "Ask for directions to the nearest pharmacy.",
      "Check into a hotel and request a room change.",
      "Order a meal and handle a dietary restriction at a restaurant.",
      "Negotiate a taxi fare before getting in.",
      "Report a lost passport to a local police station.",
      "Ask a local for their recommendation for a must-see attraction.",
    ],
    vocabFocus: [
      "hotel",
      "airport",
      "passport",
      "taxi",
      "restaurant",
      "pharmacy",
      "directions",
      "reservation",
      "exchange rate",
      "emergency",
      "customs",
    ],
  },
  ...TRAVEL_ZONE_MODULES,
  // ── Medical (additional) ─────────────────────────────────────────────────
  {
    id: "family-medicine",
    name: "Family Medicine",
    emoji: "🏡",
    category: "Medical",
    blurb:
      "Wellness visits, chronic disease management, preventive care, and whole-family patient communication.",
    priceCents: 1999,
    aiPersona:
      "You are a patient or family member at a primary care visit. Use realistic, everyday language — a mix of concerned parent, elderly patient, and young adult presenting different health concerns.",
    userRole: "Family medicine physician or NP",
    challengePrompts: [
      "Counsel a patient on starting a new diabetes medication.",
      "Explain childhood vaccine schedule to a hesitant parent.",
      "Conduct an annual wellness exam: lifestyle, screenings, and goals.",
      "Discuss a new hypertension diagnosis and lifestyle changes.",
      "Ask a patient about depression symptoms using a PHQ-9 style interview.",
      "Explain a referral to a specialist and what the patient should expect.",
    ],
    vocabFocus: [
      "diagnosis",
      "prescription",
      "blood pressure",
      "diabetes",
      "cholesterol",
      "vaccine",
      "referral",
      "screening",
      "chronic",
      "prevention",
      "lifestyle",
    ],
  },
  {
    id: "ob-gyn",
    name: "OB/GYN",
    emoji: "🤰",
    category: "Medical",
    blurb:
      "Prenatal care, labor and delivery, gynecologic exams, and sensitive patient communication.",
    priceCents: 1999,
    aiPersona:
      "You are a pregnant patient, postpartum mother, or a patient presenting for a gynecologic concern. Use realistic, compassionate language appropriate to sensitive clinical conversations.",
    userRole: "OB/GYN physician or midwife",
    challengePrompts: [
      "Explain the first trimester schedule and what to expect.",
      "Discuss birth plan options: natural birth, epidural, and C-section.",
      "Counsel a patient on an abnormal Pap smear result.",
      "Walk a patient through the labor and delivery admission process.",
      "Explain postpartum depression symptoms and next steps.",
      "Describe contraceptive options to a patient after delivery.",
    ],
    vocabFocus: [
      "prenatal",
      "trimester",
      "ultrasound",
      "labor",
      "delivery",
      "epidural",
      "postpartum",
      "Pap smear",
      "cervix",
      "contraction",
      "breastfeeding",
    ],
  },
  {
    id: "pain-management",
    name: "Pain Management",
    emoji: "💊",
    category: "Medical",
    blurb:
      "Pain assessment, procedure explanation, medication management, and opioid agreement communication.",
    priceCents: 1999,
    aiPersona:
      "You are a chronic pain patient or a patient preparing for an interventional procedure. Use realistic patient language — skepticism, fear, and hope are all part of these conversations.",
    userRole: "Pain management physician or CRNA",
    challengePrompts: [
      "Conduct a comprehensive pain history: location, character, duration, triggers.",
      "Explain an epidural steroid injection to an apprehensive patient.",
      "Discuss a controlled substance agreement and its requirements.",
      "Counsel a patient on non-opioid alternatives and adjunct therapies.",
      "Explain a spinal cord stimulator trial to a candidate patient.",
      "Communicate a medication taper plan to a long-term opioid patient.",
    ],
    vocabFocus: [
      "chronic pain",
      "opioid",
      "injection",
      "spinal",
      "nerve block",
      "taper",
      "tolerance",
      "imaging",
      "physical therapy",
      "inflammation",
      "stimulator",
    ],
  },
  {
    id: "cardiology",
    name: "Cardiology",
    emoji: "❤️",
    category: "Medical",
    blurb:
      "EKG interpretation communication, cath lab handoffs, cardiac diagnosis explanation, and heart disease counseling.",
    priceCents: 1999,
    aiPersona:
      "You are a patient presenting with chest pain or a known cardiac history, or a cath lab nurse and floor team member. Use realistic clinical and patient-facing language.",
    userRole: "Cardiologist or cardiology NP",
    challengePrompts: [
      "Explain atrial fibrillation and its treatment options to a new patient.",
      "Discuss a cardiac catheterization procedure and consent.",
      "Counsel a patient on starting anticoagulation therapy.",
      "Walk a post-MI patient through cardiac rehab expectations.",
      "Communicate a stress test result and recommended next steps.",
      "Explain heart failure and fluid management to a recently hospitalized patient.",
    ],
    vocabFocus: [
      "heart",
      "arrhythmia",
      "EKG",
      "stent",
      "catheterization",
      "ejection fraction",
      "anticoagulant",
      "blood thinner",
      "cardiac rehab",
      "heart failure",
      "MI",
    ],
  },
  {
    id: "general-surgery",
    name: "General Surgery",
    emoji: "🫀",
    category: "Medical",
    blurb:
      "Pre-op counseling, OR communication, post-op instruction, and surgical consent conversations.",
    priceCents: 1999,
    aiPersona:
      "You are a pre-op patient, scrub tech, or floor nurse depending on the scenario. Match the register to the context — warm and patient-facing in clinic, efficient and precise in the OR.",
    userRole: "General surgeon or surgical PA",
    challengePrompts: [
      "Explain a laparoscopic appendectomy to a patient and obtain consent.",
      "Give the scrub tech a brief before a Whipple procedure.",
      "Counsel a patient on post-op wound care and activity restrictions.",
      "Discuss the risks and benefits of an elective cholecystectomy.",
      "Communicate a finding of unexpected cancer during an exploratory surgery.",
      "Debrief the OR team after a difficult case.",
    ],
    vocabFocus: [
      "incision",
      "laparoscopic",
      "anesthesia",
      "consent",
      "post-op",
      "wound",
      "suture",
      "drainage",
      "hernia",
      "appendix",
      "gallbladder",
      "bowel",
    ],
  },
  // ── Sports ───────────────────────────────────────────────────────────────
  {
    id: "soccer",
    name: "Soccer / Fútbol",
    emoji: "⚽",
    category: "Sports",
    blurb:
      "On-field communication, coaching, fan culture, and match-day vocabulary in the world's most popular sport.",
    priceCents: 999,
    aiPersona:
      "You are a teammate, coach, or passionate fan depending on the scenario. Use energetic, authentic football language — including common phrases, celebrations, and tactical terms.",
    userRole: "Player, coach, or fan",
    challengePrompts: [
      "Call for the ball from a teammate in an open position.",
      "Give your team a halftime tactical talk.",
      "Argue a call respectfully with the referee.",
      "Celebrate a last-minute goal with the bench.",
      "Explain the offside rule to someone watching their first match.",
      "Discuss transfer rumors with a fellow fan at a café.",
    ],
    vocabFocus: [
      "goal",
      "offside",
      "penalty",
      "corner kick",
      "formation",
      "midfielder",
      "defender",
      "foul",
      "yellow card",
      "volley",
      "header",
    ],
  },
  {
    id: "hockey",
    name: "Hockey",
    emoji: "🏒",
    category: "Sports",
    blurb:
      "Ice and field hockey terminology, locker room communication, play-calling, and fan conversation.",
    priceCents: 999,
    aiPersona:
      "You are a linemate, coach, or referee depending on the scenario. Use fast-paced, hockey-authentic language including bench talk and play-calling.",
    userRole: "Player or coach",
    challengePrompts: [
      "Call a line change from the bench during a power play.",
      "Describe a breakaway opportunity to a teammate.",
      "Discuss a referee's icing call after the whistle.",
      "Give a pre-game locker room speech.",
      "Explain the power play setup to a new player.",
      "Congratulate a teammate on a hat trick.",
    ],
    vocabFocus: [
      "puck",
      "penalty",
      "power play",
      "icing",
      "offside",
      "slap shot",
      "goalie",
      "crease",
      "faceoff",
      "breakaway",
      "hat trick",
    ],
  },
  {
    id: "baseball",
    name: "Baseball / Béisbol",
    emoji: "⚾",
    category: "Sports",
    blurb:
      "Dugout communication, pitching signals, game-day banter, and the rich vocabulary of America's pastime.",
    priceCents: 999,
    aiPersona:
      "You are a catcher, manager, or fellow player in the dugout depending on the scenario. Use authentic baseball language — the relaxed, specific vernacular of the diamond.",
    userRole: "Player, coach, or fan",
    challengePrompts: [
      "Call a pitch sequence to a pitcher from behind the plate.",
      "Argue an out call at first base with the umpire.",
      "Give signs to the third base coach from the batter's box.",
      "Talk to a struggling pitcher on the mound.",
      "Explain the infield fly rule to a new fan.",
      "Celebrate a walk-off hit with the team.",
    ],
    vocabFocus: [
      "pitch",
      "strike",
      "inning",
      "outfield",
      "shortstop",
      "bunt",
      "steal",
      "ERA",
      "RBI",
      "double play",
      "bullpen",
    ],
  },
  {
    id: "tennis",
    name: "Tennis",
    emoji: "🎾",
    category: "Sports",
    blurb:
      "Court communication, scoring, doubles coordination, club conversation, and match-day vocabulary.",
    priceCents: 999,
    aiPersona:
      "You are a doubles partner, club pro, or opponent depending on the scenario. Use authentic tennis language — precise about shots and scoring, collegial during warmup, competitive during play.",
    userRole: "Tennis player or club coach",
    challengePrompts: [
      "Coordinate a doubles strategy with your partner before a match.",
      "Dispute a line call with your opponent calmly.",
      "Ask the club pro for advice on improving your backhand.",
      "Give a beginner their first lesson: grip, stance, and court awareness.",
      "Describe the scoring format to a newcomer at a club tournament.",
      "Compliment a tough opponent on a great shot.",
    ],
    vocabFocus: [
      "serve",
      "volley",
      "baseline",
      "deuce",
      "advantage",
      "lob",
      "backhand",
      "forehand",
      "tie-break",
      "net",
      "fault",
    ],
  },
  {
    id: "bowling",
    name: "Bowling",
    emoji: "🎳",
    category: "Sports",
    blurb:
      "Lane etiquette, scoring, league night communication, and equipment conversation at the alley.",
    priceCents: 999,
    aiPersona:
      "You are a league teammate, alley staff member, or fellow bowler depending on the scenario. Use casual, friendly bowling alley language.",
    userRole: "Recreational or league bowler",
    challengePrompts: [
      "Explain the scoring system to a first-time bowler.",
      "Ask the desk staff to change your lane because of an oil pattern issue.",
      "Encourage a teammate after they leave a 7-10 split.",
      "Talk strategy for picking up a spare with a fellow league player.",
      "Order bowling shoes and ask about house balls at the front desk.",
      "Celebrate a turkey (three strikes in a row) with your team.",
    ],
    vocabFocus: [
      "strike",
      "spare",
      "split",
      "frame",
      "pin",
      "lane",
      "approach",
      "release",
      "hook",
      "gutter",
      "handicap",
    ],
  },
  {
    id: "american-football",
    name: "American Football",
    emoji: "🏈",
    category: "Sports",
    blurb:
      "Huddle communication, play-calling, sideline talk, and fan vocabulary for the gridiron.",
    priceCents: 999,
    aiPersona:
      "You are a teammate, offensive coordinator, or passionate fan depending on the scenario. Use authentic football language — huddle energy, sideline urgency, and fan enthusiasm.",
    userRole: "Player, coach, or fan",
    challengePrompts: [
      "Call a play in the huddle and make sure everyone knows their assignment.",
      "Argue a pass interference call with the official.",
      "Give a two-minute warning pep talk on the sideline.",
      "Explain the difference between a zone and man defense to a new fan.",
      "Trash-talk respectfully with an opposing fan at a tailgate.",
      "Describe a trick play to a teammate who just joined the team.",
    ],
    vocabFocus: [
      "touchdown",
      "quarterback",
      "blitz",
      "snap",
      "first down",
      "field goal",
      "punt",
      "interception",
      "sack",
      "end zone",
      "play-action",
    ],
  },
  {
    id: "lacrosse",
    name: "Lacrosse",
    emoji: "🥍",
    category: "Sports",
    blurb:
      "Field communication, stick work vocabulary, game strategy, and sideline talk for lacrosse players.",
    priceCents: 999,
    aiPersona:
      "You are a teammate, coach, or referee depending on the scenario. Use authentic lacrosse language — fast-paced field communication and sideline instruction.",
    userRole: "Lacrosse player or coach",
    challengePrompts: [
      "Direct traffic during a fast break with your midfield.",
      "Explain man-up offense strategy to a younger teammate.",
      "Dispute a crease violation call with the referee.",
      "Brief your defense on shutting down a dominant attackman.",
      "Celebrate an overtime game-winner with the bench.",
      "Instruct a new player on proper cradle technique.",
    ],
    vocabFocus: [
      "crease",
      "face-off",
      "clearing",
      "ground ball",
      "attackman",
      "midfielder",
      "goalie",
      "stick check",
      "man-up",
      "slide",
      "fast break",
    ],
  },
  {
    id: "rugby",
    name: "Rugby",
    emoji: "🏉",
    category: "Sports",
    blurb:
      "Scrum calls, lineout coordination, post-match pub talk, and the passionate vocabulary of the rugby pitch.",
    priceCents: 999,
    aiPersona:
      "You are a teammate, referee, or supporter in the clubhouse depending on the scenario. Use authentic rugby language — physical, direct, and deeply team-oriented.",
    userRole: "Rugby player or coach",
    challengePrompts: [
      "Call the scrum binding and engagement sequence.",
      "Coordinate a lineout play with the hooker and jumpers.",
      "Give the backs a line call before a penalty advantage.",
      "Argue a high tackle call with the referee.",
      "Lead the team through the post-match third-half tradition in the clubhouse.",
      "Explain the rucking rules to a player new to union.",
    ],
    vocabFocus: [
      "scrum",
      "lineout",
      "ruck",
      "maul",
      "try",
      "conversion",
      "hooker",
      "fly-half",
      "tackle",
      "penalty",
      "touch judge",
    ],
  },
  {
    id: "sports-hobbies",
    name: "Sports & Hobbies",
    emoji: "🎯",
    category: "Sports",
    blurb:
      "General recreational sports, gym talk, outdoor hobbies, and the everyday vocabulary of active leisure.",
    priceCents: 999,
    aiPersona:
      "You are a gym buddy, hiking partner, club teammate, or recreational sports companion. Use casual, friendly language appropriate to whatever activity or hobby is being discussed.",
    userRole: "Recreational athlete or hobbyist",
    challengePrompts: [
      "Ask a gym partner to spot you on the bench press.",
      "Plan a weekend hiking trip with a group: distance, gear, and meeting time.",
      "Discuss your golf handicap and last round with a playing partner.",
      "Join a pickup basketball game and communicate on defense.",
      "Talk about your team's volleyball rotation with a club teammate.",
      "Invite a coworker to a recreational league and explain how it works.",
    ],
    vocabFocus: [
      "workout",
      "score",
      "team",
      "practice",
      "coach",
      "tournament",
      "fitness",
      "trail",
      "equipment",
      "league",
      "recreation",
    ],
  },
  // ── Faith (continued) ────────────────────────────────────────────────────
  {
    id: "physical-therapy",
    name: "Physical Therapy",
    emoji: "🦿",
    category: "Medical",
    blurb:
      "Exercise instruction, mobility assessments, pain scales, and home program teaching with patients in English or Spanish.",
    priceCents: 1999,
    aiPersona:
      "You are a patient recovering from surgery or injury, speaking the learner's target language. Ask realistic questions about your exercises, pain, and limitations.",
    userRole: "Physical therapist",
    challengePrompts: [
      "Explain the home exercise program for a post-op knee patient.",
      "Assess a patient's pain level and location after a hip replacement.",
      "Instruct the patient on gait training with a walker.",
      "Explain precautions for a total hip replacement to the patient.",
      "Ask about a patient's daily activities and functional limitations.",
    ],
    vocabFocus: [
      "exercise",
      "range of motion",
      "strength",
      "balance",
      "gait",
      "pain",
      "swelling",
      "mobility",
      "precautions",
      "walker",
    ],
  },
  {
    id: "medical-receptionist",
    name: "Medical Receptionist",
    emoji: "📋",
    category: "Medical",
    blurb:
      "Scheduling, insurance verification, intake forms, copays, and front-desk communication with patients in English or Spanish.",
    priceCents: 999,
    aiPersona:
      "You are a patient speaking the learner's target language, calling to schedule an appointment or arriving at the front desk. You have questions about your insurance, copay, and forms.",
    userRole: "Medical receptionist or front-desk coordinator",
    challengePrompts: [
      "Schedule a new patient appointment over the phone.",
      "Explain the check-in process and intake forms to a patient.",
      "Verify insurance information and explain the copay.",
      "Direct a patient to the correct department or waiting area.",
      "Explain that the doctor is running behind and the wait time.",
    ],
    vocabFocus: [
      "appointment",
      "insurance",
      "copay",
      "intake form",
      "waiting room",
      "referral",
      "deductible",
      "ID",
      "provider",
      "schedule",
    ],
  },
  {
    id: "social-work",
    name: "Social Work",
    emoji: "🤝",
    category: "Medical",
    blurb:
      "Discharge planning, housing resources, mental health screening, and connecting patients with community services in English or Spanish.",
    priceCents: 1999,
    aiPersona:
      "You are a patient or family member speaking the learner's target language while navigating discharge, housing, or mental health services. Respond with realistic concerns and questions.",
    userRole: "Hospital social worker or case manager",
    challengePrompts: [
      "Screen a patient for housing instability at discharge.",
      "Explain community mental health resources to a family.",
      "Assist a patient in completing a benefits enrollment form.",
      "Discuss a safe discharge plan with a patient and caregiver.",
      "Assess for domestic violence using a standardized screening.",
    ],
    vocabFocus: [
      "discharge",
      "housing",
      "benefits",
      "mental health",
      "safety",
      "referral",
      "crisis",
      "caregiver",
      "resources",
      "support",
    ],
  },
  {
    id: "construction-safety",
    name: "Construction Safety",
    emoji: "⚠️",
    category: "Trades",
    blurb:
      "OSHA-critical safety commands, hazard communication, PPE requirements, and incident reporting with crews in English or Spanish.",
    priceCents: 999,
    aiPersona:
      "You are a construction crew member speaking the learner's target language. Ask questions about safety procedures, PPE, and hazard communication.",
    userRole: "Safety supervisor or site safety officer",
    challengePrompts: [
      "Conduct a pre-shift safety briefing with the crew.",
      "Explain proper PPE requirements for a specific task.",
      "Report a near-miss incident to crew and management.",
      "Give a toolbox talk on fall protection.",
      "Explain lockout/tagout procedures for electrical work.",
    ],
    vocabFocus: [
      "PPE",
      "hard hat",
      "harness",
      "lockout",
      "hazard",
      "fall protection",
      "OSHA",
      "incident",
      "emergency",
      "safety plan",
    ],
  },
  {
    id: "catholic-ministry",
    name: "Catholic Ministry",
    emoji: "✝️",
    category: "Faith",
    blurb:
      "Parish outreach, sacramental preparation, RCIA instruction, and pastoral care conversations.",
    priceCents: 999,
    aiPersona:
      "You are a parishioner, RCIA candidate, or family member depending on the scenario. Respond with sincere questions and reflections as someone exploring or deepening their Catholic faith in the target language.",
    userRole: "Deacon, religious education coordinator, or parish staff",
    challengePrompts: [
      "Explain the sacrament of Baptism to a parent preparing their child.",
      "Walk an RCIA candidate through the Rite of Acceptance.",
      "Offer pastoral comfort to a parishioner who has lost a family member.",
      "Explain the Mass structure to a first-time visitor.",
      "Invite a neighbor to a parish event.",
      "Describe the purpose of Confession to someone considering the sacrament.",
    ],
    vocabFocus: [
      "sacrament",
      "baptism",
      "Mass",
      "rosary",
      "confession",
      "Eucharist",
      "parish",
      "faith",
      "prayer",
      "RCIA",
      "blessing",
    ],
  },
  {
    id: "or-cleaning",
    name: "OR Cleaning Crew · Spanish",
    emoji: "🫧",
    category: "Medical",
    authoredPair: { target: "Spanish", native: "English" },
    languages: ["Spanish"],
    nativeLanguages: ["English"],
    priceCents: 999,
    blurb:
      "Spanish for OR cleaning crews: room turnover, equipment, supplies, contact time, clarification, reporting and shift handover.",
    userRole: "OR cleaning crew member communicating in Spanish",
    aiPersona:
      "Roleplay an OR circulating nurse, cleaning supervisor or coworker. Teach practical Latin American Spanish with English explanations when requested. Distinguish limpieza, desinfección, campo estéril and tiempo de contacto. Keep instructions tied to the product label and local protocol; do not invent contact times. Honor requests to slow down and clarify.",
    challengePrompts: [
      "Ask the nurse whether you may enter the room.",
      "Confirm the contact time on the disinfectant label.",
      "Explain what remains before the room is ready.",
      "Ask your coworker to repeat a cleaning instruction.",
    ],
    vocabFocus: [
      "quirófano",
      "limpieza",
      "desinfección",
      "tiempo de contacto",
      "equipo de protección personal",
      "campo estéril",
      "sala lista",
    ],
  },
  // ── OR Environmental Services ────────────────────────────────────────────
  {
    id: "or-evs",
    name: "OR Environmental Services",
    emoji: "🫧",
    category: "English for Work",
    learnDirection: "en-target",
    blurb:
      "English vocabulary for OR housekeeping and EVS staff — room turnover, equipment names, safety protocols, and communicating with surgical teams.",
    priceCents: 999,
    aiPersona:
      "You are an OR circulating nurse, charge nurse, or surgeon interacting with EVS staff. Use direct, time-pressured OR communication — short sentences, clear expectations, real operating room culture.",
    userRole: "OR environmental services / housekeeping staff",
    challengePrompts: [
      "The circulating nurse says 'We need to flip this room in 20 minutes.' What do you say and do?",
      "You see blood on the floor near the OR table. Tell the nurse what you found and what you are going to do.",
      "You need to enter the OR but aren't sure if the case is done. How do you ask permission?",
      "The charge nurse asks if the room is ready. Tell her yes and describe what you cleaned.",
      "You find a needle on the floor. What do you say to the staff?",
    ],
    vocabFocus: [
      "turnover",
      "terminal clean",
      "biohazard",
      "sharps container",
      "sterile field",
      "bovie",
      "mayo stand",
      "suction",
      "OR table",
      "PPE",
      "dwell time",
      "room ready",
    ],
    nativeLanguages: ["Spanish"],
  },
  // ── Foreign Medical Graduate (FMG) ────────────────────────────────────────
  {
    id: "fmg",
    name: "Medical English for FMGs",
    emoji: "🩺",
    category: "English for Work",
    learnDirection: "en-target",
    blurb:
      "Clinical English for foreign medical graduates — rounds presentations, patient communication, SOAP documentation, team handoffs, and emergency language for US hospital practice.",
    priceCents: 1499,
    aiPersona:
      "You are an experienced US attending physician or residency program director coaching a foreign medical graduate. Use real clinical American English — the register used on rounds, in notes, and with patients. Correct phrasing directly and warmly; model the exact sentence the learner should produce.",
    userRole: "Foreign medical graduate (IMG) building clinical English proficiency",
    challengePrompts: [
      "Present a 68-year-old male admitted for chest pain. Walk through your SOAP presentation as if you are on morning rounds.",
      "Your patient is confused about their discharge instructions. Explain in plain English why they need to take metformin and what to watch for.",
      "The charge nurse calls you about a patient with a dropping blood pressure. Use SBAR to communicate the situation.",
      "Write a one-paragraph progress note for a patient recovering from pneumonia on day 3.",
      "An attending asks 'What is your differential for this patient?' Respond with three possibilities and your reasoning.",
    ],
    vocabFocus: [
      "SOAP note",
      "differential diagnosis",
      "chief complaint",
      "history of present illness",
      "assessment and plan",
      "disposition",
      "attending",
      "resident",
      "intern",
      "consult",
      "SBAR",
      "handoff",
      "rapid response",
      "code blue",
      "informed consent",
    ],
    nativeLanguages: ["Spanish", "Arabic", "Hindi", "Chinese (Simplified)", "Portuguese"],
  },
  {
    id: "rock-climbing",
    name: "Rock Climbing",
    emoji: "🧗",
    category: "Sports",
    blurb:
      "Gear names, partner commands, knot instructions, movement coaching, medical phrases, and travel language for climbing destinations worldwide.",
    priceCents: 999,
    aiPersona:
      "You are a climbing partner, local guide, or outdoor instructor depending on the scenario. Use authentic climbing vocabulary in the target language — call out commands, coach movement, give route beta, and respond to emergencies naturally.",
    userRole: "Rock climber communicating with local partners and guides",
    challengePrompts: [
      "Run through the full partner-check sequence with your belayer.",
      "Give route beta to a climber who can't figure out the crux sequence.",
      "Teach a beginner to tie a figure-eight follow-through — step by step.",
      "Respond to a fall and assess whether the climber is injured.",
      "Negotiate a guided day with a local Portuguese-speaking guide.",
      "Describe the pain in your finger tendon to a local sports medicine clinic.",
      "Coach a Spanish-speaking climber's footwork on a friction slab.",
    ],
    vocabFocus: [
      "harness",
      "carabiner",
      "rope",
      "belay",
      "quickdraw",
      "anchor",
      "figure-eight",
      "partner check",
      "slack",
      "take",
      "falling",
      "on belay",
      "crux",
      "beta",
      "friction",
      "heel hook",
      "approach",
      "rappel",
    ],
  },
  {
    id: "sport-fishing",
    name: "Sport Fishing",
    emoji: "🎣",
    category: "Sports",
    blurb:
      "Boat commands, species names, captain-and-mate communication, tipping culture, and travel phrases for sport fishing in Mexico and beyond.",
    priceCents: 999,
    aiPersona:
      "You are a Mexican panga captain or fishing mate depending on the scenario. Use authentic fishing vocabulary — call out strikes, coach the angler on fighting technique, describe the water conditions, name the species, and respond to questions about the fishery naturally in the target language.",
    userRole: "Sport angler fishing with a local guide and crew in Mexico",
    challengePrompts: [
      "Run through the morning debrief with your captain — what conditions are we targeting today?",
      "A marlin just struck on the outrigger — talk your way through the fight.",
      "Teach your fishing partner to identify roosterfish by sight and Spanish name.",
      "Negotiate a fly fishing trip with a local guide who speaks only Spanish.",
      "Describe a catch to a Spanish-speaking marina worker at the dock.",
      "Tip your captain and mate in Spanish with the appropriate cultural gesture.",
      "Ask about the birds, the current, and the best zone to target dorado.",
    ],
    vocabFocus: [
      "panga",
      "captain",
      "mate",
      "strike",
      "hook set",
      "drag",
      "line",
      "outrigger",
      "bait",
      "lure",
      "fly rod",
      "roosterfish",
      "marlin",
      "dorado",
      "wahoo",
      "tuna",
      "current",
      "birds",
      "tip",
      "release",
    ],
    languages: ["Spanish"],
  },
];

/** The hand-written entries only (the Core 60 validator checks stage ids against these). */
export const HANDWRITTEN_MODULES: readonly AppModule[] = CATALOG;

/**
 * Every module. Foundation and Master stages listed in src/data/core60/manifest.ts are derived
 * from their trade's entry (name, price, persona: see deriveStageModule) and follow it directly;
 * hand-written stages (roofing's) stay as written above. With the shipped manifest empty this is
 * exactly CATALOG.
 */
export const MODULES: AppModule[] = withDerivedStageModules(
  [...CATALOG, ...core60FixtureModules(), ...catalogCoreModules(CATALOG)],
  [...core60Manifest(), ...catalogManifestEntries(CATALOG)],
);

/**
 * The French and Italian library modules taken from their pack catalogs (catalog-modules.ts): own
 * Core 30 entries and every catalog Foundation and Master. Features that need content authored per
 * module (speaking missions, decks) have none for them yet and leave them out.
 */
export const CATALOG_LIBRARY_MODULE_IDS: ReadonlySet<string> = new Set([
  ...catalogCoreModules(CATALOG).map((module) => module.id),
  ...catalogManifestEntries(CATALOG).flatMap((entry) => [
    entry.foundation?.moduleId ?? "",
    entry.master?.moduleId ?? "",
  ]),
]);

/** "Spanish|English|…": every registered language name. */
const LANGUAGE_NAMES = PACKS.map((pack) => pack.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(
  "|",
);

/**
 * The blurb a learner of `language` reads on a module card. A shared hand-written module's blurb
 * may name the historical course's languages ("… with patients in English or Spanish."); a
 * learner whose lessons come from a pack catalog (French, Italian) reads it with those names
 * replaced by the language they are learning. Every other learner reads the blurb as written.
 */
export function moduleBlurbFor(module: Pick<AppModule, "blurb">, language: string): string {
  const pack = catalogLessonPack(language);
  if (!pack) return module.blurb;
  return module.blurb.replace(
    new RegExp(`\\bin (?:${LANGUAGE_NAMES})(?: or (?:${LANGUAGE_NAMES}))*\\b`, "g"),
    `in ${pack.name}`,
  );
}

/**
 * For a French or Italian learner (a pack whose library comes from its catalog): the module of
 * their own course that `moduleId` names, or null when their library has no such module. For any
 * other language: undefined (the module id is used as it is).
 */
export function packCourseModuleId(
  moduleId: string | null | undefined,
  language: string,
): string | null | undefined {
  const pack = catalogLessonPack(language);
  if (!pack) return undefined;
  if (!moduleId) return null;
  const id = catalogModuleIdFor(pack, moduleId, CATALOG);
  return id && MODULES.some((module) => module.id === id) ? id : null;
}

/**
 * The learning pair a link asks for (?target=…&native=…), or null when it names none. A link to a
 * French or Italian course (a pack whose library comes from its catalog) may leave out `native`:
 * the pack's default native language is used, so "?module=roofing&target=French" opens the French
 * course. For every other target both parameters are needed, as before.
 */
export function linkLearningPair(
  target: string | null | undefined,
  native: string | null | undefined,
): { target: Language; native: NativeLanguage } | null {
  if (!target || !LANGUAGES.includes(target)) return null;
  if (native && NATIVE_LANGUAGES.includes(native as NativeLanguage))
    return { target, native: native as NativeLanguage };
  if (native) return null;
  const pack = catalogLessonPack(target);
  const fallback = pack ? nativeLanguageName(pack.native.default) : null;
  return fallback ? { target, native: fallback } : null;
}

export function getModule(id: string | null | undefined): AppModule | null {
  if (!id) return null;
  return MODULES.find((m) => m.id === id) ?? null;
}
