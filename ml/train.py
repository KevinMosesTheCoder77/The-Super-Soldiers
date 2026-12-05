import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
from random import seed
import re
import shutil
from time import monotonic

import torch
import torchvision
from torch.utils.data import DataLoader

from .data import index_images, LesionImages
from .metrics import classification_metrics
from .model import make_model
from .preprocess import CONFIG, image_transform
from .split import CLASSES, read_split


def predict_batches(model, loader, device, loss=None):
    model.eval()
    actual, predicted = [], []
    loss_total = 0.0
    with torch.inference_mode():
        for images, labels in loader:
            actual.extend(labels.tolist())
            logits = model(images.to(device))
            predicted.extend(logits.argmax(dim=1).cpu().tolist())
            if loss is not None:
                loss_total += loss(logits, labels.to(device)).item()
    if loss is not None:
        return actual, predicted, loss_total / len(actual)
    return actual, predicted


def export_bundle(directory, model, version, args, best, epoch):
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
        "selected_epoch": epoch,
        "training_batch_size": args.batch_size,
        "frozen_feature_epochs": args.head_epochs,
        "sha256": {
            name: hashlib.sha256((directory / name).read_bytes()).hexdigest()
            for name in ("weights.pt", "classes.json", "preprocessing.json", "split.csv")
        },
    })


def main():
    parser = argparse.ArgumentParser(description="Train EfficientNet-B0 on HAM10000.")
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
    parser.add_argument("--device", choices=("auto", "cuda", "mps", "cpu"), default="auto")
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9._-]{1,80}", args.version) or args.version in {".", ".."}:
        parser.error("Use a simple model version")
    if not 1 <= args.head_epochs <= args.epochs or args.batch_size < 1:
        parser.error("Invalid epoch or batch size configuration")

    seed(args.seed)
    torch.manual_seed(args.seed)
    available = {"cuda": torch.cuda.is_available(), "mps": torch.backends.mps.is_available(), "cpu": True}
    selected = next(name for name, supported in available.items() if supported) if args.device == "auto" else args.device
    if not available[selected]:
        parser.error(f"The requested device {selected} is unavailable")
    device = torch.device(selected)
    print(f"Training on {device}", flush=True)
    rows = read_split(args.split)
    paths = index_images(args.images)
    train_rows = [row for row in rows if row["split"] == "train"]
    validation_rows = [row for row in rows if row["split"] == "validation"]
    train = LesionImages(train_rows, paths, image_transform(CONFIG, training=True))
    validation = DataLoader(LesionImages(validation_rows, paths, image_transform(CONFIG)), batch_size=args.batch_size)
    counts = Counter(row["dx"] for row in train_rows)
    weights = torch.tensor([len(train_rows) / (len(CLASSES) * counts[label]) for label in CLASSES], device=device)
    criterion = torch.nn.CrossEntropyLoss(weight=weights)
    model = make_model(len(CLASSES), pretrained=not args.resume).to(device)
    optimizer = torch.optim.AdamW([
        {"params": model.features.parameters(), "lr": 1e-4},
        {"params": model.classifier.parameters(), "lr": 1e-3},
    ])

    directory = args.output / args.version
    directory.mkdir(parents=True, exist_ok=args.resume)
    checkpoint = directory / "training-checkpoint.pt"
    signature = {
        "split_sha256": hashlib.sha256(args.split.read_bytes()).hexdigest(),
        "seed": args.seed, "batch_size": args.batch_size,
        "head_epochs": args.head_epochs, "revision": args.revision,
    }
    best, start, history = -1.0, 0, []
    if args.resume:
        state = torch.load(checkpoint, map_location="cpu", weights_only=True)
        if state["signature"] != signature:
            raise ValueError("Checkpoint and training settings do not match")
        model.load_state_dict(state["model"])
        optimizer.load_state_dict(state["optimizer"])
        best, start = state["best"], state["epoch"] + 1
        history = state.get("history", [])
    report_loss = torch.nn.CrossEntropyLoss(reduction="sum")
    history_path = directory / "training-history.json"
    if history:
        history_path.write_text(json.dumps(history, indent=2) + "\n")
    started = monotonic()
    for epoch in range(start, args.epochs):
        print(f"Starting epoch {epoch + 1}/{args.epochs}", flush=True)
        torch.manual_seed(args.seed + epoch)
        train_loader = DataLoader(train, batch_size=args.batch_size, shuffle=True)
        model.train()
        frozen = epoch < args.head_epochs
        model.features.requires_grad_(not frozen)
        model.features.train(not frozen)
        train_labels, train_predictions = [], []
        train_loss_total = 0.0
        for step, (images, labels) in enumerate(train_loader, start=1):
            optimizer.zero_grad()
            targets = labels.to(device)
            logits = model(images.to(device))
            loss = criterion(logits, targets)
            detached = logits.detach()
            train_labels.extend(labels.tolist())
            train_predictions.extend(detached.argmax(dim=1).cpu().tolist())
            train_loss_total += report_loss(detached, targets).item()
            loss.backward()
            optimizer.step()
            if step == 1 or step % 25 == 0 or step == len(train_loader):
                print(
                    f"Epoch {epoch + 1}/{args.epochs} | batch {step}/{len(train_loader)} "
                    f"| weighted batch loss {loss.item():.4f} | elapsed {monotonic() - started:.0f}s",
                    flush=True,
                )

        labels, predictions, validation_loss = predict_batches(model, validation, device, report_loss)
        train_metrics = classification_metrics(train_labels, train_predictions, CLASSES)
        validation_metrics = classification_metrics(labels, predictions, CLASSES)
        entry = {
            "epoch": epoch + 1,
            "elapsed_seconds": round(monotonic() - started, 1),
            "train_loss": train_loss_total / len(train_labels),
            "train_accuracy": train_metrics["accuracy"],
            "train_macro_f1": train_metrics["macro_f1"],
            "validation_loss": validation_loss,
            "validation_accuracy": validation_metrics["accuracy"],
            "validation_macro_f1": validation_metrics["macro_f1"],
        }
        history.append(entry)
        print(" | ".join(f"{name}={value:.4f}" if name != "epoch" else f"epoch={value}"
                         for name, value in entry.items()), flush=True)
        score = validation_metrics["macro_f1"]
        if score > best:
            best = score
            export_bundle(directory, model, args.version, args, best, epoch + 1)
            print(f"Saved best weights for epoch {epoch + 1}: {directory / 'weights.pt'}", flush=True)
        temporary = checkpoint.with_suffix(".tmp")
        torch.save({
            "model": model.state_dict(), "optimizer": optimizer.state_dict(),
            "best": best, "epoch": epoch, "signature": signature, "history": history,
        }, temporary)
        temporary.replace(checkpoint)
        history_tmp = history_path.with_suffix(".tmp")
        history_tmp.write_text(json.dumps(history, indent=2) + "\n")
        history_tmp.replace(history_path)
        print(f"Saved resume checkpoint for epoch {epoch + 1}: {checkpoint}", flush=True)


if __name__ == "__main__":
    main()
