import shardIndex from "@/data/site-hd-recordings.json";

const shards: Readonly<Record<string, string>> = shardIndex;
const loaded = new Map<string, Promise<ReadonlySet<string> | null>>();

export function hasSiteHdRecordings(locale: string): boolean {
  return shards[locale] === "1";
}

function loadShard(url: string) {
  const existing = loaded.get(url);
  if (existing) return existing;
  const request = fetch(url)
    .then(async (response) => {
      if (!response.ok) return null;
      const keys: unknown = await response.json();
      if (!Array.isArray(keys) || !keys.every((key) => typeof key === "string")) return null;
      return new Set<string>(keys);
    })
    .catch(() => null);
  loaded.set(url, request);
  void request.then((keys) => {
    if (!keys) loaded.delete(url);
  });
  return request;
}

/** Resolve a published recording by exact synthesis input. Private Speak is excluded by the caller. */
export async function siteHdRecordingPath(
  text: string,
  voice: string,
  locale: string,
): Promise<string | null> {
  if (
    !hasSiteHdRecordings(locale) ||
    !voice.startsWith(`${locale}-Chirp3-HD-`) ||
    !globalThis.crypto?.subtle
  ) {
    return null;
  }
  const input = JSON.stringify([
    1,
    "google-chirp3-hd",
    locale,
    voice,
    "MP3",
    text.trim().normalize("NFC"),
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  const key = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
  const shard = shards[`${locale}/${key.slice(0, 2)}`];
  if (!shard) return null;
  return (await loadShard(shard))?.has(key) ? `/audio/site-hd/clips/${key}.mp3` : null;
}
