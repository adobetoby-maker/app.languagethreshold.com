import { Volume2, X } from "lucide-react";
import { useSpeech } from "@/state/speech-state";
import { testVoices } from "@/lib/samoan-listening-test";
export function SamoanReview({
  sample = false,
  onRead,
}: {
  sample?: boolean;
  onRead?: () => void;
}) {
  const { samoanReview: review, speakSentence, playing, stop } = useSpeech();
  if (!review) return null;
  return (
    <div className="mx-auto flex max-w-lg flex-wrap items-center justify-center gap-2 px-2 py-1 text-sm">
      {onRead && review.status === "ready" && (
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-gold"
          onClick={playing ? stop : onRead}
        >
          <Volume2 size={18} aria-hidden /> {playing ? "Stop" : "Read aloud"}
        </button>
      )}
      <label className="flex items-center gap-2">
        Test voice
        <select
          aria-label="Samoan test voice"
          className="min-h-11 rounded-lg border border-border bg-card px-2 font-semibold text-gold"
          value={review.voice}
          onChange={(e) => {
            const choice = testVoices.find((v) => v === e.target.value);
            if (choice) review.select(choice);
          }}
        >
          {testVoices.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {review.status === "loading" ? (
        <span role="status">Loading audio…</span>
      ) : review.status === "error" ? (
        <button className="min-h-11 text-gold" onClick={review.retry}>
          Retry audio
        </button>
      ) : (
        sample && (
          <button
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-gold"
            onClick={() => (playing ? stop() : speakSentence("Talofa lava!", -1))}
          >
            <Volume2 size={18} aria-hidden /> {playing ? "Stop" : "Talofa lava!"}
          </button>
        )
      )}
      <button
        type="button"
        aria-label="End listening test"
        title="End listening test"
        className="grid h-11 w-11 place-items-center"
        onClick={review.close}
      >
        <X size={18} />
      </button>
      {(sample || onRead) && (
        <details className="w-full pb-1 text-center text-sm text-muted-foreground">
          <summary className="cursor-pointer text-foreground">
            New sentences use a voice download (about 42 MB)
          </summary>
          <p className="mt-1">
            This private test creates audio on your device. Replays use saved audio while it’s
            cached. Sign out to clear it. One voice has two pitch variations. Names may sound
            different.
          </p>
          <p className="mt-1">
            Adapted and compressed from{" "}
            <a
              className="underline"
              href="https://huggingface.co/facebook/mms-tts-smo"
              rel="noreferrer"
              target="_blank"
            >
              Meta MMS
            </a>{" "}
            ·{" "}
            <a
              className="underline"
              href="https://creativecommons.org/licenses/by-nc/4.0/"
              rel="noreferrer"
              target="_blank"
            >
              CC BY-NC 4.0
            </a>
          </p>
        </details>
      )}
    </div>
  );
}
