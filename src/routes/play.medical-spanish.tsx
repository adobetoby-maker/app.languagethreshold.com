import { createFileRoute } from "@tanstack/react-router";
import { GuestWordQuiz, campaignHref, primary } from "@/components/games/GuestWordQuiz";
import { useState } from "react";
import course from "@/data/core60/es/foundation-orthopedics.json";
import { AuthModal } from "@/components/auth/AuthModal";
import { AuthProvider, useAuth } from "@/state/auth-state";
import { medicalHangmanLessonUrl, medicalHangmanSection } from "@/lib/learning-link";

export const Route = createFileRoute("/play/medical-spanish")({
  validateSearch: (search): { lesson?: number } => ({
    lesson: medicalHangmanSection(search.lesson),
  }),
  loaderDeps: ({ search }) => ({ lesson: search.lesson }),
  loader: ({ deps }) => course.lessons.find((item) => item.n === deps.lesson)?.title ?? null,
  head: ({ loaderData, match }) => ({
    meta: [
      { title: "Medical Spanish Hangman · Language Threshold" },
      { property: "og:title", content: "Medical Spanish Hangman · Play the missing letter" },
      {
        property: "og:description",
        content: loaderData
          ? `Play a full Medical Spanish lesson: ${loaderData}. Start without an email.`
          : "The clue is the knee. Which letter completes la ro_illa? Play all ten Foundation lessons.",
      },
      {
        property: "og:url",
        content:
          "https://app.languagethreshold.com/play/medical-spanish" +
          (match.search.lesson ? `?lesson=${match.search.lesson}` : ""),
      },
      {
        property: "og:image",
        content: "https://app.languagethreshold.com/icons/medical-spanish-hangman.jpg",
      },
      {
        property: "og:image:alt",
        content: "The medical Spanish missing-letter game with a QWERTY keyboard",
      },
      {
        name: "twitter:image",
        content: "https://app.languagethreshold.com/icons/medical-spanish-hangman.jpg",
      },
      { name: "twitter:title", content: "Play Medical Spanish Hangman" },
      {
        name: "description",
        content:
          "Guess the missing letters in the ten Orthopedics Foundation lessons. Play the full quiz for free.",
      },
    ],
  }),
  component: MedicalSpanishGame,
});

const allRounds = course.lessons.flatMap((lesson) => {
  const words = [...lesson.words];
  // Lead with the two advertised puzzles, retaining every entry in the Foundation lesson.
  if (lesson.n === 1) words.push(...words.splice(0, 1));
  return words.map((word, index) => {
    const chars = Array.from(word.es.normalize("NFC"));
    const letters = chars.flatMap((c, i) => (/\p{L}/u.test(c) ? [i] : []));
    const blank = letters[Math.floor(letters.length / 2)];
    const answer = chars[blank].toLowerCase();
    chars[blank] = "_";
    return {
      ...word,
      masked: chars.join(""),
      answer,
      lesson: lesson.n,
      title: `Lesson ${lesson.n} of ${course.lessons.length} · ${lesson.title}`,
      number: index + 1,
      count: words.length,
    };
  });
});
const fullQuizKey = "lt.medical-hangman.foundation.v1";

function Finish({ lesson }: { lesson?: number }) {
  const { user, loading } = useAuth();
  const [join, setJoin] = useState(false);
  return (
    <>
      {user ? (
        <a className={primary} href={medicalHangmanLessonUrl(lesson)}>
          Open my free lessons
        </a>
      ) : (
        <button className={primary} disabled={loading} onClick={() => setJoin(true)}>
          Join for more free lessons
        </button>
      )}
      {join && <AuthModal initialMode="signup" open onOpenChange={setJoin} />}
    </>
  );
}

function MedicalSpanishGame() {
  const { lesson } = Route.useSearch();
  return <GuestQuiz key={lesson ?? "full"} lesson={lesson} />;
}

const sectionRounds = new Map(
  course.lessons.map(({ n }) => [n, allRounds.filter((r) => r.lesson === n)]),
);

function GuestQuiz({ lesson }: { lesson?: number }) {
  const rounds = (lesson && sectionRounds.get(lesson)) || allRounds;
  const storageKey = lesson ? `${fullQuizKey}.lesson-${lesson}` : fullQuizKey;
  return (
    <GuestWordQuiz
      rounds={rounds}
      storageKey={storageKey}
      series="Medical Spanish · Orthopedics"
      completeTitle={lesson ? "Lesson complete" : "Quiz complete"}
      finishButton={lesson ? "Finish lesson" : "Finish quiz"}
    >
      <p>
        {lesson
          ? `You finished all ${rounds.length} questions in “${course.lessons.find((item) => item.n === lesson)?.title}.”`
          : `You finished all ${rounds.length} words and phrases from the ten Orthopedics Foundation lessons.`}
      </p>
      <a
        className="block rounded-xl border border-white/25 p-4"
        href={campaignHref("https://medicalspanish.app/free-downloads/")}
      >
        <strong className="block text-[#e7bd68]">
          Email me a free Medical Spanish practice sheet
        </strong>
        <span className="mt-1 block text-sm">
          Choose a printable and enter your email. Weekly practice is optional.
        </span>
      </a>
      <AuthProvider>
        <Finish lesson={lesson} />
      </AuthProvider>
      {lesson && lesson < course.lessons.length && (
        <a
          className="block text-center font-semibold underline"
          href={campaignHref(`/play/medical-spanish?lesson=${lesson + 1}`)}
        >
          Play lesson {lesson + 1} without signing up
        </a>
      )}
    </GuestWordQuiz>
  );
}
