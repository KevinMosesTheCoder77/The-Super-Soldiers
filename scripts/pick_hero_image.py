"""Pick a test-set photo for the home page example automatically, then make the example from it.

Run from the repo root, with the backend's Python environment active:

    python scripts/pick_hero_image.py ~/Downloads/imgs_part_2

It looks at test-set photos of one diagnosis (default: nevus) that are in the folder you give it,
runs the real model on each, keeps the ones the model classifies correctly, and picks the most
confident one that is at least 600 px across. Then it runs make_hero_example.py on that photo.
"""
import argparse
import csv
import subprocess
import sys
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO))

CODES = {
    "melanoma": "mel",
    "nevus": "nv",
    "basal_cell_carcinoma": "bcc",
    "actinic_keratosis_intraepidermal_carcinoma": "akiec",
    "benign_keratosis_like": "bkl",
}
LABELS = {
    "melanoma": "Melanoma",
    "nevus": "Melanocytic nevus (mole)",
    "basal_cell_carcinoma": "Basal cell carcinoma",
    "actinic_keratosis_intraepidermal_carcinoma": "Actinic keratosis / intraepidermal carcinoma",
    "benign_keratosis_like": "Benign keratosis-like lesion",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("images_dir", help="folder with PAD-UFES-20 .png files, e.g. ~/Downloads/imgs_part_2")
    parser.add_argument("--dx", default="nevus", choices=sorted(CODES), help="diagnosis to pick from")
    parser.add_argument("--model", default="artifacts/padufes20-from-ham10000-v1", help="model folder")
    parser.add_argument("--min-size", type=int, default=600, help="preferred minimum width/height in pixels")
    args = parser.parse_args()

    from backend.app.predictor import ModelPredictor

    model_dir = (REPO / args.model).resolve()
    images_dir = Path(args.images_dir).expanduser()
    with open(model_dir / "split.csv", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r["split"] == "test" and r["dx"] == args.dx]
    candidates = [images_dir / f"{r['image_id']}.png" for r in rows]
    candidates = [p for p in candidates if p.exists()]
    if not candidates:
        sys.exit(f"No test-set '{args.dx}' photos found in {images_dir}. Try another --dx or another zip.")

    print(f"Checking {len(candidates)} test-set '{args.dx}' photos…")
    predictor = ModelPredictor(model_dir)
    correct = []
    for path in candidates:
        image = Image.open(path).convert("RGB")
        top = predictor.predict(image).scores[0]
        if top.category == CODES[args.dx]:
            correct.append((min(image.size) >= args.min_size, top.score, path))

    print(f"The model got {len(correct)} of {len(candidates)} right.")
    if not correct:
        sys.exit("None were classified correctly. Try another --dx (e.g. --dx basal_cell_carcinoma).")

    correct.sort(key=lambda c: (c[0], c[1]), reverse=True)
    big_enough, score, best = correct[0]
    print(f"Picked {best.name} (model score {score * 100:.1f}%{'' if big_enough else ', smaller than preferred'}).")

    sys.stdout.flush()
    subprocess.run(
        [
            sys.executable,
            str(REPO / "scripts" / "make_hero_example.py"),
            str(best),
            "--model", args.model,
            "--true-label", LABELS[args.dx],
            "--credit", f"PAD-UFES-20 test image {best.stem}",
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
