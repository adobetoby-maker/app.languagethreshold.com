"""Import approved exact HD starter recordings into a V4 iPhone staging bundle."""
import argparse
from collections import defaultdict
import hashlib
from pathlib import Path
import re
import shutil
import unicodedata

from sitewide_hd import LOCALES, clip_id, legacy_spanish, read, write

PACK_CODES = {"Spanish": "es", "French": "fr", "Italian": "it", "Japanese": "ja"}


def native_key(text, pack, legacy):
    if legacy and pack["code"] == "es":
        return legacy_spanish(text)
    typography = pack["typography"]
    normal = pack.get("answerRules", {}).get("unicodeNormalization", "NFC")
    value = unicodedata.normalize(normal, text)
    for variant in typography["apostropheVariants"]:
        value = value.replace(variant, typography["apostrophe"])
    for variant in typography["spaceVariants"]:
        value = value.replace(variant, " ")
    separator = "" if pack["script"]["wordSeparator"] == "none" else " "
    return separator.join(value.lower().split()).strip(typography["trimCharacters"] + " ")


def stage(pool, approvals, resources):
    verified = []
    for key, expected in read(approvals).items():
        if not re.fullmatch(r"[a-f0-9]{64}", key):
            raise ValueError("Invalid approval identity")
        source = pool / f"{key}.mp3"
        receipt = read(source.with_suffix(".json"))
        language = receipt["language"]
        if language not in PACK_CODES or not any(ctx.startswith("v4:") for ctx in receipt["contexts"]):
            continue
        locale, voice, text = (receipt[field] for field in ("locale", "voice", "text"))
        if (locale != LOCALES[language] or key != clip_id(locale, voice, text) or
                hashlib.sha256(source.read_bytes()).hexdigest() != expected):
            raise ValueError(f"Approved asset identity changed for {key}")
        if expected != receipt["sha256"]:
            raise ValueError(f"Approved SHA differs from generation receipt for {key}")
        person = voice.removeprefix(f"{locale}-Chirp3-HD-")
        gender = {"Aoede": "female", "Charon": "male"}[person]
        verified.append((PACK_CODES[language], text, gender, key, source))

    plans = defaultdict(dict)
    targets = {}
    occupied = {}
    for code, text, gender, key, source in verified:
        if code not in targets:
            pack = read(resources / "Languages" / code / "pack.json")
            audio = pack["audio"]
            legacy = audio.get("legacy")
            path = resources / audio["manifest"]
            if path.is_file() or not legacy:
                manifest = read(path) if path.is_file() else {"version": 2, "language": code, "entries": {}}
                selected_folder = resources / audio["folder"]
                legacy_manifest = False
            else:
                path = resources / legacy["manifest"]
                manifest = read(path)
                selected_folder = resources / legacy["folder"]
                legacy_manifest = True
            targets[code] = (pack, manifest, path, selected_folder, legacy_manifest)
            occupied[code] = {
                (native_key(value, pack, legacy_manifest), gender)
                for value, entry in manifest["entries"].items()
                for gender in ("female", "male") if entry.get(gender)
            }
        pack, manifest, path, folder, legacy = targets[code]
        normalized = native_key(text, pack, legacy)
        if not normalized:
            raise ValueError(f"Approved clip normalizes to an empty native key: {key}")
        name = f"starter-hd-{key}"
        if (normalized, gender) in plans[code] and plans[code][normalized, gender][0] != name:
            raise ValueError(f"Multiple approved versions normalize to one {code} native voice slot")
        if (normalized, gender) not in occupied[code]:
            plans[code][normalized, gender] = (name, source)

    count = 0
    for code, updates in plans.items():
        pack, manifest, path, folder, _ = targets[code]
        folder.mkdir(parents=True, exist_ok=True)
        for (normalized, gender), (name, source) in updates.items():
            entry = manifest["entries"].setdefault(normalized, {})
            if pack["audio"].get("requireReviewed") and any(
                entry.get(other) for other in ("female", "male")
            ) and (entry.get("reviewed") is not True or entry.get("listeningReviewed") is False):
                continue
            shutil.copyfile(source, folder / f"{name}.mp3")
            entry.update({gender: name, "reviewed": True, "listeningReviewed": True})
            count += 1
        write(path, manifest)
    print(f"Staged {count} approved V4 iPhone starter MP3s")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pool", required=True, type=Path)
    parser.add_argument("--approvals", required=True, type=Path)
    parser.add_argument("--resources", required=True, type=Path)
    args = parser.parse_args()
    stage(args.pool, args.approvals, args.resources)


if __name__ == "__main__":
    main()
