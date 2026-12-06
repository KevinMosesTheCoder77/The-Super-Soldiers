"""Choose the "No reliable classification" cutoff on the VALIDATION set, and document it.

Run from the repo root, with the backend's Python environment active. Give every folder of PAD-UFES-20
images you have (more folders = more validation photos = a more reliable choice):

    python scripts/choose_uncertainty_cutoff.py ~/Downloads/imgs_part_1 ~/Downloads/imgs_part_2 ~/Downloads/imgs_part_3

How the cutoff is chosen: for each candidate cutoff, photos whose top score is below it are "refused"
(the app says it can't give a reliable result). We pick the LOWEST cutoff at which the model is right on at
least --target (default 85%) of the validation photos it still answers. Lower cutoffs refuse fewer photos,
so this keeps the app as useful as possible while meeting the accuracy target.

The test set is NOT used to choose anything. After choosing, the script reports how that cutoff does on the
test photos, once, for your results slide.

Outputs:
  docs/uncertainty-cutoff.md          the trade-off table and the choice, for the README and judges
  src/lib/classify.js                 UNCERTAINTY_THRESHOLD updated (only with --apply)
"""
import argparse
import csv
import re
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
CUTOFFS = [round(0.30 + 0.05 * i, 2) for i in range(14)]  # 0.30 to 0.95


def predict_split(predictor, rows, folders, split):
    """Return [(true_code, predicted_code, top_score)] for the split's photos found in the folders."""
    results = []
    wanted = [r for r in rows if r["split"] == split and r["dx"] in CODES]
    for row in wanted:
        path = next((f / f"{row['image_id']}.png" for f in folders if (f / f"{row['image_id']}.png").exists()), None)
        if path is None:
            continue
        top = predictor.predict(Image.open(path).convert("RGB")).scores[0]
        results.append((CODES[row["dx"]], top.category, top.score))
    return results, len(wanted)


def stats(results, cutoff):
    """Share answered, accuracy on answered, balanced accuracy on answered, melanomas wrongly answered."""
    answered = [r for r in results if r[2] >= cutoff]
    coverage = len(answered) / len(results) if results else 0
    accuracy = sum(t == p for t, p, _ in answered) / len(answered) if answered else float("nan")
    recalls = []
    for code in CODES.values():
        of_type = [r for r in answered if r[0] == code]
        if of_type:
            recalls.append(sum(t == p for t, p, _ in of_type) / len(of_type))
    balanced = sum(recalls) / len(recalls) if recalls else float("nan")
    mel_total = sum(1 for r in results if r[0] == "mel")
    mel_wrong_answered = sum(1 for t, p, _ in answered if t == "mel" and p != "mel")
    return coverage, accuracy, balanced, mel_wrong_answered, mel_total


def pct(x):
    return "n/a" if x != x else f"{x * 100:.1f}%"  # x != x is True for NaN


def table(results):
    lines = [
        "| Cutoff | Photos answered | Accuracy on answered | Balanced accuracy on answered | Melanomas answered wrongly |",
        "|---|---|---|---|---|",
    ]
    for c in CUTOFFS:
        cov, acc, bal, mel_wrong, mel_total = stats(results, c)
        lines.append(f"| {c:.2f} | {pct(cov)} | {pct(acc)} | {pct(bal)} | {mel_wrong} of {mel_total} |")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folders", nargs="+", help="folders with PAD-UFES-20 .png files")
    parser.add_argument("--model", default="artifacts/padufes20-from-ham10000-v1", help="model folder")
    parser.add_argument("--target", type=float, default=0.85, help="accuracy wanted on answered photos (0-1)")
    parser.add_argument("--apply", action="store_true", help="write the chosen cutoff into src/lib/classify.js")
    args = parser.parse_args()

    from backend.app.predictor import ModelPredictor

    folders = [Path(f).expanduser() for f in args.folders]
    model_dir = (REPO / args.model).resolve()
    with open(model_dir / "split.csv", newline="") as f:
        rows = list(csv.DictReader(f))
    predictor = ModelPredictor(model_dir)

    print("Running the model on validation photos…", flush=True)
    val, val_total = predict_split(predictor, rows, folders, "validation")
    if not val:
        sys.exit("No validation photos found in those folders. Download more PAD-UFES-20 zips and try again.")
    print(f"Found {len(val)} of {val_total} validation photos.\n")
    val_table = table(val)
    print(val_table, "\n")

    chosen = next((c for c in CUTOFFS if stats(val, c)[1] >= args.target), None)
    if chosen is None:
        sys.exit(f"No cutoff reaches {args.target:.0%} accuracy on validation. Try a lower --target, e.g. --target 0.8")
    cov, acc, bal, _, _ = stats(val, chosen)
    print(f"Chosen cutoff: {chosen:.2f} (lowest that reaches {args.target:.0%} accuracy on answered validation photos)")
    print(f"  On validation it answers {pct(cov)} of photos, and is right on {pct(acc)} of those.\n")

    print("Checking that cutoff once on test photos (for reporting only)…", flush=True)
    test, test_total = predict_split(predictor, rows, folders, "test")
    test_line = "No test photos were found in the folders given."
    if test:
        t_cov, t_acc, t_bal, t_mel_wrong, t_mel_total = stats(test, chosen)
        test_line = (
            f"On {len(test)} of {test_total} test photos, a {chosen:.2f} cutoff answers {pct(t_cov)} of photos; "
            f"on those it is right {pct(t_acc)} of the time (balanced accuracy {pct(t_bal)}). "
            f"{t_mel_wrong} of {t_mel_total} test melanomas were answered with a wrong type."
        )
    print(" ", test_line)

    doc = REPO / "docs" / "uncertainty-cutoff.md"
    doc.parent.mkdir(exist_ok=True)
    doc.write_text(
        "# Uncertainty cutoff\n\n"
        f"Model: `{predictor.version}`. When the top score is below the cutoff, SkinSight shows "
        "\"No reliable classification\" instead of a result.\n\n"
        "## How it was chosen\n\n"
        f"On the validation split ({len(val)} of {val_total} photos available), we picked the lowest cutoff at which "
        f"the model is right on at least {args.target:.0%} of the photos it still answers. "
        "The test set was not used to choose it.\n\n"
        f"**Chosen cutoff: {chosen:.2f}.** On validation it answers {pct(cov)} of photos and is right on {pct(acc)} of those.\n\n"
        "## Validation trade-off\n\n"
        f"{val_table}\n\n"
        "## Test set (reported once, after choosing)\n\n"
        f"{test_line}\n\n"
        "## Limits\n\n"
        "A confidence cutoff cannot reliably catch images unlike anything the model learned from; "
        "a model can be confidently wrong. It reduces unreliable answers but does not remove them.\n"
    )
    print(f"\nWrote {doc.relative_to(REPO)}")

    if args.apply:
        classify = REPO / "src" / "lib" / "classify.js"
        text = classify.read_text()
        new, n = re.subn(r"export const UNCERTAINTY_THRESHOLD = [0-9.]+;", f"export const UNCERTAINTY_THRESHOLD = {chosen};", text)
        if n != 1:
            sys.exit("Couldn't find UNCERTAINTY_THRESHOLD in src/lib/classify.js; set it by hand.")
        classify.write_text(new)
        print(f"Set UNCERTAINTY_THRESHOLD = {chosen} in src/lib/classify.js")
    else:
        print("Run again with --apply to put this cutoff into the website.")


if __name__ == "__main__":
    main()
