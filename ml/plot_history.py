"""Plot the recorded learning curves for a completed or interrupted run."""
import argparse
import json
from pathlib import Path

from matplotlib import pyplot as plt


def plot_history(history_path, output_path):
    history = json.loads(history_path.read_text())
    if not history:
        raise ValueError("No completed epochs are available to plot")
    epochs = [row["epoch"] for row in history]
    figure, axes = plt.subplots(1, 3, figsize=(13, 3.5), layout="constrained")
    for axis, metric, title in zip(axes, ("loss", "accuracy", "macro_f1"), ("Loss", "Accuracy", "Macro F1")):
        for split in ("train", "validation"):
            axis.plot(epochs, [row[f"{split}_{metric}"] for row in history], marker="o", label=split)
        axis.set(title=title, xlabel="Epoch")
        axis.legend()
    figure.savefig(output_path, dpi=150)
    plt.close(figure)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    args = parser.parse_args()
    plot_history(args.bundle / "training-history.json", args.bundle / "training-curves.png")


if __name__ == "__main__":
    main()
