import io

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 25_000_000
FORMATS = {"JPEG", "PNG", "WEBP"}
MEDIA_TYPES = {"image/jpeg", "image/png", "image/webp"}


class InputError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status = status
        self.code = code


def decode_image(data):
    if len(data) > MAX_BYTES:
        raise InputError(413, "file_too_large", "Choose an image up to 10 MiB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in FORMATS:
                raise InputError(415, "unsupported_format", "Choose a JPEG, PNG, or WebP image.")
            if image.width * image.height > MAX_PIXELS:
                raise InputError(413, "too_many_pixels", "Choose an image with at most 25 million pixels.")
            if getattr(image, "is_animated", False):
                raise InputError(422, "animated_image", "Choose a still image.")
            return ImageOps.exif_transpose(image).convert("RGB")
    except Image.DecompressionBombError as error:
        raise InputError(413, "too_many_pixels", "The image dimensions are too large.") from error
    except (UnidentifiedImageError, OSError, ValueError) as error:
        raise InputError(422, "invalid_image", "This image could not be opened.") from error
