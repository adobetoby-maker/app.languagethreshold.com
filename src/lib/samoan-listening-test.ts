// Temporary opt-in listening evaluation. No voice or trial key goes into a learner profile.
// The catalog stays text-only for ordinary sessions and speech recognition remains off.
export const testVoices = ["Original", "Lower", "Higher"] as const;
export type TestVoice = (typeof testVoices)[number];
type Bank = Map<string, string>;
const KEY = "lt.sm-review.1";
let active: Bank | null = null;
let activeKey: CryptoKey | null = null;
let release: (() => void) | undefined;
export function samoaReviewEnabled() {
  try {
    return !!sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function endSamoaReview() {
  clearTestVoice();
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
  activeKey = key;
}

export function clearTestVoice() {
  release?.();
  release = undefined;
  active = null;
  activeKey = null;
}

export function samoaTestClip(text: string): Blob | null {
  const clip = active?.get(text) ?? active?.get(samoaClipKey(text));
  return clip ? new Blob([bytes(clip)], { type: "audio/mpeg" }) : null;
}

export async function generateTestClip(
  text: string,
  userId: string,
  current: () => boolean,
  preparing: () => void,
) {
  // A session flag alone never unlocks generation. The voice bank must authenticate first.
  const key = activeKey;
  const valid = () => current() && key === activeKey && samoaReviewEnabled();
  if (!key || !valid()) return null;
  const { localSamoaAudio, closeSamoaSpeech } = await import("./samoan-speech-client");
  if (!valid()) return null;
  release = closeSamoaSpeech;
  const original = await localSamoaAudio(text, key, userId, valid, preparing);
  if (!original || !valid()) return null;
  const voice = savedTestVoice();
  if (voice === "Original") return original;
  // Retune the same local WAV for either variation without another inference.
  const rate = voice === "Lower" ? 14500 : 17500;
  const header = await original.slice(0, 44).arrayBuffer();
  const fields = new DataView(header);
  fields.setUint32(24, rate, true);
  fields.setUint32(28, rate * 2, true);
  return new Blob([header, original.slice(44)], { type: "audio/wav" });
}
