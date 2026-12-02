"""Inventory fixed web lesson audio and render an immutable selection into a private library."""
import argparse
import base64
from collections import Counter, defaultdict
import hashlib
import json
import re
import shutil
from pathlib import Path
import sqlite3
import subprocess
import unicodedata
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
LIBRARY = Path("/Volumes/Drive 2/language-threshold-audio-library")
LOCALES = {
    "Spanish": "es-US", "English": "en-US", "French": "fr-FR",
    "Italian": "it-IT", "Japanese": "ja-JP", "German": "de-DE",
    "Portuguese": "pt-BR", "Korean": "ko-KR", "Chinese": "cmn-CN",
}


def read(path):
    return json.loads(path.read_text())


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".part")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")
    temporary.replace(path)


def exact(value):
    return unicodedata.normalize("NFC", value.strip())


def legacy_spanish(value):
    return re.sub(r"[.!?¿¡,;:]+$", "", " ".join(value.lower().split()))


def clip_id(locale, voice, value):
    payload = json.dumps([1, "google-chirp3-hd", locale, voice, "MP3", value],
                         ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(payload.encode()).hexdigest()


def lesson_texts(row):
    for field in ("words", "items", "passage", "verbs"):
        data = row.get(field, [])
        if isinstance(data, dict):
            data = data.get("target", [])
        for item in data:
            if isinstance(item, str):
                yield item
            elif field == "verbs":
                yield item.get("infinitive")
                yield item.get("example", {}).get("target")
                yield from item.get("forms", {}).values()
            else:
                yield item.get("target") or item.get("es")
    yield row.get("openingLine")


def collect():
    uses = defaultdict(set)
    scopes = Counter()

    def add(language, surface, context, strings):
        scopes[surface] += 1
        for value in strings:
            if isinstance(value, str) and exact(value):
                uses[(language, exact(value))].add(f"{surface}:{context}")

    for surface in ("lesson-content", "lesson-decks"):
        for path in sorted((ROOT / "public" / surface).glob("*/*.json")):
            raw = read(path)
            for number, lesson in raw["lessons"].items():
                context = f'{raw["module"]}:{raw["nativeLanguage"]}:{number}'
                add(raw["language"], surface, context,
                    lesson_texts({"words": lesson} if isinstance(lesson, list) else lesson))

    for catalog in sorted((ROOT / "content/language-packs").glob("*/catalog.json")):
        metadata = read(catalog)
        for entry in metadata["modules"]:
            path = catalog.parent / f'{entry["id"]}.json'
            for lesson in read(path)["module"]["lessons"]:
                add(metadata["language"], "catalog",
                    f'{entry["id"]}:{metadata["nativeLanguage"]}:{lesson["id"]}',
                    lesson_texts(lesson))

    library = ROOT / "src/data"
    names = {name for paths in read(library / "library-pack-manifest.json").values() for name in paths}
    for name in sorted(names):
        for reading in read(library / "generated-library" / f"{name}.json"):
            if reading.get("available") and reading.get("language"):
                add(reading["language"], "reader", reading["id"],
                    (line.get("target") for line in reading.get("sentences", [])))

    for path in sorted((ROOT / "content/finance").glob("*/*.json")):
        if path.stem not in ("es-en", "en-es"):
            continue
        language = "Spanish" if path.stem == "es-en" else "English"
        for row in read(path):
            context = f'{path.parent.name}:{path.stem}:{row["stage"]}:{row["lesson"]["n"]}'
            add(language, "finance", context, lesson_texts(row["lesson"]))
            add(language, "finance-content", context, lesson_texts(row["content"]))
    picture_action = read(library / "picture-action-audio.json")
    for clip in picture_action["clips"]:
        language = {"es": "Spanish", "en": "English"}[clip["language"]]
        add(language, "picture-action", clip["id"], [clip["text"]])
    return uses, scopes


def v4_placement_recordings(resources):
    provenance = resources.parents[1] / "placement-game-hd/verification.json"
    if not provenance.is_file():
        return
    manifest = read(resources / "recordings.json")["entries"]
    for clip in read(provenance)["recordings"]:
        name = clip["name"]
        if manifest.get(clip["key"], {}).get(clip["gender"]) != name:
            continue
        path = resources / "RecordedAudio" / f"{name}.mp3"
        if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == clip["sha256"]:
            yield (clip["voice"], exact(clip["text"])), path


def recording_index(library, output, v4_resources=None):
    result = {}
    with sqlite3.connect(f"file:{library / 'inventory.sqlite'}?mode=ro", uri=True) as db:
        for value, voice, name, size in db.execute("SELECT text,voice,name,bytes FROM clips"):
            path = library / "clips" / f"{name}.mp3"
            if path.is_file() and path.stat().st_size == size:
                result[(voice, value)] = ("shared-library", str(path))

    local_sources = set(Path("/Users/drive/lt-audio").rglob("manifest.json"))
    local_sources.add(Path("/Volumes/Drive 2/threshold-v4-medical-hd/audio/manifest.json"))
    for source in sorted(local_sources):
        if not source.is_file():
            continue
        raw = read(source)
        for value, clips in raw.get("entries", raw.get("clips", {})).items():
            if not isinstance(clips, dict):
                continue
            for gender, item in clips.get("voices", clips).items():
                if gender not in ("female", "male"):
                    continue
                voice = item.get("voice") if isinstance(item, dict) else raw.get("voices", {}).get(gender)
                if not isinstance(voice, str) or "-Chirp3-HD-" not in voice:
                    continue
                if isinstance(item, dict):
                    key = item.get("spokenText") or item.get("text") or clips.get("spokenText")
                    name = item.get("name")
                    if not key or not name:
                        continue
                    key = exact(key)
                else:
                    key, name = value, item
                if not isinstance(name, str) or Path(name).name != name:
                    continue
                path = source.parent / (name if name.endswith(".mp3") else f"{name}.mp3")
                if path.is_file() and path.stat().st_size > 0:
                    if isinstance(item, dict) and item.get("sha256") and (
                        hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]
                    ):
                        continue
                    result.setdefault((voice, key), ("local-review-file", str(path)))

    if v4_resources:
        for key, path in v4_placement_recordings(v4_resources):
            result.setdefault(key, ("local-review-file", str(path)))

    local_outputs = {output, library / "starter-hd", library / "sitewide-web-hd"}
    for directory in sorted(local_outputs):
        for receipt in (directory / "private-clips").glob("*.json"):
            row = read(receipt)
            path = receipt.with_suffix(".mp3")
            if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == row["sha256"]:
                result.setdefault((row["voice"], row["text"]), ("local-review-file", str(path)))

    for clip in read(ROOT / "src/data/picture-action-audio.json")["clips"]:
        path = ROOT / "public" / clip["url"].lstrip("/")
        if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == clip["sha256"]:
            result[(clip["voice"], exact(clip["text"]))] = ("web-file", str(path))

    for source in sorted((ROOT / "public/audio").glob("*/manifest.json")):
        raw = read(source)
        if raw.get("listeningReviewed") is False:
            continue
        for value, clips in raw.get("entries", {}).items():
            for gender, voice in raw.get("voices", {}).items():
                if not isinstance(voice, str) or "-Chirp3-HD-" not in voice:
                    continue
                item = clips.get(gender)
                if isinstance(item, dict):
                    if item.get("listeningReviewed") is not True:
                        continue
                    value_for_clip = exact(item.get("text") or value)
                    name = item.get("name")
                else:
                    value_for_clip = value
                    name = item
                if not name:
                    continue
                path = source.parent / (name if name.endswith(".mp3") else f"{name}.mp3")
                if path.is_file():
                    result[(voice, value_for_clip)] = ("web-file", str(path))
    return result


def audit(output, library, v4_resources):
    uses, scopes = collect()
    recordings = recording_index(library, output, v4_resources)
    rows = []
    totals = defaultdict(Counter)
    for (language, value), contexts in sorted(uses.items()):
        locale = LOCALES.get(language)
        totals[language]["uniqueTexts"] += 1
        if not locale:
            totals[language]["textsWithoutConfiguredVoice"] += 1
            continue
        for voice in (f"{locale}-Chirp3-HD-Aoede", f"{locale}-Chirp3-HD-Charon"):
            match = recordings.get((voice, value))
            # The old Spanish catalog already shares these normalized lookup keys.
            if not match and locale == "es-US":
                match = recordings.get((voice, legacy_spanish(value)))
            row = {"id": clip_id(locale, voice, value), "language": language,
                   "locale": locale, "voice": voice, "text": value,
                   "contexts": sorted(contexts)}
            if match:
                row["match"], row["file"] = match
                totals[language][match[0]] += 1
            else:
                row["match"] = "missing"
                totals[language]["missingClips"] += 1
                totals[language]["missingCharacters"] += len(value)
            rows.append(row)
    summary = {"sourceCommit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
               "sourceRecords": dict(scopes), "languages": totals,
               "voicePolicy": LOCALES, "grossUSDPerMillionCharacters": 30}
    with (output / "inventory.jsonl").open("w") as file:
        for row in rows:
            file.write(json.dumps(row, ensure_ascii=False) + "\n")
    totals_all = sum(totals.values(), Counter())
    summary["totals"] = totals_all
    summary["estimateGrossUSD"] = round(totals_all["missingCharacters"] * 30 / 1_000_000, 2)
    write(output / "summary.json", summary)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


def synthesize_clip(row, path, receipt, token, project):
    request = urllib.request.Request(
        "https://texttospeech.googleapis.com/v1/text:synthesize",
        data=json.dumps({"input": {"text": row["text"]},
                         "voice": {"name": row["voice"], "languageCode": row["locale"]},
                         "audioConfig": {"audioEncoding": "MP3"}}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json",
                 "x-goog-user-project": project})
    # A failure may have been billed. Keep the request pending for reconciliation.
    with urllib.request.urlopen(request, timeout=60) as response:
        audio = base64.b64decode(json.load(response)["audioContent"], validate=True)
    temporary = path.with_suffix(".part")
    temporary.write_bytes(audio)
    duration = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-f", "mp3", "-show_entries",
         "format=duration", "-of", "default=nw=1:nk=1", str(temporary)], text=True).strip())
    if not duration > 0:
        raise ValueError("Silent or unreadable audio duration")
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-f", "mp3",
                    "-i", str(temporary), "-f", "null", "-"], check=True)
    temporary.replace(path)
    write(receipt, {**row, "provider": "Google Cloud Chirp 3 HD",
                    "durationSeconds": duration, "bytes": len(audio),
                    "sha256": hashlib.sha256(audio).hexdigest(), "listeningReviewed": False})


def render(args):
    existing = recording_index(args.library, args.output, args.v4_resources)
    pool = args.output / "private-clips"
    pool.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(args.output / "requests.sqlite") as db:
        db.execute("CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, state TEXT NOT NULL)")
        token = subprocess.check_output(
            ["gcloud", "auth", "application-default", "print-access-token"], text=True).strip()
        charged = saved = skipped = 0
        with (args.output / "inventory.jsonl").open() as file:
            for line in file:
                row = json.loads(line)
                selected = args.context in row["contexts"] if args.context else any(
                    context.startswith(args.prefix) for context in row["contexts"])
                if row["match"] != "missing" or not selected:
                    continue
                expected_id = clip_id(row["locale"], row["voice"], row["text"])
                if row["id"] != expected_id:
                    raise ValueError("Inventory identity mismatch")
                path = pool / f'{row["id"]}.mp3'
                receipt = path.with_suffix(".json")
                key = (row["voice"], row["text"])
                if key in existing or (row["locale"] == "es-US" and
                    (row["voice"], legacy_spanish(row["text"])) in existing):
                    skipped += 1
                    continue
                if path.exists() or receipt.exists() or db.execute(
                       "SELECT 1 FROM requests WHERE id=?", (row["id"],)).fetchone():
                    skipped += 1
                    continue
                if saved >= args.limit or charged + len(row["text"]) > args.max_characters:
                    break
                claimed = db.execute("INSERT OR IGNORE INTO requests VALUES (?, 'pending')",
                                     (row["id"],)).rowcount
                db.commit()
                if not claimed:
                    continue
                charged += len(row["text"])
                synthesize_clip(row, path, receipt, token, args.project)
                db.execute("UPDATE requests SET state='saved' WHERE id=?", (row["id"],))
                db.commit()
                saved += 1
        print(json.dumps({"saved": saved, "skipped": skipped, "charactersRequested": charged}))


def stage_approved(args):
    """Stage previously listened-to byte identities into the repository."""
    decisions = read(args.stage_approved)
    destination = ROOT / "public/audio/site-hd"
    index = ROOT / "src/data/site-hd-recordings.json"
    shards = read(index)
    by_shard = defaultdict(set)
    verified = []
    v4_recordings = {}
    for (voice, value), path in v4_placement_recordings(args.v4_resources):
        locale = voice.split("-Chirp3-HD-", 1)[0]
        v4_recordings[clip_id(locale, voice, value)] = (locale, path)
    for key, expected_hash in decisions.items():
        if not re.fullmatch(r"[0-9a-f]{64}", key):
            raise ValueError("Invalid clip identity")
        recording = args.output / "private-clips" / f"{key}.mp3"
        receipt = recording.with_suffix(".json")
        if receipt.is_file():
            row = read(receipt)
            locale = row["locale"]
            if key != clip_id(locale, row["voice"], row["text"]) or expected_hash != row["sha256"]:
                raise ValueError(f"Receipt identity mismatch for {key}")
        elif key in v4_recordings:
            locale, recording = v4_recordings[key]
        else:
            raise ValueError(f"No exact receipt or verified V4 asset for {key}")
        if expected_hash != hashlib.sha256(recording.read_bytes()).hexdigest():
            raise ValueError(f"Listening decision does not match the bytes for {key}")
        verified.append((key, locale, recording))

    for key, locale, recording in verified:
        address = f"{locale}/{key[:2]}"
        if address in shards and address not in by_shard:
            by_shard[address].update(read(ROOT / "public" / shards[address].lstrip("/")))
        by_shard[address].add(key)
        target = destination / "clips" / f"{key}.mp3"
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(recording, target)
        shards[locale] = "1"

    for address, keys in by_shard.items():
        ordered = sorted(keys)
        version = hashlib.sha256("".join(ordered).encode()).hexdigest()[:16]
        filename = address.replace("/", "-") + f"-{version}.json"
        write(destination / "index" / filename, ordered)
        shards[address] = f"/audio/site-hd/index/{filename}"
    write(index, dict(sorted(shards.items())))
    print(json.dumps({"staged": len(verified)}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path, default=LIBRARY)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--v4-resources", type=Path,
                        default=Path("/Volumes/Drive 2/v4-store-subscriptions/Resources"))
    parser.add_argument("--render", action="store_true")
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--prefix")
    scope.add_argument("--context")
    parser.add_argument("--stage-approved", type=Path)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--max-characters", type=int)
    parser.add_argument("--project")
    args = parser.parse_args()
    if args.render:
        if not ((args.context or args.prefix) and (args.limit or 0) > 0 and
                (args.max_characters or 0) > 0 and args.project):
            parser.error("Rendering requires a source prefix, clip and character limits, and quota project")
        render(args)
    elif args.stage_approved:
        stage_approved(args)
    else:
        audit(args.output, args.library, args.v4_resources)


if __name__ == "__main__":
    main()
