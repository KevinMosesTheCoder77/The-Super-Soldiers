import argparse
import csv
from collections import defaultdict
from pathlib import Path

from sklearn.model_selection import StratifiedGroupKFold

from .labels import CLASSES, DATASET_LABEL_MAPS, normalize_label

SPLITS = ("train", "validation", "test")


def normalize_rows(rows, dataset):
    normalized = []
    excluded = defaultdict(int)
    seen_images = set()

    if dataset not in DATASET_LABEL_MAPS:
        raise ValueError(f"Unsupported dataset: {dataset}")

    for row in rows:
        try:
            group_id = row.get("group_id", row.get("lesion_id", "")).strip()
            image_id = row["image_id"].strip()
            source_label = row["dx"].strip()
        except (KeyError, AttributeError):
            raise ValueError("Metadata must include a group ID, image_id, and dx") from None
        if Path(image_id).suffix.casefold() in {".jpg", ".jpeg", ".png", ".webp"}:
            image_id = Path(image_id).stem
        if not group_id or not image_id or image_id in seen_images:
            raise ValueError("Invalid or duplicate metadata identifiers")
        seen_images.add(image_id)

        if not source_label:
            excluded["<missing>"] += 1
            continue
        label = normalize_label(dataset, source_label)
        if label is None:
            excluded[source_label] += 1
        else:
            normalized.append({"group_id": group_id, "image_id": image_id, "dx": label})

    return normalized, dict(sorted(excluded.items()))


def make_split(rows, seed, dataset="ham10000"):
    normalized, _ = normalize_rows(rows, dataset)
    return _make_split(normalized, seed)


def _make_split(rows, seed):
    if not rows:
        raise ValueError("No supported images remain after label mapping and filtering")

    ordered_rows = sorted(rows, key=lambda row: (
        row.get("group_id", row.get("lesion_id", "")), row["image_id"]
    ))
    groups_by_class = defaultdict(set)
    seen_images = set()
    for row in ordered_rows:
        group_id = row.get("group_id", row.get("lesion_id", "")).strip()
        image_id = row["image_id"].strip()
        label = row["dx"].strip()
        if not group_id or not image_id or image_id in seen_images or label not in CLASSES:
            raise ValueError("Invalid or duplicate metadata identifiers or class")
        seen_images.add(image_id)
        groups_by_class[label].add(group_id)
    for label in CLASSES:
        if len(groups_by_class[label]) < 5:
            raise ValueError(f"Need at least five distinct groups for {label}")

    labels = [row["dx"] for row in ordered_rows]
    groups = [row.get("group_id", row.get("lesion_id", "")) for row in ordered_rows]
    for attempt in range(20):
        splitter = StratifiedGroupKFold(
            n_splits=5, shuffle=True, random_state=seed + attempt
        )
        result = [None] * len(ordered_rows)
        for fold, (_, indices) in enumerate(splitter.split(ordered_rows, labels, groups)):
            split = "test" if fold == 0 else "validation" if fold == 1 else "train"
            for index in indices:
                result[index] = {**ordered_rows[index], "split": split}
        if all(
            {row["dx"] for row in result if row["split"] == split} == set(CLASSES)
            for split in SPLITS
        ):
            validate_split(result)
            return result
    raise ValueError(
        "Could not create group-disjoint train, validation, and test splits "
        "with all five shared classes after 20 deterministic attempts"
    )


def validate_split(rows):
    grouped_splits = defaultdict(set)
    labels = defaultdict(set)
    seen = set()
    for row in rows:
        group_id = row.get("group_id", row.get("lesion_id"))
        image = row["image_id"]
        split = row["split"]
        if not group_id or not image or image in seen or split not in SPLITS:
            raise ValueError("Invalid split manifest")
        grouped_splits[group_id].add(split)
        labels[split].add(row["dx"])
        seen.add(image)
    if any(len(values) > 1 for values in grouped_splits.values()):
        raise ValueError("Group leakage across splits")
    if any(labels[split] != set(CLASSES) for split in SPLITS):
        raise ValueError("Every split must contain all five shared classes")


def read_split(path):
    with path.open(newline="") as file:
        rows = list(csv.DictReader(file))
    validate_split(rows)
    return rows


def read_metadata(
    path, image_column, group_column, label_column, filter_column=None, filter_value=None
):
    with path.open(newline="", encoding="utf-8-sig") as file:
        first_line = file.readline()
        file.seek(0)
        delimiter = "\t" if "\t" in first_line else ","
        reader = csv.DictReader(file, delimiter=delimiter)
        columns = {image_column, group_column, label_column}
        if filter_column:
            columns.add(filter_column)
        if not columns.issubset(reader.fieldnames or []):
            raise ValueError(f"Metadata must include columns: {', '.join(sorted(columns))}")
        if bool(filter_column) != bool(filter_value):
            raise ValueError("Set both filter_column and filter_value to filter metadata rows")
        rows = []
        filtered = 0
        for row in reader:
            if filter_column and (row[filter_column] or "").strip().casefold() != filter_value.strip().casefold():
                filtered += 1
                continue
            rows.append({
                "group_id": row[group_column],
                "image_id": row[image_column],
                "dx": row[label_column],
            })
        return rows, filtered


def main():
    parser = argparse.ArgumentParser(description="Create a group-safe shared-class dataset split.")
    parser.add_argument("metadata", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--dataset", choices=DATASET_LABEL_MAPS, default="ham10000")
    parser.add_argument("--image-column", default="image_id")
    parser.add_argument(
        "--group-column", "--lesion-column", dest="group_column", default="lesion_id"
    )
    parser.add_argument("--label-column", default="dx")
    parser.add_argument("--filter-column")
    parser.add_argument("--filter-value")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    try:
        rows, filtered = read_metadata(
            args.metadata,
            args.image_column,
            args.group_column,
            args.label_column,
            args.filter_column,
            args.filter_value,
        )
        normalized, excluded = normalize_rows(rows, args.dataset)
        result = _make_split(normalized, args.seed)
    except ValueError as error:
        parser.error(str(error))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=["group_id", "image_id", "dx", "split"])
        writer.writeheader()
        writer.writerows(result)
    print({
        "dataset": args.dataset,
        "included_images": len(result),
        "filtered_images_by_metadata": filtered,
        "excluded_images_by_label": excluded,
        "splits": {split: sum(row["split"] == split for row in result) for split in SPLITS},
    })


if __name__ == "__main__":
    main()
