"""Opt-in integration check using local authorized held-out dermoscopic images."""
import json
import os
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image
import pytest

from backend.app.main import create_app


def test_trained_bundle_matches_offline_predictions(monkeypatch):
    bundle_path = os.getenv("SKINSIGHT_TEST_BUNDLE")
    image_path = os.getenv("SKINSIGHT_TEST_IMAGES")
    if not bundle_path or not image_path:
        pytest.skip("Set SKINSIGHT_TEST_BUNDLE and SKINSIGHT_TEST_IMAGES to run the held-out check")
    import torch

    from ml.data import index_images
    from ml.model import make_model
    from ml.preprocess import image_transform, orient_rgb
    from ml.split import read_split

    bundle = Path(bundle_path)
    classes = json.loads((bundle / "classes.json").read_text())
    settings = json.loads((bundle / "preprocessing.json").read_text())
    version = json.loads((bundle / "manifest.json").read_text())["version"]
    paths = index_images(Path(image_path))
    rows = read_split(bundle / "split.csv")
    examples = {
        category: next(row for row in rows if row["split"] == "test" and row["dx"] == category)
        for category in classes
    }

    model = make_model(len(classes)).eval()
    model.load_state_dict(torch.load(bundle / "weights.pt", map_location="cpu", weights_only=True))
    transform = image_transform(settings)
    monkeypatch.setenv("SKINSIGHT_MODE", "model")
    monkeypatch.setenv("SKINSIGHT_ALLOW_UPLOADS", "true")
    monkeypatch.setenv("SKINSIGHT_MODEL_DIR", str(bundle))
    actual_vectors = []
    with TestClient(create_app()) as client, torch.inference_mode():
        for row in examples.values():
            path = paths[row["image_id"]]
            with Image.open(path) as image:
                expected = model(transform(orient_rgb(image)).unsqueeze(0)).softmax(dim=1)[0].tolist()
            response = client.post("/api/v1/predict", files={"image": ("example.jpg", path.read_bytes(), "image/jpeg")})
            assert response.status_code == 200, response.text
            result = response.json()
            assert result["mode"] == "model"
            assert result["model_version"] == version
            actual = {item["category"]: item["score"] for item in result["scores"]}
            assert actual == pytest.approx(dict(zip(classes, expected)), rel=1e-5, abs=1e-6)
            assert result["predicted_category"] == classes[expected.index(max(expected))]
            actual_vectors.append([actual[label] for label in classes])
    assert any(vector != pytest.approx(actual_vectors[0]) for vector in actual_vectors[1:])
