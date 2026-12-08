import io
import json

from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import create_app
from backend.app import images
from backend.app.images import MAX_BYTES


def image_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (16, 16), "white").save(buffer, format="PNG")
    return buffer.getvalue()


def jpeg_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (16, 16), "white").save(buffer, format="JPEG")
    return buffer.getvalue()


def test_mock_and_invalid_uploads(monkeypatch):
    monkeypatch.setenv("SKINSIGHT_MODE", "mock")
    monkeypatch.setenv("SKINSIGHT_ALLOW_UPLOADS", "true")
    with TestClient(create_app()) as client:
        response = client.post("/api/v1/predict", files={"image": ("demo.png", image_bytes(), "image/png")})
        assert response.status_code == 200
        assert response.json()["mode"] == "mock"
        assert len(response.json()["scores"]) == 7
        assert response.json()["model_version"] is None
        response = client.post(
            "/api/v1/predict",
            files={"image": ("demo.JPEG", jpeg_bytes(), "IMAGE/JPEG")},
        )
        assert response.status_code == 200
        cases = [
            (("bad.png", b"bad", "image/png"), 422),
            (("bad.txt", b"bad", "text/plain"), 415),
            (("big.png", b"x" * (MAX_BYTES + 1), "image/png"), 413),
            (("huge.png", b"x" * (MAX_BYTES + 100_000), "image/png"), 413),
        ]
        for file, status in cases:
            response = client.post("/api/v1/predict", files={"image": file})
            assert response.status_code == status
            assert "code" in response.json()


def test_samples_and_closed_uploads(monkeypatch, tmp_path):
    monkeypatch.setenv("SKINSIGHT_MODE", "mock")
    monkeypatch.delenv("SKINSIGHT_ALLOW_UPLOADS", raising=False)
    monkeypatch.setenv("SKINSIGHT_SAMPLE_DIR", str(tmp_path))
    (tmp_path / "fixture.png").write_bytes(image_bytes())
    (tmp_path / "manifest.json").write_text(json.dumps([{
        "id": "fixture", "name": "Test fixture", "filename": "fixture.png",
        "attribution": "Synthetic fixture", "dataset_label": "nv",
    }]))
    with TestClient(create_app()) as client:
        assert client.get("/api/v1/health").status_code == 200
        sample = client.get("/api/v1/samples").json()["samples"][0]
        assert client.get(sample["thumbnail_url"]).content == image_bytes()
        assert client.post("/api/v1/predict/sample", json={"sample_id": "fixture"}).status_code == 200
        assert client.post("/api/v1/predict/sample", json={"sample_id": "missing"}).status_code == 404
        assert client.post("/api/v1/predict/sample", json={}).status_code == 400
        assert client.post("/api/v1/predict").status_code == 403


def test_missing_model_never_falls_back(monkeypatch):
    monkeypatch.setenv("SKINSIGHT_MODE", "model")
    monkeypatch.delenv("SKINSIGHT_MODEL_DIR", raising=False)
    with TestClient(create_app()) as client:
        assert client.get("/api/v1/health").status_code == 503


def test_reject_multiple_parts_and_excess_pixels(monkeypatch):
    monkeypatch.setenv("SKINSIGHT_MODE", "mock")
    monkeypatch.setenv("SKINSIGHT_ALLOW_UPLOADS", "true")
    monkeypatch.setattr(images, "MAX_PIXELS", 200)
    file = ("demo.png", image_bytes(), "image/png")
    with TestClient(create_app()) as client:
        response = client.post("/api/v1/predict", files=[("image", file), ("image", file)])
        assert response.status_code == 400
        assert response.json()["code"] == "invalid_request"
        response = client.post("/api/v1/predict", files={"image": file})
        assert response.status_code == 413
        assert response.json()["code"] == "too_many_pixels"
