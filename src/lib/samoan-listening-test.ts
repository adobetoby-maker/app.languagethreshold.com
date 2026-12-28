// Temporary opt-in listening evaluation. No voice or trial key goes into a learner profile.
// The catalog stays text-only for ordinary sessions and speech recognition remains off.
export const testVoices = ["Original", "Lower", "Higher"] as const;
export type TestVoice = (typeof testVoices)[number];
type Bank = Map<string, string>;
const KEY = "lt.sm-review.1";
let active: Bank | null = null;
export function samoaReviewEnabled() {
  try {
    return !!sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function endSamoaReview() {
  active = null;
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY + ".voice");
}

export function savedTestVoice(): TestVoice {
  const saved = sessionStorage.getItem(KEY + ".voice");
  return testVoices.find((v) => v === saved) ?? "Original";
}

// A pasted line can omit punctuation or use a keyboard apostrophe. Long vowels
// and the Samoan glottal stop still distinguish words, including ulu and ʻulu.
export function samoaClipKey(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’‘ʼ]/gu, "ʻ")
    .replace(/[.!?,;:…“”"()]/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function loadTestVoice(voice: TestVoice, signal: AbortSignal) {
  const secret = sessionStorage.getItem(KEY);
  if (!secret || !testVoices.includes(voice)) throw new Error("Invitation required");
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(secret.replace(/-/g, "+").replace(/_/g, "/") + "="),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const response = await fetch("/audio/sm-test-1/" + voice + ".bin", {
    signal,
    credentials: "omit",
  });
  if (!response.ok) throw new Error("Recording download failed");
  const data = new Uint8Array(await response.arrayBuffer());
  const body = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(voice) },
    key,
    data.subarray(12),
  );
  const entries: Record<string, string> = JSON.parse(new TextDecoder().decode(body));
  const bank = new Map<string, string>();
  for (const [text, clip] of Object.entries(entries)) {
    bank.set(text, clip);
    const form = samoaClipKey(text);
    if (!bank.has(form)) bank.set(form, clip);
  }
  if (signal.aborted || sessionStorage.getItem(KEY) !== secret) return;
  sessionStorage.setItem(KEY + ".voice", voice);
  active = bank;
}

export function clearTestVoice() {
  active = null;
}

export function samoaTestClip(text: string): Blob | null {
  const clip = active?.get(text) ?? active?.get(samoaClipKey(text));
  return clip ? new Blob([bytes(clip)], { type: "audio/mpeg" }) : null;
}
