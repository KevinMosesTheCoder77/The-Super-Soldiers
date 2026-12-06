from PIL import Image
from torch.utils.data import Dataset

from .preprocess import orient_rgb
from .split import CLASSES


def index_images(root):
    paths = {}
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.casefold() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        if path.stem in paths:
            raise ValueError(f"Duplicate image ID on disk: {path.stem}")
        paths[path.stem] = path
    return paths


class LesionImages(Dataset):
    def __init__(self, rows, paths, transform, classes=CLASSES):
        self.examples = [(paths[row["image_id"]], classes.index(row["dx"])) for row in rows]
        self.transform = transform

    def __len__(self):
        return len(self.examples)

    def __getitem__(self, index):
        path, label = self.examples[index]
        with Image.open(path) as image:
            return self.transform(orient_rgb(image)), label
