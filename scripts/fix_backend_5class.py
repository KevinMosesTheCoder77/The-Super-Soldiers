"""One-time fix so the backend can serve a model with fewer than 7 classes and long class names.

Run from the repo root:  python scripts/fix_backend_5class.py
It edits backend/app/schemas.py and backend/app/predictor.py, and refuses to change anything
if the files don't look the way it expects.
"""
from pathlib import Path
import sys

SCHEMAS = Path("backend/app/schemas.py")
PREDICTOR = Path("backend/app/predictor.py")

ALIASES = '''CLASSES = ("akiec", "bcc", "bkl", "df", "mel", "nv", "vasc")

# Long class names used by some model bundles (e.g. padufes20-from-ham10000-v1),
# mapped to the short codes the API returns.
CLASS_ALIASES = {
    "actinic_keratosis_intraepidermal_carcinoma": "akiec",
    "basal_cell_carcinoma": "bcc",
    "benign_keratosis_like": "bkl",
    "dermatofibroma": "df",
    "melanoma": "mel",
    "nevus": "nv",
    "vascular_lesion": "vasc",
}'''

edits = [
    (SCHEMAS, 'CLASSES = ("akiec", "bcc", "bkl", "df", "mel", "nv", "vasc")', ALIASES),
    (SCHEMAS, "scores: list[Score] = Field(min_length=7, max_length=7)",
     "scores: list[Score] = Field(min_length=2, max_length=7)"),
    (PREDICTOR, "from .schemas import CLASSES, Prediction, Score",
     "from .schemas import CLASS_ALIASES, CLASSES, Prediction, Score"),
    (PREDICTOR,
     '''        self.classes = json.loads((directory / "classes.json").read_text())
        if len(self.classes) != len(CLASSES) or set(self.classes) != set(CLASSES):
            raise ValueError("Invalid class mapping")''',
     '''        raw_classes = json.loads((directory / "classes.json").read_text())
        # Map long names to short codes. A model may cover a subset of the 7 classes.
        self.classes = [CLASS_ALIASES.get(name, name) for name in raw_classes]
        if (
            len(self.classes) < 2
            or len(set(self.classes)) != len(self.classes)
            or not set(self.classes) <= set(CLASSES)
        ):
            raise ValueError("Invalid class mapping")'''),
]

texts = {}
for path, old, _ in edits:
    if not path.exists():
        sys.exit(f"Can't find {path}. Run this from the repo root.")
    texts.setdefault(path, path.read_text())
    if texts[path].count(old) != 1:
        sys.exit(f"{path} doesn't look as expected (couldn't find the line to change). Nothing was changed.")

for path, old, new in edits:
    texts[path] = texts[path].replace(old, new)
for path, text in texts.items():
    path.write_text(text)
print("Backend updated: it now accepts 5-class models with long class names.")
