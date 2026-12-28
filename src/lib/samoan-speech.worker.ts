// Private, on-device listening trial. Model adapted from Meta MMS Samoan
// https://huggingface.co/facebook/mms-tts-smo (CC BY-NC 4.0).
// Exported as ONNX with per-channel 8-bit weights. No text leaves this worker.
import * as ort from "onnxruntime-web/wasm";
import wasm from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
import { samoaWav } from "./samoan-speech";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };
ort.env.logLevel = "error";
let model: ort.InferenceSession | undefined;

async function load(key: CryptoKey) {
  // Split for hosting limits, authenticated as one encrypted file.
  const chunks = await Promise.all(
    [0, 1, 2].map(async (i) => {
      const response = await fetch("/audio/sm-test-1/reader-v1-" + i + ".bin", {
        credentials: "omit",
        cache: "force-cache",
      });
      if (!response.ok) throw new Error("Voice download failed");
      return response.arrayBuffer();
    }),
  );
  const data = new Uint8Array(await new Blob(chunks).arrayBuffer());
  const bytes = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: data.subarray(0, 12),
      additionalData: new TextEncoder().encode("reader-sm-v1"),
    },
    key,
    data.subarray(12),
  );
  return ort.InferenceSession.create(new Uint8Array(bytes), {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "basic",
    enableCpuMemArena: false,
  });
}

self.onmessage = async ({ data }: MessageEvent<{ key: CryptoKey; inputs: Int32Array[] }>) => {
  try {
    model ??= await load(data.key);
    const parts: Int16Array[] = [];
    for (const tokens of data.inputs) {
      const result = await model.run({ text: new ort.Tensor("int32", tokens, [1, tokens.length]) });
      const audio = result.audio.data as Float32Array;
      let peak = 0,
        energy = 0;
      for (const x of audio) {
        peak = Math.max(peak, Math.abs(x));
        energy += x * x;
      }
      const rms = Math.sqrt(energy / audio.length);
      if (!Number.isFinite(rms) || rms < 0.001 || audio.length > 16000 * 30)
        throw new Error("Invalid recording");
      const gain = Math.min(0.9 / peak, 0.104 / rms) * 32767;
      const samples = new Int16Array(1600 + audio.length + 1920);
      for (let i = 0; i < audio.length; i++) samples[i + 1600] = Math.round(audio[i] * gain);
      parts.push(samples);
    }
    const joined = new Int16Array(parts.reduce((n, part) => n + part.length, 0));
    let offset = 0;
    for (const part of parts) {
      joined.set(part, offset);
      offset += part.length;
    }
    self.postMessage(samoaWav(joined));
  } catch {
    self.postMessage(null);
  }
};
