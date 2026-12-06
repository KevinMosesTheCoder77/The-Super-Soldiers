import csv
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from ml.cross_evaluate import DATASETS, run_matrix
from ml.labels import CLASSES


class CrossEvaluateTests(unittest.TestCase):
    def test_writes_metrics_for_six_models_across_three_test_splits(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            bundles = {dataset: root / dataset for dataset in DATASETS}
            bundles.update({
                "pad-from-ham": root / "pad-from-ham",
                "pad-from-bcn": root / "pad-from-bcn",
                "pad-from-bcn-frozen8": root / "pad-from-bcn-frozen8",
            })
            image_roots = {}
            for dataset in DATASETS:
                bundle = root / dataset
                bundle.mkdir()
                image_roots[dataset] = root / f"{dataset}-images"
                image_roots[dataset].mkdir()
                with (bundle / "split.csv").open("w", newline="") as file:
                    writer = csv.DictWriter(
                        file, fieldnames=["group_id", "image_id", "dx", "split"]
                    )
                    writer.writeheader()
                    for class_index, label in enumerate(CLASSES):
                        for split in ("train", "validation", "test"):
                            writer.writerow({
                                "group_id": f"{label}-{split}",
                                "image_id": f"{dataset}-{label}-{split}",
                                "dx": label,
                                "split": split,
                            })

            def fake_evaluate(_model, _classes, _preprocessing, rows, _paths, _root):
                accuracy = len(rows) / 100
                return {
                    "test_images": len(rows),
                    "metrics": {"accuracy": accuracy, "macro_f1": accuracy / 2},
                }

            output = root / "reports" / "cross-evaluation.json"
            with patch("ml.cross_evaluate.load_bundle", side_effect=[
                (model_name, list(CLASSES), {}, object()) for model_name in bundles
            ]) as load_bundle, patch("ml.cross_evaluate._evaluate", side_effect=fake_evaluate):
                report = run_matrix(bundles, image_roots, output)

            self.assertTrue(output.is_file())
            self.assertEqual(json.loads(output.read_text()), report)
            self.assertEqual(set(report["models"]), set(bundles))
            self.assertEqual(load_bundle.call_count, 6)
            self.assertEqual(set(report["accuracy_matrix"]), set(bundles))
            for row in report["accuracy_matrix"].values():
                self.assertEqual(set(row), set(DATASETS))
