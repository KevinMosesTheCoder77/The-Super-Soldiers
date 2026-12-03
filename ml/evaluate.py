import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

import torch
from torch.utils.data import DataLoader

from .data import index_images, LesionImages
from .metrics import classification_metrics
from .model import make_model
from .preprocess import image_transform
from .split import CLASSES, read_split
from .train import predict_batches


def main():
    parser = argparse.ArgumentParser(description="Evaluate a frozen SkinSight model and the majority baseline.")
    parser.add_argument("--images", type=Path, required=True)
    parser.add_argument("--bundle", type=Path, required=True)
    args = parser.parse_args()
    bundle = args.bundle
    manifest = json.loads((bundle / "manifest.json").read_text())
    for name in ("split.csv", "classes.json", "preprocessing.json", "weights.pt"):
        if hashlib.sha256((bundle / name).read_bytes()).hexdigest() != manifest["sha256"][name]:
            raise ValueError(f"Checksum mismatch: {name}")
    classes = json.loads((bundle / "classes.json").read_text())
    if len(classes) != len(CLASSES) or set(classes) != set(CLASSES):
        raise ValueError("Invalid bundle class order")
    config = json.loads((bundle / "preprocessing.json").read_text())
    rows = read_split(bundle / "split.csv")
    test = LesionImages([row for row in rows if row["split"] == "test"], index_images(args.images), image_transform(config), classes)
    model = make_model(len(classes))
    model.load_state_dict(torch.load(bundle / "weights.pt", map_location="cpu", weights_only=True))
    labels, predictions = predict_batches(model, DataLoader(test, batch_size=32), torch.device("cpu"))
    counts = Counter(row["dx"] for row in rows if row["split"] == "train")
    majority = max(classes, key=counts.get)
    report = {
        "model_version": manifest["version"],
        "weights_sha256": manifest["sha256"]["weights.pt"],
        "test_images": len(labels),
        "model": classification_metrics(labels, predictions, classes),
        "majority_class": majority,
        "baseline": classification_metrics(labels, [classes.index(majority)] * len(labels), classes),
    }
    (bundle / "evaluation.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
