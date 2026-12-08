"""Render reusable en-US Speak cues locally. Requires sherpa-onnx, numpy and ffmpeg."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
import sherpa_onnx


VOICES = {"af_heart": 3, "am_michael": 16}
RATE = 0.94


def key_for(text):
    return hashlib.sha256(text.encode()).hexdigest()


def write_json(path, value):
    temp = path.with_suffix(".json.part")
    temp.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n")
    temp.replace(path)


def initialize(model, clips, speaker):
    global renderer, destination, speaker_id
    speaker_id = speaker
    destination = clips
    kokoro = sherpa_onnx.OfflineTtsKokoroModelConfig(
        model=str(model / "model.onnx"), voices=str(model / "voices.bin"),
        tokens=str(model / "tokens.txt"), data_dir=str(model / "espeak-ng-data"),
        lexicon=str(model / "lexicon-us-en.txt"), lang="en-us",
    )
    renderer = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(kokoro=kokoro, num_threads=1, provider="cpu"),
        max_num_sentences=1,
    ))


def render(text):
    key = key_for(text)
    mp3 = destination / f"{key}.mp3"
    temp = destination / f"{key}.mp3.part"
    try:
        result = renderer.generate(text, sid=speaker_id, speed=RATE)
        samples = np.asarray(result.samples, dtype=np.float32)
        if samples.size < result.sample_rate / 12 or not np.isfinite(samples).all():
            raise ValueError("invalid or truncated audio")
        if np.max(np.abs(samples)) < 0.015:
            raise ValueError("silent clip")
        # Keep brief leading/trailing room around the spoken cue.
        samples = np.pad(samples, (int(result.sample_rate * 0.12), int(result.sample_rate * 0.08)))
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "f32le", "-ar", str(result.sample_rate),
            "-ac", "1", "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "64k", "-f", "mp3", str(temp),
        ], input=samples.astype("<f4", copy=False).tobytes(), check=True, capture_output=True)
        if temp.stat().st_size < 500:
            raise ValueError("empty MP3")
        temp.replace(mp3)
        return key, None
    except (ValueError, RuntimeError, OSError, subprocess.SubprocessError) as exc:
        temp.unlink(missing_ok=True)
        return key, str(exc)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventory", type=Path)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--voice", choices=VOICES, default="af_heart")
    parser.add_argument("--priority-inventory", type=Path)
    args = parser.parse_args()
    priority = {row["text"] for row in json.loads(args.priority_inventory.read_text())["cues"]} if args.priority_inventory else set()
    inventory = json.loads(args.inventory.read_text())
    if inventory["locale"] != "en-US":
        parser.error("Expected an English Speak inventory")
    clips = args.output / "clips"
    index = args.output / "index"
    clips.mkdir(parents=True, exist_ok=True)
    index.mkdir(parents=True, exist_ok=True)
    model_files = ["model.onnx", "voices.bin", "lexicon-us-en.txt", "tokens.txt"]
    provenance = {
        "schema": 1, "locale": "en-US", "voice": args.voice, "speaker": VOICES[args.voice],
        "speed": RATE, "format": "mp3", "license": "Apache-2.0",
        "source": "https://huggingface.co/hexgrad/Kokoro-82M",
        "implementation": "Sherpa-ONNX Kokoro v1.0",
    }
    for name in model_files:
        with (args.model / name).open("rb") as file:
            provenance.setdefault("sha256", {})[name] = hashlib.file_digest(file, "sha256").hexdigest()
    about = args.output / "recording-source.json"
    if about.exists() and json.loads(about.read_text()) != provenance:
        parser.error("Existing library uses a different voice or model. Use a new output directory.")
    write_json(about, provenance)
    rows = sorted(inventory["cues"], key=lambda row: (row["text"] not in priority, -len(row["pairs"]), len(row["text"]), row["text"]))
    keys = {key_for(row["text"]): row["text"] for row in rows}
    ready = {file.stem for file in clips.glob("*.mp3") if file.stem in keys and file.stat().st_size >= 500}
    todo = [text for key, text in keys.items() if key not in ready][:args.limit]
    errors = {}

    def checkpoint(dirty):
        for prefix in dirty:
            write_json(index / f"{prefix}.json", sorted(key for key in ready if key.startswith(prefix)))
        write_json(args.output / "render-status.json", {"ready": len(ready), "total": len(keys), "failed": errors})
        print(f"{len(ready)}/{len(keys)} English clips ready, {len(errors)} failed this pass", flush=True)

    checkpoint({key[:2] for key in ready})
    if todo:
        dirty = set()
        with ProcessPoolExecutor(args.workers, initializer=initialize, initargs=(args.model, clips, VOICES[args.voice])) as pool:
            for number, (key, error) in enumerate(pool.map(render, todo, chunksize=4), 1):
                if error:
                    errors[key] = error
                else:
                    ready.add(key)
                    dirty.add(key[:2])
                if number % 100 == 0:
                    checkpoint(dirty)
                    dirty.clear()
        checkpoint(dirty)
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
