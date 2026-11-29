import os
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile

from PIL import Image, ImageDraw, ImageOps


MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_REQUEST_BYTES = MAX_UPLOAD_BYTES + 64 * 1024
MAX_PIXELS = 20_000_000
MAX_SIZE = (800, 800)
FORMATS = ("JPEG", "PNG", "WEBP")


def normalize_image(data):
    """Decode one still image and return a fresh JPEG without source metadata."""
    try:
        with Image.open(BytesIO(data), formats=FORMATS) as source:
            if source.width * source.height > MAX_PIXELS:
                raise ValueError("Images must be at most 20 megapixels.")
            if getattr(source, "is_animated", False):
                raise ValueError("Animated images are unsupported.")
            source.verify()

        with Image.open(BytesIO(data), formats=FORMATS) as source:
            with ImageOps.exif_transpose(source) as oriented:
                oriented.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)
                with oriented.convert("RGBA") as rgba:
                    with Image.new("RGB", rgba.size, "white") as clean:
                        clean.paste(rgba, mask=rgba.getchannel("A"))
                        output = BytesIO()
                        clean.save(output, "JPEG", quality=85, optimize=True)
        return output.getvalue()
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as error:
        raise ValueError("Images must be at most 20 megapixels.") from error
    except (OSError, SyntaxError, OverflowError) as error:
        raise ValueError("Upload a valid JPEG, PNG, or WebP image.") from error


def image_path(app, product_id):
    directory = app.config.get("PRODUCT_IMAGE_DIR", Path(app.instance_path) / "product_images")
    return Path(directory) / f"{product_id}.jpg"


def store_image(path, data):
    """Publish the complete image in one filesystem operation."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = None
    try:
        with NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False) as temporary:
            temporary_path = Path(temporary.name)
            temporary.write(data)
        os.replace(temporary_path, path)
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


@lru_cache(maxsize=1)
def placeholder_image():
    output = BytesIO()
    with Image.new("RGB", (320, 320), "#f1f3f5") as image:
        draw = ImageDraw.Draw(image)
        draw.rounded_rectangle((83, 96, 237, 224), radius=12, outline="#64748b", width=6)
        draw.ellipse((108, 117, 134, 143), fill="#64748b")
        draw.line([(89, 205), (134, 162), (164, 188), (193, 150), (231, 192)], fill="#64748b", width=6)
        image.save(output, "JPEG", quality=85)
    return output.getvalue()
