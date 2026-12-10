import { useEffect, useRef, useState } from "react";
import { packFor } from "@/data/language-packs/registry";
import { speakingRequestHeaders } from "@/lib/speaking-client";
import type { usePracticeLifecycle } from "@/hooks/use-practice-lifecycle";

type Props = {
  text: string;
  language: string;
  nativeLanguage: string;
  level: string;
  actor: string | null;
  capture: ReturnType<typeof usePracticeLifecycle>["capture"];
};

/** Independent translation: never adds a request or reply to the conversation. */
export function ReplyTranslation({ text, language, nativeLanguage, level, actor, capture }: Props) {
  const [translation, setTranslation] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function toggle() {
    if (translation) return setOpen(!open);
    if (busy) return;
    const lease = capture();
    if (!lease.isCurrent()) return;
    const controller = new AbortController();
    request.current = controller;
    const release = lease.own(() => controller.abort());
    const current = () => lease.isCurrent() && !controller.signal.aborted;
    setBusy(true);
    setError(false);
    try {
      const headers = await speakingRequestHeaders(
        { userId: actor ?? "", isCurrent: current },
        controller.signal,
      );
      // The API accepts 2,000 characters per line and 6,000 per batch.
      // Translate every batch, including the end of a long partner reply.
      const chunks: string[] = [];
      let remaining = text;
      while (remaining.length) {
        let end = Math.min(remaining.length, 2000);
        if (end < remaining.length) {
          // Keep surrogate pairs intact and prefer a natural sentence/word boundary.
          const boundary = remaining.lastIndexOf(" ", end - 1);
          if (boundary > end / 2) end = boundary + 1;
          else if (/^[\uDC00-\uDFFF]$/.test(remaining[end])) end -= 1;
        }
        chunks.push(remaining.slice(0, end));
        remaining = remaining.slice(end);
      }
      const result: string[] = [];
      for (let start = 0; start < chunks.length; start += 3) {
        if (!current()) return;
        const lines = chunks
          .slice(start, start + 3)
          .map((text, i) => ({ id: `${start + i}`, text }));
        const response = await fetch("/api/speak", {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            mode: "translate",
            language,
            nativeLanguage,
            level,
            translationLines: lines,
          }),
        });
        if (!response.ok) throw new Error("Translation failed");
        const data = await response.json();
        for (const line of lines) {
          const translated = data.translations?.find(
            (item: { id: string }) => item.id === line.id,
          )?.translation;
          if (typeof translated !== "string" || !translated.trim())
            throw new Error("Incomplete translation");
          result.push(translated);
        }
      }
      if (current()) {
        setTranslation(result.join("\n\n"));
        setOpen(true);
      }
    } catch {
      if (current()) setError(true);
    } finally {
      release();
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-expanded={open}
        aria-label={`Translate partner reply into ${nativeLanguage}`}
        className="min-h-11 rounded-md border px-3 text-sm font-semibold disabled:opacity-60"
      >
        {busy ? "Translating…" : (packFor(nativeLanguage)?.code ?? nativeLanguage).toUpperCase()}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-sm">
          Translation could not load. Tap again to retry.
        </p>
      )}
      {open && (
        <p
          className="mt-2 whitespace-pre-wrap text-sm leading-relaxed"
          aria-label={`${nativeLanguage} translation`}
        >
          {translation}
        </p>
      )}
    </div>
  );
}
