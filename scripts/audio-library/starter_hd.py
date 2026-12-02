"""Audit the ten starter lessons, then hand confirmed gaps to the shared HD renderer."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from collections import Counter, defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import time
from urllib.error import HTTPError, URLError
import zipfile

from sitewide_hd import ROOT, LIBRARY, LOCALES, clip_id, exact, lesson_texts
from sitewide_hd import legacy_spanish, read, recording_index, write, synthesize_clip

LANGUAGE_CODES = {"es": "Spanish", "fr": "French", "it": "Italian", "ja": "Japanese", "en": "English"}


def texts(lesson):
    yield from lesson_texts(lesson)
    for verb in (lesson.get("conjugationPattern") or {}).get("verbs", []):
        for row in verb.get("rows", []):
            yield row.get("form")


def starter_lessons(resources):
    for path in sorted((ROOT / "public/lesson-content").glob("*/foundation-*.json")):
        pack = read(path)
        for number, lesson in pack["lessons"].items():
            if 1 <= int(number) <= 10:
                yield pack["language"], f'web:{pack["module"]}:{number}', texts(lesson), True
    for path in sorted((resources / "Languages").glob("*/core60_*.json")):
        pack = read(path)
        for module in pack["modules"]:
            for lesson in module["lessons"][:10]:
                context = f'v4:{module["id"]}:{lesson["id"]}'
                yield pack["language"], context, texts(lesson), lesson.get("reviewed") is True


def archived_recordings(build_index):
    """Find old files even when the build's manifest did not preserve provider metadata."""
    found = set()
    counts = Counter()

    def index(raw, name, contains):
        language = raw.get("language") or raw.get("targetLanguage")
        if not language:
            language = {"FrenchRecordedAudio": "French", "JapaneseRecordedAudio": "Japanese"}.get(
                Path(name).parent.name, "Spanish")
        language = LANGUAGE_CODES.get(language, language)
        if language not in LOCALES:
            return
        for value, entry in raw.get("entries", {}).items():
            if not isinstance(entry, dict):
                continue
            key = legacy_spanish(exact(value)) if language == "Spanish" else exact(value)
            for gender in ("female", "male"):
                filename = entry.get(gender)
                identity = (language, key, gender)
                if (identity not in found and isinstance(filename, str) and
                        re.fullmatch(r"[a-zA-Z0-9_-]+(?:\.mp3)?", filename) and contains(filename)):
                    found.add(identity)

    paths = sorted(set(Path(line) for line in build_index.read_text().splitlines() if line))
    for path in paths:
        try:
            if path.name == "recordings.json":
                raw = read(path)
                directory = path.parent
                folders = [directory]
                if directory.name in ("Resources", "WatchAudioLite") or directory.suffix == ".app":
                    folders.insert(0, directory / "RecordedAudio")
                if not any(folder.is_dir() for folder in folders):
                    continue

                def contains(filename):
                    name = filename if filename.endswith(".mp3") else filename + ".mp3"
                    return any((folder / name).is_file() for folder in folders)

                index(raw, str(path), contains)
                counts["unpackedManifests"] += 1
            elif path.suffix in (".ipa", ".apk", ".aab"):
                with zipfile.ZipFile(path) as bundle:
                    files = {item.filename for item in bundle.infolist() if item.file_size > 512}
                    counts["archivePackages"] += 1
                    for name in sorted(files):
                        if not name.endswith("/recordings.json"):
                            continue
                        folder = name.rsplit("/", 1)[0]

                        def contains(filename):
                            clip = filename if filename.endswith(".mp3") else filename + ".mp3"
                            return f"{folder}/{clip}" in files or f"{folder}/RecordedAudio/{clip}" in files

                        index(json.loads(bundle.read(name)), name, contains)
                        counts["packedManifests"] += 1
        except (OSError, ValueError, zipfile.BadZipFile):
            counts["unreadableSources"] += 1
    return found, counts


def index_source_manifests(manifest_index, recordings):
    """Reuse authored release candidates with an exact voice and on-disk file."""
    checked = set()
    for name in manifest_index.read_text().splitlines():
        source = Path(name)
        if source.name != "manifest.json" or not any(
            part in ("lt-audio", "public", "content", "v4-specialty-audio-2026-11-29", "threshold-v4-medical-hd")
            for part in source.parts
        ):
            continue
        try:
            data = source.read_bytes()
            raw = json.loads(data)
        except (OSError, ValueError):
            continue
        if not isinstance(raw, dict):
            continue
        groups = raw.get("entries", raw.get("clips", []))
        entries = []
        if isinstance(groups, dict):
            for value, entry in groups.items():
                if not isinstance(entry, dict):
                    continue
                for gender, voice in raw.get("voices", {}).items():
                    item = entry.get("voices", entry).get(gender)
                    if isinstance(item, str):
                        entries.append({"text": value, "voice": voice, "name": item})
                    elif isinstance(item, dict):
                        entries.append({"text": value, "voice": voice, **item})
        for array in (groups, raw.get("candidateClips"), raw.get("clips"), raw.get("selectedClips"), raw.get("recordings")):
            if isinstance(array, list):
                entries.extend(item for item in array if isinstance(item, dict))
        matched = False
        for row in entries:
            value = row.get("spokenText") or row.get("text")
            voice = row.get("voice")
            name = row.get("name") or row.get("file") or row.get("filename")
            if not all(isinstance(field, str) for field in (value, voice, name)) or "-Chirp3-HD-" not in voice:
                continue
            if not re.fullmatch(r"[a-zA-Z0-9_-]+(?:\.mp3)?", name):
                continue
            key = voice, exact(value)
            if key in recordings:
                continue
            path = source.parent / (name if name.endswith(".mp3") else f"{name}.mp3")
            if not path.is_file() or path.stat().st_size < 500:
                continue
            if row.get("sha256") and hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
                continue
            recordings[key] = ("local-review-file", str(path))
            matched = True
        if matched:
            checked.add(hashlib.sha256(data).digest())
    return len(checked)


def audit(args):
    uses = defaultdict(dict)
    lesson_counts = Counter()
    for language, context, strings, ready in starter_lessons(args.v4_resources):
        lesson_counts[context.split(":")[0] + ":" + language] += 1
        for value in strings:
            if isinstance(value, str) and exact(value):
                uses[(language, exact(value))][context] = ready

    recordings = recording_index(args.library, args.output, args.v4_resources)
    for key, value in recording_index(args.library, args.library / "sitewide-web-hd", args.v4_resources).items():
        recordings.setdefault(key, value)
    archived, builds = archived_recordings(args.build_index)
    if args.manifest_index:
        builds["additionalMatchingSourceManifests"] = index_source_manifests(args.manifest_index, recordings)
    for key, voice, name in (
        (key, voice, name) for key, entry in read(
            args.v4_resources.parents[1] / "v4-specialty-audio-2026-11-29/audio/manifest.json")["entries"].items()
        for voice, name in entry.items()
    ):
        if (args.v4_resources.parents[1] / "v4-specialty-audio-2026-11-29/audio" / f"{name}.mp3").is_file():
            archived.add(("Spanish", legacy_spanish(exact(key)), voice))

    rows = []
    counts = defaultdict(Counter)
    by_lesson = defaultdict(Counter)
    for (language, value), contexts in sorted(uses.items()):
        locale = LOCALES[language]
        for gender, person in (("female", "Aoede"), ("male", "Charon")):
            voice = f"{locale}-Chirp3-HD-{person}"
            key = legacy_spanish(value) if language == "Spanish" else value
            match = recordings.get((voice, value)) or recordings.get((voice, key))
            if match:
                status = match[0]
            elif (language, key, gender) in archived:
                status = "recording-in-build"
            else:
                status = "missing" if any(contexts.values()) else "unreviewed-source"
            row = {"id": clip_id(locale, voice, value), "language": language, "locale": locale,
                   "voice": voice, "text": value, "contexts": sorted(contexts), "match": status}
            if match:
                row["file"] = match[1]
            counts[language][status] += 1
            if status == "missing":
                counts[language]["characters"] += len(value)
            for context in contexts:
                by_lesson[context][status] += 1
            rows.append(row)

    args.output.mkdir(parents=True, exist_ok=True)
    with (args.output / "inventory.jsonl").open("w") as stream:
        for row in rows:
            stream.write(json.dumps(row, ensure_ascii=False) + "\n")
    report = {"lessons": lesson_counts, "buildSources": builds, "byLanguage": counts,
              "estimatedGrossUSD": round(sum(c["characters"] for c in counts.values()) * 0.00003, 2)}
    write(args.output / "summary.json", report)
    write(args.output / "by-lesson.json", dict(sorted(by_lesson.items())))
    print(json.dumps(report, indent=2))


def render(args):
    pool = args.output / "private-clips"
    pool.mkdir(exist_ok=True)
    match = "unreviewed-source" if args.private_draft_languages else "missing"
    with (args.output / "inventory.jsonl").open() as stream:
        eligible = [row for line in stream if (row := json.loads(line))["match"] == match and (
            not args.private_draft_languages or row["language"] in args.private_draft_languages
        )]
    eligible.sort(key=lambda row: (row["language"] != "Japanese",
                                   not any(context.startswith("v4:") for context in row["contexts"]),
                                   row["language"] != "English", row["contexts"][0], row["id"]))
    selected = [row for row in eligible if any(
        context.startswith(args.prefix or "") for context in row["contexts"])]
    for row in selected:
        if row["id"] != clip_id(row["locale"], row["voice"], row["text"]):
            raise ValueError("Inventory identity mismatch")
        if len(row["text"].encode()) > 5000:
            raise ValueError("Inventory contains an input over Google's request limit")

    pending_job = {}
    saved = attempted = charged = 0
    token = ""
    refresh_at = 0
    next_request = 0
    stop = False
    with sqlite3.connect(args.output / "requests.sqlite") as db, ThreadPoolExecutor(max_workers=6) as executor:
        db.execute("CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, state TEXT NOT NULL)")
        for row in selected:
            if stop or attempted >= args.limit or charged + len(row["text"]) > args.max_characters:
                break
            if attempted % 100 == 0 and shutil.disk_usage(pool).free < 200_000_000:
                print(json.dumps({"halted": "low disk space"}), flush=True)
                stop = True
                break
            key = row["id"]
            path = pool / f"{key}.mp3"
            receipt = path.with_suffix(".json")
            if path.exists() or receipt.exists() or db.execute(
                    "SELECT 1 FROM requests WHERE id=?", (key,)).fetchone():
                continue
            if time.monotonic() >= refresh_at:
                token = subprocess.check_output(
                    ["gcloud", "auth", "application-default", "print-access-token"], text=True).strip()
                refresh_at = time.monotonic() + 1800
            if len(pending_job) == 6:
                completed = next(as_completed(pending_job))
                clip_key = pending_job.pop(completed)
                stop, new_saved = record_result(db, clip_key, completed)
                saved += new_saved
                if stop:
                    break
            claimed = db.execute("INSERT OR IGNORE INTO requests VALUES (?, 'pending')", (key,)).rowcount
            db.commit()
            if not claimed:
                continue
            time.sleep(max(0, next_request - time.monotonic()))
            pending_job[executor.submit(synthesize_clip, row, path, receipt, token, args.project)] = key
            next_request = time.monotonic() + 60 / args.requests_per_minute
            attempted += 1
            charged += len(row["text"])
            if attempted % 100 == 0:
                print(json.dumps({"attempted": attempted, "saved": saved, "characters": charged}), flush=True)
        for completed in as_completed(pending_job):
            fatal, new_saved = record_result(db, pending_job[completed], completed)
            stop = stop or fatal
            saved += new_saved
    print(json.dumps({"attempted": attempted, "saved": saved, "characters": charged, "halted": stop}), flush=True)
    if stop:
        raise SystemExit(1)


def record_result(db, key, completed):
    try:
        completed.result()
    except HTTPError as error:
        if error.code in (400, 401, 403, 429):
            db.execute("DELETE FROM requests WHERE id=?", (key,))
            db.commit()
        print(json.dumps({"clip": key, "httpStatus": error.code}), flush=True)
        return True, 0
    except (OSError, ValueError, subprocess.CalledProcessError, URLError) as error:
        print(json.dumps({"clip": key, "pending": type(error).__name__}), flush=True)
        return True, 0
    db.execute("UPDATE requests SET state='saved' WHERE id=?", (key,))
    db.commit()
    return False, 1


def status(output):
    """Reconcile the immutable inventory with exact generated MP3 receipts."""
    counts = defaultdict(Counter)
    lessons = defaultdict(Counter)
    pending = set()
    ledger = output / "requests.sqlite"
    if ledger.is_file():
        with sqlite3.connect(f"file:{ledger}?mode=ro", uri=True) as db:
            pending = {key for key, in db.execute("SELECT id FROM requests WHERE state='pending'")}
    with (output / "inventory.jsonl").open() as stream:
        for line in stream:
            row = json.loads(line)
            match = row["match"]
            if match in ("missing", "unreviewed-source"):
                key = row["id"]
                clip = output / "private-clips" / f"{key}.mp3"
                receipt = clip.with_suffix(".json")
                if receipt.is_file() and clip.is_file():
                    saved = read(receipt)
                    if (saved["id"] == key and saved["voice"] == row["voice"] and
                        saved["text"] == row["text"] and
                        hashlib.sha256(clip.read_bytes()).hexdigest() == saved["sha256"]):
                        match = "generated-hd"
                        counts[row["language"]]["generatedCharacters"] += len(row["text"])
                    else:
                        match = "integrity-mismatch"
                elif key in pending:
                    match = "pending-provider"
            counts[row["language"]][match] += 1
            for context in row["contexts"]:
                lessons[context][match] += 1
    write(output / "status.json", {"byLanguage": counts, "lessonRows": len(lessons)})
    columns = ["web-file", "shared-library", "local-review-file", "recording-in-build",
               "generated-hd", "missing", "pending-provider", "unreviewed-source", "integrity-mismatch"]
    csv_path = output / "coverage-by-lesson.csv"
    with csv_path.with_suffix(".part").open("w", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["lesson", *columns])
        for lesson, coverage in sorted(lessons.items()):
            writer.writerow([lesson, *(coverage[column] for column in columns)])
    csv_path.with_suffix(".part").replace(csv_path)
    print(json.dumps(counts, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--build-index", type=Path)
    parser.add_argument("--manifest-index", type=Path)
    parser.add_argument("--library", type=Path, default=LIBRARY)
    parser.add_argument("--v4-resources", type=Path,
                        default=Path("/Volumes/Drive 2/v4-store-subscriptions/Resources"))
    operation = parser.add_mutually_exclusive_group()
    operation.add_argument("--render", action="store_true")
    operation.add_argument("--status", action="store_true")
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--prefix")
    scope.add_argument("--all-starter-gaps", action="store_true")
    scope.add_argument("--private-draft-languages", nargs="+", choices=("French", "Italian"))
    parser.add_argument("--limit", type=int)
    parser.add_argument("--max-characters", type=int)
    parser.add_argument("--project")
    parser.add_argument("--requests-per-minute", type=int, choices=range(1, 181), default=160)
    args = parser.parse_args()
    args.context = None
    if args.render:
        if not ((args.prefix or args.all_starter_gaps or args.private_draft_languages)
                and (args.limit or 0) > 0 and
                (args.max_characters or 0) > 0 and args.project):
            parser.error("Rendering requires a prefix, clip and character limits, and quota project")
        render(args)
    elif args.status:
        status(args.output)
    elif args.build_index:
        audit(args)
    else:
        parser.error("The file listing of local builds is required for the audit")


if __name__ == "__main__":
    main()
