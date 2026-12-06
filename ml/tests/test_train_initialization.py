import hashlib
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import torch

from ml.labels import CLASSES
from ml.preprocess import CONFIG
from ml.train import load_initialization


class InitializationTests(unittest.TestCase):
    def create_bundle(self, directory):
        directory.mkdir()
        (directory / "classes.json").write_text(json.dumps(list(CLASSES)))
        (directory / "preprocessing.json").write_text(json.dumps(CONFIG))
        torch.save({"weight": torch.tensor([1.0])}, directory / "weights.pt")
        hashes = {
            name: hashlib.sha256((directory / name).read_bytes()).hexdigest()
            for name in ("classes.json", "preprocessing.json", "weights.pt")
        }
        (directory / "manifest.json").write_text(json.dumps({
            "architecture": "efficientnet_b0",
            "version": "source-v1",
            "sha256": hashes,
        }))

    def test_loads_verified_shared_class_bundle_and_records_source_hash(self):
        with TemporaryDirectory() as temporary:
            bundle = Path(temporary) / "source"
            self.create_bundle(bundle)

            weights, provenance = load_initialization(bundle)

        self.assertEqual(weights["weight"].tolist(), [1.0])
        self.assertEqual(provenance["version"], "source-v1")
        self.assertEqual(len(provenance["weights_sha256"]), 64)

    def test_rejects_modified_source_weights(self):
        with TemporaryDirectory() as temporary:
            bundle = Path(temporary) / "source"
            self.create_bundle(bundle)
            torch.save({"weight": torch.tensor([2.0])}, bundle / "weights.pt")

            with self.assertRaisesRegex(ValueError, "checksum failed for weights.pt"):
                load_initialization(bundle)

