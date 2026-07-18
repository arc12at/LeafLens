import base64
import io

from PIL import Image


def image_to_data_url(image, image_format="PNG"):
    buffer = io.BytesIO()
    image.save(buffer, format=image_format)
    encoded = base64.b64encode(buffer.getvalue()).decode("utf-8")
    return f"data:image/{image_format.lower()};base64,{encoded}"


def bytes_to_data_url(image_bytes, mime_type="image/png"):
    encoded = base64.b64encode(image_bytes).decode("utf-8")
    return f"data:{mime_type};base64,{encoded}"


def create_grayscale_image(image):
    return image.convert("L").convert("RGB")


def create_segmented_image(image):
    rgb = image.convert("RGB")
    pixels = []
    for r, g, b in rgb.getdata():
        brightness = (r + g + b) / 3
        brown = r > 85 and g > 40 and b < 95 and r > b * 1.5
        yellow = r > 125 and g > 105 and b < 105
        dark = brightness < 78 and r > b
        if brown or yellow or dark:
            pixels.append((228, 58, 58))
        elif g > 55 and g >= b * 0.85:
            pixels.append((43, 182, 115))
        else:
            pixels.append((240, 248, 244))
    segmented = Image.new("RGB", rgb.size)
    segmented.putdata(pixels)
    return segmented
