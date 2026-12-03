import argparse
import csv
from collections import defaultdict
from pathlib import Path
from random import Random

CLASSES = ("akiec", "bcc", "bkl", "df", "mel", "nv", "vasc")
SPLITS = ("train", "validation", "test")


def make_split(rows, seed):
    lesions = defaultdict(list)
    seen_images = set()
    for row in rows:
        lesion_id, image_id, label = (row[key].strip() for key in ("lesion_id", "image_id", "dx"))
        if not lesion_id or not image_id or image_id in seen_images or label not in CLASSES:
            raise ValueError("Invalid or duplicate metadata identifiers or class")
        seen_images.add(image_id)
        lesions[lesion_id].append({"lesion_id": lesion_id, "image_id": image_id, "dx": label})

    by_class = defaultdict(list)
    for lesion_id, images in sorted(lesions.items()):
        labels = {row["dx"] for row in images}
        if len(labels) != 1:
            raise ValueError(f"Conflicting labels for lesion {lesion_id}")
        by_class[labels.pop()].append(images)

    rng = Random(seed)
    result = []
    for label in CLASSES:
        groups = by_class[label]
        if len(groups) < 3:
            raise ValueError(f"Need at least three distinct lesions for {label}")
        rng.shuffle(groups)
        held_out = min(max(1, round(len(groups) * 0.15)), (len(groups) - 1) // 2)
        for index, images in enumerate(groups):
            split = "test" if index < held_out else "validation" if index < 2 * held_out else "train"
            result.extend({**row, "split": split} for row in sorted(images, key=lambda row: row["image_id"]))
    validate_split(result)
    return result


def validate_split(rows):
    grouped_splits = defaultdict(set)
    labels = defaultdict(set)
    seen = set()
    for row in rows:
        lesion = row["lesion_id"]
        image = row["image_id"]
        split = row["split"]
        if not lesion or not image or image in seen or split not in SPLITS:
            raise ValueError("Invalid split manifest")
        grouped_splits[lesion].add(split)
        labels[split].add(row["dx"])
        seen.add(image)
    if any(len(values) > 1 for values in grouped_splits.values()):
        raise ValueError("Lesion leakage across splits")
    if any(labels[split] != set(CLASSES) for split in SPLITS):
        raise ValueError("Every split must contain all seven classes")


def read_split(path):
    with path.open(newline="") as file:
        rows = list(csv.DictReader(file))
    validate_split(rows)
    return rows


def main():
    parser = argparse.ArgumentParser(description="Create a lesion-grouped HAM10000 split.")
    parser.add_argument("metadata", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    with args.metadata.open(newline="", encoding="utf-8-sig") as file:
        first_line = file.readline()
        file.seek(0)
        delimiter = "\t" if "\t" in first_line else ","
        reader = csv.DictReader(file, delimiter=delimiter)
        if not {"image_id", "lesion_id", "dx"}.issubset(reader.fieldnames or []):
            parser.error("Metadata must include image_id, lesion_id, and dx columns")
        rows = make_split(reader, args.seed)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=["lesion_id", "image_id", "dx", "split"])
        writer.writeheader()
        writer.writerows(rows)
    print({split: sum(row["split"] == split for row in rows) for split in SPLITS})


if __name__ == "__main__":
    main()
