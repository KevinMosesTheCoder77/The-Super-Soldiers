"""Replace the lesion guide's example photos with PAD-UFES-20 photos, picked automatically.

Run from the repo root, with the backend's Python environment active:

    python scripts/pick_guide_images.py ~/Downloads/imgs_part_2

For each of the 5 lesion types it looks at that type's photos in the folder you give it, runs the real
model on each, keeps the ones the model classifies correctly, and picks the most confident one that is
at least 500 px across. It skips the photo used in the home page example. The picks are saved over
public/examples/<code>.jpg, which the lesion guide already shows.
"""
import argparse
import csv
import json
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
OUTPUT_SIZE = 600  # pixels, square
MAX_CHECKED = 40  # photos checked per type, to keep it quick


def hero_image_id():
    """The photo already used in the home page example, so the guide doesn't repeat it."""
    try:
        data = json.loads((REPO / "src" / "components" / "skinsight" / "heroExample.json").read_text())
        return data.get("credit", "").split()[-1]
    except (OSError, ValueError, IndexError):
        return ""


def square(image, size):
    """Center-crop to a square and resize. PAD-UFES-20 photos are centered on the lesion."""
    w, h = image.size
    side = min(w, h)
    left, top = (w - side) / 2, (h - side) / 2
    return image.resize((size, size), Image.BICUBIC, box=(left, top, left + side, top + side))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("images_dir", help="folder with PAD-UFES-20 .png files, e.g. ~/Downloads/imgs_part_2")
    parser.add_argument("--model", default="artifacts/padufes20-from-ham10000-v1", help="model folder")
    parser.add_argument("--min-size", type=int, default=500, help="minimum width/height in pixels")
    parser.add_argument("--only", nargs="+", choices=sorted(CODES.values()), help="re-pick only these types, e.g. --only akiec")
    parser.add_argument("--skip", nargs="+", default=[], help="photo names to never pick, e.g. --skip PAT_123_456_789")
    args = parser.parse_args()

    from backend.app.predictor import ModelPredictor

    model_dir = (REPO / args.model).resolve()
    images_dir = Path(args.images_dir).expanduser()
    with open(model_dir / "split.csv", newline="") as f:
        rows = list(csv.DictReader(f))
    skip = {hero_image_id(), *(Path(name).stem for name in args.skip)}

    predictor = ModelPredictor(model_dir)
    out_dir = REPO / "public" / "examples"
    out_dir.mkdir(parents=True, exist_ok=True)
    picked = {}

    for dx, code in CODES.items():
        if args.only and code not in args.only:
            continue
        paths = [images_dir / f"{r['image_id']}.png" for r in rows if r["dx"] == dx and r["image_id"] not in skip]
        paths = [p for p in paths if p.exists()][:MAX_CHECKED]
        best = None
        for path in paths:
            image = Image.open(path).convert("RGB")
            if min(image.size) < args.min_size:
                continue
            top = predictor.predict(image).scores[0]
            if top.category == code and (best is None or top.score > best[0]):
                best = (top.score, path, image)
        if best is None:
            print(f"  {code:>6}: no suitable photo in this folder, kept the current image")
            continue
        square(best[2], OUTPUT_SIZE).save(out_dir / f"{code}.jpg", quality=90)
        picked[code] = best[1].stem
        print(f"  {code:>6}: {best[1].name} (model score {best[0] * 100:.1f}%)")

    wanted = len(args.only) if args.only else 5
    print(f"Replaced {len(picked)} of {wanted} guide images in public/examples/. Refresh the home page.")
    if len(picked) < wanted:
        print("For the rest, run this again with another PAD-UFES-20 image folder.")


if __name__ == "__main__":
    main()
