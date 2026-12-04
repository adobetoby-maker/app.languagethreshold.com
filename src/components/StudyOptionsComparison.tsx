import { ArrowRight, ExternalLink } from "lucide-react";

const studyOptions = [
  {
    name: "Duolingo",
    format: "Short, game-like lessons",
    details: "Practice reading, writing, listening, and speaking in bite-sized activities.",
    source: "https://en.duolingo.com/",
  },
  {
    name: "Pimsleur",
    format: "Guided audio courses",
    details:
      "Practice conversations in roughly 30-minute audio lessons. The mobile app offers hands-free driving mode and downloads for offline listening.",
    source: "https://www.pimsleur.com/pimsleur-faq/",
  },
  {
    name: "Rosetta Stone",
    format: "Immersion with pronunciation feedback",
    details:
      "Connect images, words, and audio through Dynamic Immersion. TruAccent gives feedback as you speak.",
    source: "https://www.rosettastone.com/our-method",
  },
  {
    name: "Babbel",
    format: "Short, topic-based courses",
    details:
      "Work through everyday dialogues, grammar, and review in lessons that typically take 10–15 minutes.",
    source: "https://support.babbel.com/hc/en-us/articles/205600448-Babbel-courses",
  },
] as const;

const thresholdPractice = [
  {
    name: "Structured lessons",
    details: "Build vocabulary and grammar through themed courses, then practice recalling it.",
  },
  {
    name: "Recorded listening",
    details: "Hear recorded words and phrases as you work through supported lessons.",
  },
  {
    name: "Conversation practice",
    details:
      "Role-play situations from everyday life and specialties such as construction and healthcare.",
  },
] as const;

export function StudyOptionsComparison() {
  return (
    <section
      id="compare-language-study-options"
      aria-labelledby="study-options-heading"
      className="mt-10 scroll-mt-6 border-t border-border pt-8"
    >
      <h2 id="study-options-heading" className="font-display text-2xl font-semibold sm:text-3xl">
        Compare language study options
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        See how each program helps you practice and choose the format that fits your day.
      </p>

      <article
        aria-labelledby="study-options-threshold"
        className="mt-5 rounded-2xl border border-gold/35 bg-card px-5 py-6 sm:p-7"
      >
        <h3 id="study-options-threshold" className="font-display text-xl font-semibold sm:text-2xl">
          Language Threshold
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Everyday language and vocabulary for the work you do.
        </p>

        <dl className="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-5">
          {thresholdPractice.map((practice) => (
            <div key={practice.name}>
              <dt className="text-sm font-semibold text-foreground">{practice.name}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {practice.details}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 rounded-xl border border-border bg-background/50 px-4 py-3">
          <p className="text-sm font-semibold">Speak audio preview</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            We’re testing 15-minute runs that repeat each Spanish phrase, leave time to answer
            aloud, and move automatically into the next block.
          </p>
        </div>

        <a
          href="/?module=foundation-spanish-basics&target=Spanish&native=English&tab=core30"
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-gold px-4 text-sm font-semibold text-midnight hover:opacity-90"
        >
          Explore Spanish Foundation <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </article>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {studyOptions.map((option) => (
          <li
            key={option.name}
            className="flex flex-col rounded-xl border border-border bg-card/40 p-4"
          >
            <h3 className="text-base font-semibold text-foreground">{option.name}</h3>
            <p className="mt-1 text-sm font-medium text-foreground">{option.format}</p>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
              {option.details}
            </p>
            <a
              href={option.source}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-11 w-fit items-center gap-2 text-sm text-foreground underline underline-offset-4 hover:decoration-gold"
            >
              {option.name} overview
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
