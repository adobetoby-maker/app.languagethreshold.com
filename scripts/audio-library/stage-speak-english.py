"""Stage finished English Speak recordings for web or one native app."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
from shutil import copy2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventory", type=Path)
    parser.add_argument("rendered", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--surface", required=True, choices=("web", "v4", "v6"))
    parser.add_argument("--allow-partial", action="store_true")
    parser.add_argument("--voice", choices=("af_heart", "am_michael"), default="af_heart")
    parser.add_argument("--merge", action="store_true", help="Add clips to a matching existing local preview pack")
    args = parser.parse_args()
    inventory = json.loads(args.inventory.read_text())
    provenance = json.loads((args.rendered / "recording-source.json").read_text())
    if provenance["voice"] != args.voice or provenance["locale"] != "en-US":
        parser.error("Expected the selected en-US Kokoro Speak recording set")
    selected = {
        sha256(row["text"].encode()).hexdigest()
        for row in inventory["cues"]
        if args.surface in row["sources"]
    }
    if not selected:
        parser.error("No cues matched this surface")
    paths = {key: args.rendered / "clips" / f"{key}.mp3" for key in selected}
    missing = {key for key, p in paths.items() if not p.is_file() or p.stat().st_size < 500}
    if missing and not args.allow_partial:
        parser.error(f"{len(missing)} of {len(selected)} recordings are still missing")
    if args.destination.exists():
        receipt = args.destination / "recording-source.json"
        if not args.merge or not receipt.is_file() or json.loads(receipt.read_text()) != provenance:
            parser.error("Existing destination is not a matching pack. Use a fresh destination.")
    destination = args.destination
    clips = destination / "clips"
    clips.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    for key in sorted(selected - missing):
        clip = paths[key]
        temp = clips / (clip.name + ".part")
        copy2(clip, temp)
        temp.replace(clips / clip.name)
        total_bytes += clip.stat().st_size
    if args.surface == "web":
        shards = destination / "index"
        shards.mkdir(exist_ok=True)
        index = defaultdict(list)
        for clip in sorted(clips.glob("*.mp3")):
            index[clip.stem[:2]].append(clip.stem)
        for prefix, keys in index.items():
            shard = shards / f"{prefix}.json"
            temp = shard.with_suffix(".json.part")
            temp.write_text(json.dumps(keys) + "\n")
            temp.replace(shard)
    (destination / "recording-source.json").write_text(json.dumps(provenance, indent=2) + "\n")
    print(json.dumps({"surface": args.surface, "clips": len(selected - missing), "missing": len(missing), "bytes": total_bytes}))


if __name__ == "__main__":
    main()
