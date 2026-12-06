import hashlib
import json
from pathlib import Path

import torch
from torch.utils.data import DataLoader

from .data import LesionImages, index_images
from .labels import CLASSES
from .metrics import classification_metrics
from .model import make_model
from .preprocess import image_transform
from .split import read_split
from .train import predict_batches

DATASETS = ("ham10000", "bcn20000", "pad-ufes-20")


def load_bundle(directory):
    manifest = json.loads((directory / "manifest.json").read_text())
    if manifest.get("architecture") != "efficientnet_b0" or not manifest.get("version"):
        raise ValueError(f"Invalid model manifest in {directory}")
    for name in ("classes.json", "preprocessing.json", "weights.pt", "split.csv"):
        digest = hashlib.sha256((directory / name).read_bytes()).hexdigest()
        if digest != manifest["sha256"][name]:
            raise ValueError(f"Model artifact checksum failed for {name} in {directory}")

    classes = json.loads((directory / "classes.json").read_text())
    if classes != list(CLASSES):
        raise ValueError(f"Unexpected shared class order in {directory}")
    preprocessing = json.loads((directory / "preprocessing.json").read_text())
    model = make_model(len(classes))
    model.load_state_dict(
        torch.load(directory / "weights.pt", map_location="cpu", weights_only=True)
    )
    model.eval()
    return manifest["version"], classes, preprocessing, model


def _evaluate(model, classes, preprocessing, test_rows, image_paths, image_root):
    missing = sorted({row["image_id"] for row in test_rows} - set(image_paths))
    if missing:
        raise FileNotFoundError(
            f"{len(missing)} test images are missing from {image_root}; first missing ID: {missing[0]}"
        )
    dataset = LesionImages(test_rows, image_paths, image_transform(preprocessing), classes)
    actual, predicted = predict_batches(
        model, DataLoader(dataset, batch_size=32), torch.device("cpu")
    )
    return {
        "test_images": len(actual),
        "metrics": classification_metrics(actual, predicted, classes),
    }


def run_matrix(bundles, image_roots, output_path):
    if not bundles or not set(DATASETS).issubset(bundles):
        raise ValueError(
            f"Provide model bundles including the baseline datasets: {', '.join(DATASETS)}"
        )
    if set(image_roots) != set(DATASETS):
        raise ValueError(f"Provide exactly these image roots: {', '.join(DATASETS)}")

    test_rows = {
        name: [
            row for row in read_split(bundles[name] / "split.csv")
            if row["split"] == "test"
        ]
        for name in DATASETS
    }
    image_paths = {name: index_images(image_roots[name]) for name in DATASETS}
    results = {}
    model_names = list(bundles)
    for model_name, bundle in bundles.items():
        version, classes, preprocessing, model = load_bundle(bundle)
        evaluations = {}
        for tested_on in DATASETS:
            evaluations[tested_on] = _evaluate(
                model, classes, preprocessing, test_rows[tested_on],
                image_paths[tested_on], image_roots[tested_on]
            )
        results[model_name] = {
            "model_version": version,
            "evaluations": evaluations,
        }

    accuracy_matrix = {
        model_name: {
            tested_on: results[model_name]["evaluations"][tested_on]["metrics"]["accuracy"]
            for tested_on in DATASETS
        }
        for model_name in model_names
    }
    macro_f1_matrix = {
        model_name: {
            tested_on: results[model_name]["evaluations"][tested_on]["metrics"]["macro_f1"]
            for tested_on in DATASETS
        }
        for model_name in model_names
    }
    report = {
        "class_order": list(CLASSES),
        "datasets": list(DATASETS),
        "models": model_names,
        "results": results,
        "accuracy_matrix": accuracy_matrix,
        "macro_f1_matrix": macro_f1_matrix,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(report, indent=2) + "\n")
    return report
