import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { dailyWordGame, mountainDay } from "@/lib/daily-word-game";
import { GuestWordQuiz, campaignHref, primary } from "@/components/games/GuestWordQuiz";
import { AuthProvider, useAuth } from "@/state/auth-state";
import { AuthModal } from "@/components/auth/AuthModal";
import { moduleLessonUrl } from "@/lib/learning-link";

export const Route = createFileRoute("/play/daily-words")({
  validateSearch: (s): { day?: string } => ({
    day: s.day === undefined ? undefined : String(s.day),
  }),
  loaderDeps: ({ search }) => ({ day: search.day }),
  loader: ({ deps }) => {
    const game = dailyWordGame(deps.day ?? mountainDay());
    if (!game) throw notFound();
    return {
      ...game,
      rounds: game.words.map(({ es, en }, i) => ({
        es,
        en,
        title: game.title + " · Lesson " + game.lesson,
        number: i + 1,
        count: game.words.length,
      })),
    };
  },
  head: ({ loaderData: g }) => ({
    meta: [
      { title: g ? g.title + " · Daily Spanish Word Game" : "Daily Spanish Word Game" },
      { property: "og:title", content: g?.title + " · Three Spanish words" },
      {
        name: "description",
        content: "Play Hangman with three words from today’s Language Threshold lesson.",
      },
    ],
  }),
  component: DailyWords,
});

function LessonChoice({ url }: { url: string }) {
  const { user, loading } = useAuth(),
    [join, setJoin] = useState(false);
  return user ? (
    <a className={primary} href={url}>
      Open the module
    </a>
  ) : (
    <>
      <button disabled={loading} className={primary} onClick={() => setJoin(true)}>
        Join for more free lessons
      </button>
      {join && <AuthModal open initialMode="signup" onOpenChange={setJoin} />}
    </>
  );
}
function DailyWords() {
  const g = Route.useLoaderData();
  return (
    <GuestWordQuiz
      key={g.day}
      rounds={g.rounds}
      series={`Daily Spanish · Game ${g.number}`}
      storageKey={"lt.daily-spanish.v1." + g.day}
      completeTitle="Game complete"
      finishButton="Finish game"
    >
      <p>You practiced three words from {g.title}.</p>
      <dl>
        {g.words.map((w) => (
          <div key={w.es} className="flex justify-between gap-3 border-b border-white/15 py-2">
            <dt>{w.es}</dt>
            <dd>{w.en}</dd>
          </div>
        ))}
      </dl>
      <a
        className="block rounded-xl border border-white/25 p-4"
        href={campaignHref("https://languagethreshold.com/free-downloads/")}
      >
        <strong className="text-[#e7bd68]">Get a free practice sheet by email</strong>
        <span className="block text-sm">Choose a printable. Weekly emails are optional.</span>
      </a>
      <AuthProvider>
        <LessonChoice
          url={moduleLessonUrl({
            moduleId: g.module,
            lesson: g.lesson,
            target: "Spanish",
            native: "English",
            way: "see",
          })}
        />
      </AuthProvider>
    </GuestWordQuiz>
  );
}
