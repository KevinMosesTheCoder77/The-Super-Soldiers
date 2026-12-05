"""Validate the images referenced by a frozen split before training."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

from PIL import Image, UnidentifiedImageError

from .data import index_images
from .split import CLASSES, SPLITS, read_split


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--images", type=Path, required=True)
    parser.add_argument("--split", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    rows = read_split(args.split)
    images = index_images(args.images)
    by_hash = {}
    counts = {split: Counter() for split in SPLITS}
    for row in rows:
        image_id, label, split = (row[key] for key in ("image_id", "dx", "split"))
        if image_id not in images:
            raise ValueError(f"Missing JPEG for {image_id}")
        path = images[image_id]
        try:
            with Image.open(path) as image:
                if image.format != "JPEG":
                    raise ValueError(f"Expected JPEG for {image_id}")
                image.load()
        except (UnidentifiedImageError, OSError) as error:
            raise ValueError(f"Unreadable image: {image_id}") from error
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        prior = by_hash.setdefault(digest, row)
        if prior["split"] != split or prior["dx"] != label:
            raise ValueError(f"Duplicate content crosses splits or has conflicting labels: {prior['image_id']} and {image_id}")
        counts[split][label] += 1

    report = {
        "images": len(rows),
        "lesions": len({row["lesion_id"] for row in rows}),
        "extra_jpegs": len(images) - len(rows),
        "duplicate_files_within_split": len(rows) - len(by_hash),
        "class_counts": {split: {label: counts[split][label] for label in CLASSES} for split in SPLITS},
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
