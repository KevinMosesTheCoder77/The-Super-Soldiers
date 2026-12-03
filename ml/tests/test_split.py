import unittest

from ml.split import CLASSES, make_split, validate_split


class SplitTests(unittest.TestCase):
    def test_reproducible_and_grouped(self):
        rows = [
            {"lesion_id": f"{label}-{lesion}", "image_id": f"{label}-{lesion}-{view}", "dx": label}
            for label in CLASSES for lesion in range(20) for view in range(2)
        ]
        result = make_split(rows, 42)
        self.assertEqual(result, make_split(list(reversed(rows)), 42))
        self.assertEqual(len(result), len(rows))
        validate_split(result)
        changed, *remaining = result
        new_split = "train" if changed["split"] != "train" else "test"
        with self.assertRaisesRegex(ValueError, "leakage"):
            validate_split([{**changed, "split": new_split}, *remaining])

    def test_reject_duplicate_images(self):
        row = {"lesion_id": "a", "image_id": "a", "dx": "nv"}
        with self.assertRaisesRegex(ValueError, "duplicate"):
            make_split([row, row], 42)
