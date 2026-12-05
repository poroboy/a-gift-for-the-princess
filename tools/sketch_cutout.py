"""Turn a phone photo of a pencil sketch into a clean, transparent "paper cut-out" sprite.

    python tools/sketch_cutout.py <photo> <out.webp> <x0> <y0> <x1> <y1> <target_height>

- crops to the box, evens out uneven lighting (divides by a blurred copy of the paper)
- keeps the graphite lines with their soft pencil texture
- fills the inside of the figure with clean paper white, everything outside goes transparent
- scales so the result is <target_height> px tall
Needs: pip install pillow numpy opencv-python-headless
"""
import sys

import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
x0, y0, x1, y1, target_h = map(int, sys.argv[3:8])

img = np.asarray(Image.open(src).convert("L").crop((x0, y0, x1, y1))).astype(np.float32)
h, w = img.shape
scale = max(w, h) / 1500  # tune kernel sizes to the photo's resolution

# 1) flatten the lighting: estimate the paper with a big blur of a "lines removed" copy
paper = cv2.morphologyEx(img, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(31 * scale) | 1,) * 2))
paper = cv2.GaussianBlur(paper, (0, 0), 25 * scale)
norm = np.clip(img / np.maximum(paper, 1), 0, 1.2)

# 2) graphite amount per pixel (0 = paper, 1 = darkest stroke)
ink = np.clip((1 - norm - 0.07) / 0.42, 0, 1) ** 0.85

# 3) silhouette = everything enclosed by the outline (closing bridges small gaps in the pencil line)
lines = (ink > 0.22).astype(np.uint8) * 255
k = int(17 * scale) | 1
closed = cv2.morphologyEx(lines, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
ff = closed.copy()
mask = np.zeros((h + 2, w + 2), np.uint8)
cv2.floodFill(ff, mask, (0, 0), 128)
inside = (ff != 128).astype(np.uint8) * 255
# keep only the biggest blob (drops stray marks, page edges, other drawings)
n, lab, stats, _ = cv2.connectedComponentsWithStats(inside)
if n > 1:
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    inside = (lab == big).astype(np.uint8) * 255
inside = cv2.morphologyEx(inside, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
sil = cv2.GaussianBlur(inside.astype(np.float32) / 255, (0, 0), 1.2 * scale)

# 4) colour: clean paper inside, warm graphite lines
PAPER = np.array([253, 251, 246], np.float32)
GRAPHITE = np.array([58, 56, 62], np.float32)
rgb = PAPER * (1 - ink[..., None]) + GRAPHITE * ink[..., None]
alpha = np.maximum(sil, ink * (sil > 0.02)) * 255
rgba = np.dstack([rgb, alpha]).astype(np.uint8)
im = Image.fromarray(rgba, "RGBA")

bbox = im.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox()
im = im.crop(bbox)
s = target_h / im.height
im = im.resize((round(im.width * s), target_h), Image.LANCZOS)
pad = Image.new("RGBA", (im.width + 12, im.height + 12), (0, 0, 0, 0))
pad.paste(im, (6, 6))
pad.save(out, "WEBP", quality=92, method=6)
print(out, pad.size)
