"""Bundle approved Spanish starter card MP3s using the exact Android catalog text."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil

from sitewide_hd import clip_id, exact, read, write


def stage(pool, approvals, assets):
    cards = {
        exact(item["target"])
        for file in (assets / "courses").glob("*.json")
        for lesson in read(file)["lessons"][:10]
        for item in lesson["items"]
    }
    selected = {}
    for key, expected in read(approvals).items():
        if not re.fullmatch(r"[0-9a-f]{64}", key):
            raise ValueError("Invalid approval identity")
        source = pool / f"{key}.mp3"
        row = read(source.with_suffix(".json"))
        if row["voice"] != "es-US-Chirp3-HD-Aoede" or row["text"] not in cards:
            continue
        if (key != clip_id(row["locale"], row["voice"], row["text"]) or
            row["sha256"] != expected or hashlib.sha256(source.read_bytes()).hexdigest() != expected):
            raise ValueError(f"Approved Android recording identity changed for {key}")
        selected[row["text"]] = source

    folder = assets / "starter-hd"
    index = folder / "recordings.json"
    manifest = read(index) if index.is_file() else {"version": 1, "locale": "es-US", "entries": {}}
    for text, source in sorted(selected.items()):
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, folder / source.name)
        manifest["entries"][text] = source.name
    if selected:
        write(index, manifest)
    print(f"Staged {len(selected)} approved Android starter MP3s")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pool", type=Path, required=True)
    parser.add_argument("--approvals", type=Path, required=True)
    parser.add_argument("--assets", type=Path, required=True)
    args = parser.parse_args()
    stage(args.pool, args.approvals, args.assets)


if __name__ == "__main__":
    main()
