import hashlib
import io
import json

from fastapi.testclient import TestClient
from PIL import Image
import pytest

from backend.app.main import create_app
from backend.app.schemas import CLASSES


def test_offline_and_api_use_same_transform_and_class_order(tmp_path, monkeypatch):
    torch = pytest.importorskip("torch")
    pytest.importorskip("torchvision")

    from ml.model import make_model
    from ml.preprocess import CONFIG, image_transform, orient_rgb

    torch.manual_seed(42)
    model = make_model(len(CLASSES)).eval()
    torch.save(model.state_dict(), tmp_path / "weights.pt")
    metadata = {
        "classes.json": json.dumps(CLASSES, indent=2) + "\n",
        "preprocessing.json": json.dumps(CONFIG, indent=2) + "\n",
    }
    for name, value in metadata.items():
        (tmp_path / name).write_bytes(value.replace("\n", "\r\n").encode())
    hashes = {
        name: hashlib.sha256(value.encode()).hexdigest()
        for name, value in metadata.items()
    }
    hashes["weights.pt"] = hashlib.sha256((tmp_path / "weights.pt").read_bytes()).hexdigest()
    (tmp_path / "manifest.json").write_text(json.dumps({
        "version": "test-fixture", "architecture": "efficientnet_b0", "sha256": hashes,
    }))

    # Synthetic image and untrained weights are confined to this parity test.
    image = Image.new("RGB", (300, 250), "lavender")
    payload = io.BytesIO()
    image.save(payload, format="PNG")
    with torch.inference_mode():
        tensor = image_transform(CONFIG)(orient_rgb(image)).unsqueeze(0)
        expected = model(tensor).softmax(dim=1)[0].tolist()

    monkeypatch.setenv("SKINSIGHT_MODE", "model")
    monkeypatch.setenv("SKINSIGHT_MODEL_DIR", str(tmp_path))
    monkeypatch.setenv("SKINSIGHT_ALLOW_UPLOADS", "true")
    with TestClient(create_app()) as client:
        assert client.get("/api/v1/health").json()["model_version"] == "test-fixture"
        response = client.post("/api/v1/predict", files={"image": ("fixture.png", payload.getvalue(), "image/png")})
        assert response.status_code == 200
        payload = response.json()
        actual = {row["category"]: row["score"] for row in payload["scores"]}
        assert actual == pytest.approx(dict(zip(CLASSES, expected)))
        assert payload["predicted_category"] == CLASSES[expected.index(max(expected))]
