import { samoaInputs, samoaSentence } from "./samoan-speech";
import { lookupTtsAudio, storeTtsAudio, ttsAudioCacheEpoch } from "./tts-audio-cache";

let worker: Worker | undefined;
let idleTimer: number | undefined;
let cancel: (() => void) | undefined;
let pending: { id: string; result: Promise<Blob | null> } | undefined;

export function closeSamoaSpeech() {
  clearTimeout(idleTimer);
  worker?.terminate();
  worker = undefined;
  pending = undefined;
  cancel?.();
  cancel = undefined;
}

async function render(text: string, key: CryptoKey) {
  const inputs = samoaInputs(text);
  clearTimeout(idleTimer);
  const engine = (worker ??= new Worker(new URL("./samoan-speech.worker.ts", import.meta.url), {
    type: "module",
  }));
  return new Promise<Blob | null>((resolve) => {
    const timer = window.setTimeout(closeSamoaSpeech, 90000);
    cancel = () => {
      clearTimeout(timer);
      resolve(null);
    };
    engine.onmessage = ({ data }) => {
      if (engine !== worker) return;
      if (!(data instanceof Blob)) return closeSamoaSpeech();
      cancel = undefined;
      clearTimeout(timer);
      idleTimer = window.setTimeout(closeSamoaSpeech, 120000);
      resolve(data);
    };
    engine.onerror = engine.onmessageerror = closeSamoaSpeech;
    engine.postMessage({ key, inputs });
  });
}

// One normal-speed rendering serves all playback speeds and pitch choices.
// The app's existing account cache is wiped on sign-out. Guests use memory only.
export async function localSamoaAudio(
  text: string,
  key: CryptoKey,
  userId: string,
  current: () => boolean,
  preparing: () => void,
) {
  const epoch = ttsAudioCacheEpoch(userId);
  const request = {
    text: samoaSentence(text),
    languageCode: "sm-AS",
    voiceName: "sm-reader-v1",
    speakingRate: 1,
  };
  const hit = await lookupTtsAudio(request, userId);
  if (!current()) return null;
  if (hit) return hit.blob;
  preparing();
  const id = JSON.stringify([userId, epoch, request.text]);
  if (pending?.id === id) return pending.result;
  if (pending) closeSamoaSpeech();
  const result = render(request.text, key).then(async (audio) => {
    if (audio) await storeTtsAudio(request, 1, audio, userId, epoch);
    return audio;
  });
  pending = { id, result };
  try {
    return await result;
  } finally {
    if (pending?.result === result) pending = undefined;
  }
}
