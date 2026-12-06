import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from ml.data import index_images


class ImageIndexTests(unittest.TestCase):
    def test_indexes_supported_extensions_case_insensitively(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "nested").mkdir()
            for name in ("one.JPG", "nested/two.jpeg", "three.png", "four.webp"):
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.touch()

            indexed = index_images(root)

        self.assertEqual(set(indexed), {"one", "two", "three", "four"})

    def test_rejects_duplicate_image_stems_across_extensions(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "image.jpg").touch()
            (root / "image.jpeg").touch()
            with self.assertRaisesRegex(ValueError, "Duplicate image ID"):
                index_images(root)
