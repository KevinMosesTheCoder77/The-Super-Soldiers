import hashlib
import json

from .schemas import CLASS_ALIASES, CLASSES, Prediction, Score


class MockPredictor:
    version = None

    def predict(self, _image):
        # A uniform fixture exercises the interface without modeling any image.
        return Prediction(
            mode="mock",
            model_version=None,
            predicted_category=CLASSES[0],
            scores=[Score(category=category, score=1 / len(CLASSES)) for category in CLASSES],
        )


class ModelPredictor:
    def __init__(self, directory):
        import torch

        from ml.model import make_model
        from ml.preprocess import image_transform

        self.torch = torch
        manifest = json.loads((directory / "manifest.json").read_text())
        self.version = manifest["version"]
        if manifest["architecture"] != "efficientnet_b0" or not self.version:
            raise ValueError("Invalid model manifest")
        for name in ("classes.json", "preprocessing.json", "weights.pt"):
            content = (directory / name).read_bytes()
            if name.endswith(".json"):
                content = content.replace(b"\r\n", b"\n")
            digest = hashlib.sha256(content).hexdigest()
            if digest != manifest["sha256"][name]:
                raise ValueError(f"Model artifact checksum failed for {name}")
        raw_classes = json.loads((directory / "classes.json").read_text())
        # Map long names to short codes. A model may cover a subset of the 7 classes.
        self.classes = [CLASS_ALIASES.get(name, name) for name in raw_classes]
        if (
            len(self.classes) < 2
            or len(set(self.classes)) != len(self.classes)
            or not set(self.classes) <= set(CLASSES)
        ):
            raise ValueError("Invalid class mapping")
        self.transform = image_transform(json.loads((directory / "preprocessing.json").read_text()))
        self.model = make_model(len(self.classes))
        self.model.load_state_dict(torch.load(directory / "weights.pt", map_location="cpu", weights_only=True))
        self.model.eval()

    def predict(self, image):
        with self.torch.inference_mode():
            values = self.model(self.transform(image).unsqueeze(0)).softmax(dim=1)[0].tolist()
        scores = sorted(
            (Score(category=category, score=value) for category, value in zip(self.classes, values)),
            key=lambda score: score.score,
            reverse=True,
        )
        return Prediction(mode="model", model_version=self.version, predicted_category=scores[0].category, scores=scores)
