"""Prepare the web and V4 Samoan recording list and check Chirp HD availability without synthesis.

Use --project to check the live Google catalog or --voices-json for a saved voices.list response.
The CSV is a script for recording and language review, never a claim of audio coverage.
"""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import unicodedata
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
LOCALE = "sm-AS"
COURSE = "samoan-basics"


def voices(project, saved):
    if saved:
        return json.loads(saved.read_text())["voices"]
    token = subprocess.check_output(["gcloud", "auth", "application-default", "print-access-token"], text=True)
    req = urllib.request.Request("https://texttospeech.googleapis.com/v1/voices",
        headers={"Authorization": "Bearer " + token.strip(), "x-goog-user-project": project})
    with urllib.request.urlopen(req, timeout=25) as response:
        return json.load(response)["voices"]


def inventory(module):
    texts = {}
    for lesson in module["lessons"]:
        for item in lesson["items"] + lesson["passage"]:
            line = unicodedata.normalize("NFC", item["target"].strip())
            if not line:
                raise ValueError(item["id"])
            # Keep marks, case and sentence punctuation. Homographs share a clip and carry all glosses.
            key = sha256((LOCALE + "\0" + line).encode()).hexdigest()
            record = texts.setdefault(line, dict(key=key, text=line, glosses=[], lessons=[], itemIds=[]))
            for prop, value in (("glosses", item["native"]), ("lessons", lesson["number"]), ("itemIds", item["id"])):
                if value not in record[prop]:
                    record[prop].append(value)
    return list(texts.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--project")
    mode.add_argument("--voices-json", type=Path)
    parser.add_argument("--v4-resources", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    web = json.loads((ROOT / f"content/language-packs/sm/{COURSE}.json").read_text())
    app = json.loads((args.v4_resources / "Languages/sm/core60_sm.json").read_text())
    module = web["module"]
    native = next(m for m in app["modules"] if m["id"] == COURSE)
    if (module != native or web["packVersion"] != app["packVersion"] or app["pack"]["variety"]["tag"] != LOCALE
            or web["languageCode"] != "sm" or web["nativeCode"] != "en"):
        raise ValueError("Web and V4 must have the same Samoan content before recording")
    records = inventory(module)
    catalog = voices(args.project, args.voices_json)
    candidates = {gender: sorted(v["name"] for v in catalog if LOCALE in v["languageCodes"]
                  and "-Chirp3-HD-" in v["name"] and v["ssmlGender"].lower() == gender)
                  for gender in ("female", "male")}
    stats = dict(locale=LOCALE, packVersion=web["packVersion"], uniqueTexts=len(records),
                 charactersPerVoice=sum(len(r["text"]) for r in records), requestedClips=2*len(records),
                 eligibleVoices=candidates, pairAvailable=all(candidates.values()), listeningReviewed=False)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "queue.json").write_text(json.dumps(dict(**stats, lines=records), ensure_ascii=False, indent=2)+"\n")
    with (args.output / "Samoan-101-recording-list.csv").open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["Samoan", "English", "Lesson numbers", "Female recording ID", "Male recording ID"])
        for r in records:
            writer.writerow([r["text"], " / ".join(r["glosses"]), ", ".join(map(str, r["lessons"])),
                             "sm-AS-female-" + r["key"], "sm-AS-male-" + r["key"]])
    print(json.dumps(stats, ensure_ascii=False))
    if not all(candidates.values()):
        print("BLOCKED. No matching pair of Chirp 3 HD voices. No audio requested.")


if __name__ == "__main__":
    main()
