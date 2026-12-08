// English course Speak recordings, served as exact byte ranges from immutable audio packs.
export type SpeakEnglishVoice = "female" | "male";

const ROOT = "https://pollhlkgltdkdskdzsgd.supabase.co/storage/v1/object/public/speak-english/v1";
const indexes = new Map<string, Promise<Record<string, unknown> | null>>();

function loadIndex(url: string) {
  let pending = indexes.get(url);
  if (!pending) {
    pending = fetch(url + ".json", { signal: AbortSignal.timeout(8000) })
      .then(async (response) => {
        if (!response.ok) return null;
        const value: unknown = await response.json();
        return value && typeof value === "object" && !Array.isArray(value)
          ? (value as Record<string, unknown>)
          : null;
      })
      .catch(() => null);
    indexes.set(url, pending);
    void pending.then((value) => {
      if (!value) indexes.delete(url);
    });
  }
  return pending;
}

export async function speakEnglishRecording(
  text: string,
  locale: string,
  voice: SpeakEnglishVoice,
  signal?: AbortSignal,
): Promise<Blob | null> {
  if (!/^en(?:[-_]|$)/i.test(locale) || !globalThis.crypto?.subtle || signal?.aborted) return null;
  const exact = text.trim().normalize("NFC");
  if (!exact) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(exact));
  const key = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
  for (const choice of new Set<SpeakEnglishVoice>([voice, "female"])) {
    const shard = `${ROOT}/${choice}/${key.slice(0, 2)}`;
    const index = await loadIndex(shard);
    const range = index?.[key];
    if (signal?.aborted) return null;
    if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isSafeInteger)) continue;
    const [offset, length] = range;
    if (offset < 0 || length < 500 || length > 4 * 1024 * 1024) continue;
    const end = offset + length - 1;
    if (!Number.isSafeInteger(end)) continue;
    try {
      const deadline = AbortSignal.timeout(10000);
      const response = await fetch(shard + ".bin", {
        headers: { Range: `bytes=${offset}-${end}` },
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      });
      if (response.status !== 206) {
        await response.body?.cancel();
        continue;
      }
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength === length) return new Blob([bytes], { type: "audio/mpeg" });
    } catch {
      if (signal?.aborted) return null;
    }
  }
  return null;
}
