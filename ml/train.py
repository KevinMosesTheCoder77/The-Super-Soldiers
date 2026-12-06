import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
from random import seed
import re
import shutil

import torch
import torchvision
from torch.utils.data import DataLoader

from .data import index_images, LesionImages
from .labels import CLASSES
from .metrics import classification_metrics
from .model import make_model
from .preprocess import CONFIG, image_transform
from .split import read_split


def predict_batches(model, loader, device):
    model.eval()
    actual, predicted = [], []
    with torch.inference_mode():
        for images, labels in loader:
            actual.extend(labels.tolist())
            predicted.extend(model(images.to(device)).argmax(dim=1).cpu().tolist())
    return actual, predicted


def load_initialization(bundle):
    manifest = json.loads((bundle / "manifest.json").read_text())
    if manifest.get("architecture") != "efficientnet_b0" or not manifest.get("version"):
        raise ValueError(f"Invalid initialization model manifest in {bundle}")
    for name in ("classes.json", "preprocessing.json", "weights.pt"):
        digest = hashlib.sha256((bundle / name).read_bytes()).hexdigest()
        if digest != manifest.get("sha256", {}).get(name):
            raise ValueError(f"Initialization model checksum failed for {name} in {bundle}")

    classes = json.loads((bundle / "classes.json").read_text())
    if classes != list(CLASSES):
        raise ValueError(f"Initialization model must use the shared five-class order: {bundle}")
    preprocessing = json.loads((bundle / "preprocessing.json").read_text())
    if preprocessing != CONFIG:
        raise ValueError(f"Initialization model uses incompatible preprocessing: {bundle}")
    weights = torch.load(bundle / "weights.pt", map_location="cpu", weights_only=True)
    return weights, {
        "version": manifest["version"],
        "weights_sha256": manifest["sha256"]["weights.pt"],
    }


def export_bundle(directory, model, version, args, best):
    def write(name, value):
        (directory / name).write_text(json.dumps(value, indent=2) + "\n")

    weights = {name: tensor.detach().cpu() for name, tensor in model.state_dict().items()}
    torch.save(weights, directory / "weights.pt")
    write("preprocessing.json", CONFIG)
    write("classes.json", CLASSES)
    shutil.copyfile(args.split, directory / "split.csv")
    write("manifest.json", {
        "architecture": "efficientnet_b0",
        "version": version,
        "torch_version": torch.__version__,
        "torchvision_version": torchvision.__version__,
        "training_revision": args.revision,
        "training_seed": args.seed,
        "split_seed": args.split_seed,
        "split_file": "split.csv",
        "validation_macro_f1": best,
        "initialization": args.initialization,
        "sha256": {
            name: hashlib.sha256((directory / name).read_bytes()).hexdigest()
            for name in ("weights.pt", "classes.json", "preprocessing.json", "split.csv")
        },
    })


def main():
    parser = argparse.ArgumentParser(description="Train EfficientNet-B0 on a shared-class skin lesion split.")
    parser.add_argument("--images", type=Path, required=True)
    parser.add_argument("--split", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--version", required=True)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--split-seed", type=int, default=42)
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--head-epochs", type=int, default=2)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--initialize-from", type=Path)
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9._-]{1,80}", args.version) or args.version in {".", ".."}:
        parser.error("Use a simple model version")
    if not 1 <= args.head_epochs <= args.epochs or args.batch_size < 1:
        parser.error("Invalid epoch or batch size configuration")
    directory = args.output / args.version
    if args.resume:
        if not (directory / "training-checkpoint.pt").is_file():
            parser.error(f"No resumable checkpoint found in {directory}")
    elif directory.exists():
        parser.error(f"Output already exists: {directory}; choose a new version to preserve it")
    if args.initialize_from and directory.resolve() == args.initialize_from.resolve():
        parser.error("Choose an output version different from the initialization bundle")

    seed(args.seed)
    torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training on {device}")
    rows = read_split(args.split)
    paths = index_images(args.images)
    train_rows = [row for row in rows if row["split"] == "train"]
    validation_rows = [row for row in rows if row["split"] == "validation"]
    train = LesionImages(train_rows, paths, image_transform(CONFIG, training=True))
    validation = DataLoader(LesionImages(validation_rows, paths, image_transform(CONFIG)), batch_size=args.batch_size)
    counts = Counter(row["dx"] for row in train_rows)
    weights = torch.tensor([len(train_rows) / (len(CLASSES) * counts[label]) for label in CLASSES], device=device)
    criterion = torch.nn.CrossEntropyLoss(weight=weights)
    initial_weights, args.initialization = (
        load_initialization(args.initialize_from) if args.initialize_from else (None, None)
    )
    model = make_model(
        len(CLASSES), pretrained=not args.resume and initial_weights is None
    ).to(device)
    if initial_weights is not None:
        model.load_state_dict(initial_weights)
    optimizer = torch.optim.AdamW([
        {"params": model.features.parameters(), "lr": 1e-4},
        {"params": model.classifier.parameters(), "lr": 1e-3},
    ])

    directory.mkdir(parents=True, exist_ok=args.resume)
    checkpoint = directory / "training-checkpoint.pt"
    signature = {
        "split_sha256": hashlib.sha256(args.split.read_bytes()).hexdigest(),
        "seed": args.seed, "batch_size": args.batch_size,
        "head_epochs": args.head_epochs, "revision": args.revision,
        "initialization": args.initialization,
    }
    best, start = -1.0, 0
    if args.resume:
        state = torch.load(checkpoint, map_location="cpu", weights_only=True)
        if state["signature"] != signature:
            raise ValueError("Checkpoint and training settings do not match")
        model.load_state_dict(state["model"])
        optimizer.load_state_dict(state["optimizer"])
        best, start = state["best"], state["epoch"] + 1
    for epoch in range(start, args.epochs):
        torch.manual_seed(args.seed + epoch)
        train_loader = DataLoader(train, batch_size=args.batch_size, shuffle=True)
        model.train()
        frozen = epoch < args.head_epochs
        model.features.requires_grad_(not frozen)
        model.features.train(not frozen)
        for images, labels in train_loader:
            optimizer.zero_grad()
            loss = criterion(model(images.to(device)), labels.to(device))
            loss.backward()
            optimizer.step()

        labels, predictions = predict_batches(model, validation, device)
        score = classification_metrics(labels, predictions, CLASSES)["macro_f1"]
        print(f"epoch={epoch + 1} validation_macro_f1={score:.4f}")
        if score > best:
            best = score
            export_bundle(directory, model, args.version, args, best)
        temporary = checkpoint.with_suffix(".tmp")
        torch.save({
            "model": model.state_dict(), "optimizer": optimizer.state_dict(),
            "best": best, "epoch": epoch, "signature": signature,
        }, temporary)
        temporary.replace(checkpoint)


if __name__ == "__main__":
    main()
