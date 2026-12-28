import { useEffect, useState } from "react";
import {
  savedTestVoice,
  loadTestVoice,
  endSamoaReview,
  clearTestVoice,
  samoaReviewEnabled,
  type TestVoice,
} from "@/lib/samoan-listening-test";

export function useSamoanReview(locale: string, stop: () => void) {
  const [voice, setVoice] = useState<TestVoice | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (locale === "sm-AS" && samoaReviewEnabled()) setVoice(savedTestVoice());
    else setVoice(null);
  }, [locale]);
  useEffect(() => {
    if (!voice || locale !== "sm-AS") return;
    const request = new AbortController();
    setStatus("loading");
    void loadTestVoice(voice, request.signal)
      .then(() => {
        if (!request.signal.aborted) setStatus("ready");
      })
      .catch(() => {
        if (!request.signal.aborted) setStatus("error");
      });
    return () => {
      request.abort();
      clearTestVoice();
    };
  }, [voice, locale, retry]);

  if (!voice || locale !== "sm-AS") return null;
  return {
    voice,
    status,
    select(next: TestVoice) {
      stop();
      setVoice(next);
    },
    retry() {
      setRetry((n) => n + 1);
    },
    close() {
      stop();
      endSamoaReview();
      setVoice(null);
    },
  };
}
