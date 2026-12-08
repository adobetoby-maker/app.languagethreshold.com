import { useEffect, useState, type ReactNode } from "react";
const rows = ["áéíóúüñ", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
const initial = { index: 0, guesses: "" };
export const primary =
  "block w-full rounded-xl bg-[#e7bd68] px-4 py-3 text-center font-bold text-[#101923] disabled:opacity-40";

export function campaignHref(href: string) {
  const resource = new URL(href, "https://app.languagethreshold.com");
  const source = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  for (const name of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const value = source.get(name);
    if (value && value.length <= 160) resource.searchParams.set(name, value);
  }
  return href.startsWith("/") ? resource.pathname + resource.search : resource.href;
}

type GameRound = {
  es: string;
  en: string;
  answer: string;
  masked: string;
  title: string;
  number: number;
  count: number;
};
export function GuestWordQuiz({
  rounds,
  storageKey,
  series,
  completeTitle,
  finishButton,
  children,
}: {
  rounds: GameRound[];
  storageKey: string;
  series: string;
  completeTitle: string;
  finishButton: string;
  children: ReactNode;
}) {
  const [progress, setProgress] = useState(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (
        saved &&
        Number.isInteger(saved.index) &&
        saved.index >= 0 &&
        saved.index <= rounds.length &&
        typeof saved.guesses === "string" &&
        /^[a-záéíóúüñ]{0,7}$/.test(saved.guesses)
      )
        setProgress(saved);
    } catch {
      /* Storage is optional for guest play. */
    }
    setReady(true);
  }, [rounds, storageKey]);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(progress));
      } catch {
        /* Private browsing. */
      }
    }
  }, [ready, progress, storageKey]);
  const round = rounds[progress.index];
  const solved = !!round && progress.guesses.includes(round.answer);
  const misses = progress.guesses.length - Number(solved);
  const lost = misses >= 6;
  function guess(letter: string) {
    setProgress((p) => {
      const r = rounds[p.index];
      if (!r || p.guesses.includes(r.answer) || p.guesses.length >= 6 || p.guesses.includes(letter))
        return p;
      return { ...p, guesses: p.guesses + letter };
    });
  }
  useEffect(() => {
    if (!ready || !round) return;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        !e.repeat &&
        !e.altKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        key.length === 1 &&
        rows.some((r) => r.includes(key))
      )
        guess(key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, round]);
  return (
    <main className="min-h-dvh bg-[#09111a] px-3 py-3 text-[#f4f3ef] sm:py-10">
      <section className="mx-auto max-w-md">
        <header className="flex items-center gap-2 border-b border-white/15 pb-2 text-sm font-semibold">
          <img src="/favicon.svg" alt="" width="24" height="24" /> Language Threshold
        </header>
        <p className="mt-3 text-sm font-semibold text-[#e7bd68]">{series}</p>
        <h1 className="mt-1 font-display text-3xl">{round ? "Missing letter" : completeTitle}</h1>
        {round ? (
          <>
            <p className="mt-2 text-sm text-slate-300">{round.title}</p>
            <progress
              aria-label="Quiz progress"
              value={progress.index}
              max={rounds.length}
              className="my-2 block h-1 w-full accent-[#e7bd68]"
            />
            <p className="text-sm text-slate-300">
              Question {round.number} of {round.count}
            </p>
            <div
              aria-live="polite"
              className="mt-2 grid grid-cols-[minmax(0,1fr)_68px] items-center sm:block"
            >
              <h2 className="col-start-1 row-start-1 text-lg font-semibold">{round.en}</h2>
              <p className="col-start-1 row-start-2 my-2 break-words font-display text-3xl text-[#e7bd68]">
                {solved || lost ? round.es : round.masked}
              </p>
              <svg
                viewBox="0 0 160 100"
                width="140"
                height="87"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="col-start-2 row-span-2 row-start-1 h-auto w-full text-slate-400 sm:w-[140px]"
              >
                <path d="M10 95h100 M30 95V6h65v10" />
                {misses > 0 && <circle cx="95" cy="24" r="8" />}
                {misses > 1 && <path d="M95 32v31" />}
                {misses > 2 && <path d="m95 38-13 15" />}
                {misses > 3 && <path d="m95 38 13 15" />}
                {misses > 4 && <path d="m95 63-13 18" />}
                {misses > 5 && <path d="m95 63 13 18" />}
              </svg>
              <p className="col-span-2 my-2 text-sm">
                {solved
                  ? "Correct letter!"
                  : lost
                    ? `The missing letter is ${round.answer}. Try this word again.`
                    : `Guess the missing letter. ${6 - misses} tries left.`}
              </p>
            </div>
            <div role="group" aria-label="Spanish QWERTY keyboard" className="space-y-1">
              {rows.map((row, i) => (
                <div key={row} className="flex justify-center gap-0.5">
                  {Array.from(row, (letter) => (
                    <button
                      type="button"
                      key={letter}
                      className={`min-h-11 w-[9.4%] rounded-md font-semibold text-[#f6d48b] disabled:opacity-45 ${i === 0 ? "bg-[#302b22]" : "bg-[#1c2b39]"}`}
                      disabled={!ready || solved || lost || progress.guesses.includes(letter)}
                      onClick={() => guess(letter)}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3">
              {lost ? (
                <button
                  className={primary}
                  onClick={() => setProgress({ ...progress, guesses: "" })}
                >
                  Try again
                </button>
              ) : (
                <button
                  className={primary}
                  disabled={!ready || !solved}
                  onClick={() => setProgress({ index: progress.index + 1, guesses: "" })}
                >
                  {progress.index + 1 === rounds.length
                    ? finishButton
                    : round.number === round.count
                      ? "Next lesson"
                      : "Next word"}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-4">
            {children}
            <button className="w-full py-3 text-[#e7bd68]" onClick={() => setProgress(initial)}>
              Play again
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
