"""Pack both Speak voices into versioned byte-range audio assets for the web."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("library", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
inventory = json.loads((args.library / "inventory.json").read_text())
shards = defaultdict(list)
for row in inventory["cues"]:
    if "web" in row["sources"]:
        key = sha256(row["text"].encode()).hexdigest()
        shards[key[:2]].append(key)

for gender, source in (("female", "pack"), ("male", "pack-male")):
    dest = args.output / gender
    dest.mkdir(parents=True, exist_ok=True)
    for prefix, keys in sorted(shards.items()):
        audio = bytearray()
        index = {}
        for key in sorted(keys):
            clip = (args.library / source / "clips" / f"{key}.mp3").read_bytes()
            if len(clip) < 500:
                raise ValueError(f"Invalid {gender} clip {key}")
            index[key] = [len(audio), len(clip)]
            audio.extend(clip)
        (dest / f"{prefix}.bin").write_bytes(audio)
        (dest / f"{prefix}.json").write_text(json.dumps(index, separators=(",", ":")) + "\n")
    print(gender, sum(map(len, shards.values())), "clips,", len(shards), "shards", flush=True)
