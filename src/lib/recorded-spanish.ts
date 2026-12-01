import nativeRecordings from "../data/native-v3-recordings.json" with { type: "json" };
import recordings from "../data/spanish-next-recordings.json" with { type: "json" };
/** Public authored lesson audio only. Live conversation and device-only exams use their own routes. */
export interface SpanishRecordings {
  version: number;
  entries: Record<string, Partial<Record<"female" | "male", string>>>;
}
export function normalizedRecordingText(text: string): string {
  return text
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .replace(/[.!?¿¡,;:]+$/, "");
}
export function recordingGender(voiceName: string, locale: string): "female" | "male" | null {
  if (!/^es(?:-|$)/i.test(locale) || /^es-ES/i.test(locale)) return null;
  if (/Chirp3-HD-Aoede$/.test(voiceName)) return "female";
  if (/Chirp3-HD-Charon$/.test(voiceName)) return "male";
  return null;
}
export function spanishRecordingPath(
  manifest: SpanishRecordings,
  text: string,
  gender: "female" | "male",
): string | null {
  if (manifest.version !== 1) return null;
  const name = manifest.entries[normalizedRecordingText(text)]?.[gender];
  return name && /^es-next-[a-f0-9]{20}-(female|male)$/.test(name)
    ? `/audio/spanish-next/${name}.mp3`
    : null;
}
/** Existing native Google recordings retain their original model/voice metadata.
 * Exact Chirp recordings take precedence; native recordings fill missing Latin American
 * lesson lines in the selected female/male voice, without serving a Spain accent.
 */
export function nativeSpanishRecordingPath(
  manifest: SpanishRecordings,
  text: string,
  gender: "female" | "male",
  locale: string,
): string | null {
  if (manifest.version !== 1 || !/^es(?:-|$)/i.test(locale) || /^es-ES/i.test(locale)) return null;
  const name = manifest.entries[normalizedRecordingText(text)]?.[gender];
  return name &&
    name.endsWith(`-${gender}`) &&
    /^(?:v3|trade|cr)-[a-z0-9-]{1,120}-(female|male)$/.test(name)
    ? `/audio/native-v3/${name}.mp3`
    : null;
}

export function recordedSpanishPath(
  text: string,
  voiceName: string,
  locale: string,
): string | null {
  const gender = recordingGender(voiceName, locale);
  return gender
    ? (spanishRecordingPath(recordings as SpanishRecordings, text, gender) ??
        nativeSpanishRecordingPath(nativeRecordings as SpanishRecordings, text, gender, locale))
    : null;
}

/** Only recordings indexed as the selected Chirp 3 HD voice qualify for an HD-only course. */
export function recordedSpanishHdPath(
  text: string,
  voiceName: string,
  locale: string,
): string | null {
  const gender = recordingGender(voiceName, locale);
  return gender ? spanishRecordingPath(recordings as SpanishRecordings, text, gender) : null;
}

/** The same public recordings, chosen by accent and voice gender: no cloud voice or account needed.
 * Latin American accents only; a Spain accent is never served these clips.
 */
export function recordedSpanishPathForGender(
  text: string,
  gender: "female" | "male",
  locale: string,
): string | null {
  if (!/^es(?:-|$)/i.test(locale) || /^es-ES/i.test(locale)) return null;
  return spanishRecordingPath(recordings as SpanishRecordings, text, gender)
    ?? nativeSpanishRecordingPath(nativeRecordings as SpanishRecordings, text, gender, locale);
}
