"""Make the home page's "Example result" from a real photo, using the real model.

Run from the repo root, with the backend's Python environment active:

    python scripts/make_hero_example.py path/to/photo.jpg --true-label "Melanoma" --credit "PAD-UFES-20 test image"

Use a photo from the TEST split (see artifacts/<model>/split.csv), so it's an image the model never trained on.
It writes:
    public/examples/hero-original.jpg   the photo, cropped the way the model sees it
    public/examples/hero-heatmap.jpg    the same photo with a Grad-CAM heatmap of where the model looked
    src/components/skinsight/heroExample.json   the model's real scores, shown under the image
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO))

DISPLAY_SIZE = 640  # largest size saved for the website; the model itself works at 224


def model_view(image, preprocessing, size=None):
    """Center-crop the same region the model sees (short side resized, then center crop).

    The crop is taken from the full-resolution photo, so the picture shown on the website stays sharp.
    size: output width and height in pixels (default: the model's crop size).
    """
    resize, crop = preprocessing["resize"], preprocessing["crop"]
    w, h = image.size
    side = min(w, h) * crop / resize  # the crop's size in original-photo pixels
    left, top = (w - side) / 2, (h - side) / 2
    out = size or crop
    return image.resize((out, out), Image.BICUBIC, box=(left, top, left + side, top + side))


def jet(values):
    """Map values in [0, 1] to blue-cyan-yellow-red colors (like the 'jet' colormap)."""
    v = np.clip(values, 0, 1)
    r = np.clip(1.5 - np.abs(4 * v - 3), 0, 1)
    g = np.clip(1.5 - np.abs(4 * v - 2), 0, 1)
    b = np.clip(1.5 - np.abs(4 * v - 1), 0, 1)
    return (np.stack([r, g, b], axis=-1) * 255).astype(np.uint8)


def overlay(image, cam, strength=0.45):
    """Blend a heatmap (2D array in [0, 1]) over an RGB image of the same size."""
    heat = Image.fromarray((cam * 255).astype(np.uint8)).resize(image.size, Image.BILINEAR)
    colors = jet(np.asarray(heat, dtype=np.float32) / 255)
    base = np.asarray(image.convert("RGB"), dtype=np.float32)
    mixed = base * (1 - strength) + colors.astype(np.float32) * strength
    return Image.fromarray(mixed.clip(0, 255).astype(np.uint8))


def grad_cam(predictor, image):
    """Return (scores sorted high to low, cam as a 2D array in [0, 1]) for one PIL image."""
    torch = predictor.torch
    model = predictor.model
    target = None
    for module in model.modules():
        if isinstance(module, torch.nn.Conv2d):
            target = module  # the last convolution layer
    if target is None:
        raise SystemExit("Couldn't find a convolution layer in the model.")

    saved = {}

    def keep_activation(_module, _inputs, output):
        saved["activation"] = output
        output.register_hook(lambda grad: saved.__setitem__("gradient", grad))

    handle = target.register_forward_hook(keep_activation)
    try:
        model.eval()
        model.zero_grad()
        logits = model(predictor.transform(image).unsqueeze(0))
        probs = logits.softmax(dim=1)[0].detach()
        top = int(probs.argmax())
        logits[0, top].backward()
    finally:
        handle.remove()

    activation = saved["activation"][0].detach()
    weights = saved["gradient"][0].mean(dim=(1, 2))
    cam = torch.relu((weights[:, None, None] * activation).sum(dim=0))
    if float(cam.max()) > 0:
        cam = cam / cam.max()
    scores = sorted(
        ({"category": c, "score": round(float(p), 4)} for c, p in zip(predictor.classes, probs.tolist())),
        key=lambda s: s["score"],
        reverse=True,
    )
    return scores, cam.cpu().numpy()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("image", help="path to a test-set photo")
    parser.add_argument("--model", default="artifacts/padufes20-from-ham10000-v1", help="model folder")
    parser.add_argument("--true-label", default="", help='the photo\'s real diagnosis, e.g. "Melanoma"')
    parser.add_argument("--credit", default="", help='where the photo comes from, e.g. "PAD-UFES-20 test image"')
    args = parser.parse_args()

    from backend.app.predictor import ModelPredictor  # same loading and checks as the live backend

    model_dir = (REPO / args.model).resolve()
    predictor = ModelPredictor(model_dir)
    preprocessing = json.loads((model_dir / "preprocessing.json").read_text())

    photo = Image.open(args.image).convert("RGB")
    scores, cam = grad_cam(predictor, photo)

    # Keep the photo's own detail: never enlarge past the cropped region's real size.
    crop_px = int(min(photo.size) * preprocessing["crop"] / preprocessing["resize"])
    size = max(preprocessing["crop"], min(DISPLAY_SIZE, crop_px))
    if crop_px < DISPLAY_SIZE:
        print(f"Note: this photo is small ({crop_px} px across after cropping), so it may look soft on the page.")
    view = model_view(photo, preprocessing, size)
    out_dir = REPO / "public" / "examples"
    out_dir.mkdir(parents=True, exist_ok=True)
    view.save(out_dir / "hero-original.jpg", quality=92)
    overlay(view, cam).save(out_dir / "hero-heatmap.jpg", quality=92)

    data = {
        "ready": True,
        "modelVersion": predictor.version,
        "trueLabel": args.true_label,
        "credit": args.credit,
        "original": "/examples/hero-original.jpg",
        "heatmap": "/examples/hero-heatmap.jpg",
        "scores": scores,
    }
    (REPO / "src" / "components" / "skinsight" / "heroExample.json").write_text(json.dumps(data, indent=2) + "\n")

    print("Model scores:")
    for s in scores:
        print(f"  {s['category']:>6}: {s['score'] * 100:5.1f}%")
    print("Saved hero-original.jpg, hero-heatmap.jpg and heroExample.json. Refresh the home page.")


if __name__ == "__main__":
    main()
