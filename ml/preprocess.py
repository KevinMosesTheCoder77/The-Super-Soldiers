from PIL import ImageOps
from torchvision import transforms

CONFIG = {
    "resize": 256,
    "crop": 224,
    "interpolation": "BICUBIC",
    "mean": [0.485, 0.456, 0.406],
    "std": [0.229, 0.224, 0.225],
}


def orient_rgb(image):
    return ImageOps.exif_transpose(image).convert("RGB")


def image_transform(config, training=False):
    interpolation = transforms.InterpolationMode[config["interpolation"]]
    geometry = [
        transforms.Resize(config["resize"], interpolation=interpolation, antialias=True),
        transforms.CenterCrop(config["crop"]),
    ]
    if training:
        geometry.extend([transforms.RandomHorizontalFlip(), transforms.RandomVerticalFlip()])
    return transforms.Compose([
        *geometry,
        transforms.ToTensor(),
        transforms.Normalize(config["mean"], config["std"]),
    ])
