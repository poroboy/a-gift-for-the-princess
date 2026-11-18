"""Make the QR code (and a printable card) that opens the storybook site.

    python tools/make_qr.py [url] [out_dir=print]

Writes:
  qr.png    2000 px, dark-rose modules with a pink heart in the middle (error correction H)
  qr.svg    the same, as vectors (best for a print shop)
  card.png  4x6 inch card at 300 dpi: pastel pink, title, QR, "Scan to open"
Each PNG is decoded again with OpenCV to prove it scans to the right URL.
Needs: pip install qrcode pillow numpy opencv-python-headless
"""
import sys
from pathlib import Path

import cv2
import numpy as np
import qrcode
from PIL import Image, ImageDraw, ImageFont

URL = sys.argv[1] if len(sys.argv) > 1 else "https://poroboy.github.io/a-gift-for-the-princess/"
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "print")
OUT.mkdir(parents=True, exist_ok=True)

DARK = (110, 36, 51)        # deep rose, still high contrast on white
PINK = (232, 106, 140)
PAPER = (253, 233, 239)
QUIET = 4                   # modules of white border (scanners need it)

qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0)
qr.add_data(URL)
qr.make(fit=True)
M = np.array(qr.get_matrix(), dtype=bool)
n = M.shape[0]
print(f"version {qr.version}, {n}x{n} modules")

# keep the centre clear for the heart (well under H's 30% repair budget)
hole = int(n * 0.26) | 1
h0 = (n - hole) // 2


def heart_path(cx, cy, s):
    """SVG path of a heart centred at (cx, cy), roughly s wide."""
    k = s / 40
    p = lambda x, y: f"{cx + x * k:.2f} {cy + y * k:.2f}"
    return (f"M{p(0, 14)} C{p(-16, 3)} {p(-20, -6)} {p(-18, -11)} C{p(-16, -19)} {p(-6, -21)} {p(0, -12)} "
            f"C{p(6, -21)} {p(16, -19)} {p(18, -11)} C{p(20, -6)} {p(16, 3)} {p(0, 14)} Z")


def in_hole(r, c):
    return h0 <= r < h0 + hole and h0 <= c < h0 + hole


def heart_mask(px):
    """Anti-aliased heart as an L-mode mask, px square (drawn at 4x then scaled down)."""
    big = px * 4
    m = Image.new("L", (big, big), 0)
    pts = []
    for t in np.linspace(0, 2 * np.pi, 400):            # classic heart curve
        x = 16 * np.sin(t) ** 3
        y = -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))
        pts.append((big / 2 + x * big / 44, big / 2 + y * big / 44 + big * .02))
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m.resize((px, px), Image.LANCZOS)


# ---------- PNG ----------
def render_png(size):
    total = n + QUIET * 2
    cell = size / total
    img = Image.new("RGB", (size, size), "white")
    d = ImageDraw.Draw(img)
    for r in range(n):
        for c in range(n):
            if M[r, c] and not in_hole(r, c):
                x, y = (c + QUIET) * cell, (r + QUIET) * cell
                d.rectangle([x, y, x + cell + .6, y + cell + .6], fill=DARK)
    # heart: white rounded plate, then the heart drawn at 4x and scaled down for smooth edges
    cx = cy = size / 2
    plate = hole * cell * .92
    d.rounded_rectangle([cx - plate / 2, cy - plate / 2, cx + plate / 2, cy + plate / 2], radius=plate * .22, fill="white")
    hi = heart_mask(int(plate))
    img.paste(Image.new("RGB", hi.size, PINK), (int(cx - plate / 2), int(cy - plate / 2)), hi)
    return img


qr_png = render_png(2000)
qr_png.save(OUT / "qr.png", dpi=(300, 300))

# ---------- SVG ----------
total = n + QUIET * 2
rects = "".join(f'<rect x="{c + QUIET}" y="{r + QUIET}" width="1.02" height="1.02"/>'
                for r in range(n) for c in range(n) if M[r, c] and not in_hole(r, c))
plate = hole * .92
mid = total / 2
svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total} {total}" width="{total * 10}" height="{total * 10}" shape-rendering="crispEdges">
<rect width="{total}" height="{total}" fill="#fff"/>
<g fill="rgb{DARK}">{rects}</g>
<rect x="{mid - plate / 2:.2f}" y="{mid - plate / 2:.2f}" width="{plate:.2f}" height="{plate:.2f}" rx="{plate * .22:.2f}" fill="#fff"/>
<path d="{heart_path(mid, mid + plate * .02, plate * .78)}" fill="rgb{PINK}" shape-rendering="geometricPrecision"/>
</svg>"""
(OUT / "qr.svg").write_text(svg, encoding="utf-8")

# ---------- card (4x6 in @ 300 dpi) ----------
W, H = 1200, 1800
card = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(card)
# soft border frame
d.rounded_rectangle([50, 50, W - 50, H - 50], radius=48, outline=(232, 170, 190), width=6)
d.rounded_rectangle([74, 74, W - 74, H - 74], radius=36, outline=(240, 200, 212), width=2)
fonts = Path("C:/Windows/Fonts")
f_small = ImageFont.truetype(str(fonts / "georgiai.ttf"), 64)
f_big = ImageFont.truetype(str(fonts / "georgiab.ttf"), 128)
f_hint = ImageFont.truetype(str(fonts / "georgiai.ttf"), 58)


def center_text(y, text, font, fill):
    w = d.textlength(text, font=font)
    d.text(((W - w) / 2, y), text, font=font, fill=fill)


center_text(290, "A Gift for the", f_small, (166, 62, 92))
center_text(380, "Princess", f_big, DARK)
# little heart divider
d.line([(W / 2 - 170, 577), (W / 2 - 40, 577)], fill=(220, 150, 172), width=3)
d.line([(W / 2 + 40, 577), (W / 2 + 170, 577)], fill=(220, 150, 172), width=3)
card.paste(Image.new("RGB", (52, 52), PINK), (W // 2 - 26, 551), heart_mask(52))
# QR on a white rounded tile with a soft shadow
tile = 760
tx, ty = (W - tile) // 2, 680
shadow = Image.new("L", (W, H), 0)
ImageDraw.Draw(shadow).rounded_rectangle([tx + 6, ty + 14, tx + tile + 6, ty + tile + 14], radius=40, fill=70)
from PIL import ImageFilter
card.paste(Image.new("RGB", (W, H), (214, 150, 170)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(18)))
d = ImageDraw.Draw(card)
d.rounded_rectangle([tx, ty, tx + tile, ty + tile], radius=40, fill="white")
card.paste(qr_png.resize((tile - 60, tile - 60), Image.LANCZOS), (tx + 30, ty + 30))
center_text(ty + tile + 80, "Scan to open", f_hint, (166, 62, 92))
card.save(OUT / "card.png", dpi=(300, 300))

# ---------- prove they scan ----------
det = cv2.QRCodeDetector()
for name, img, scale in [("qr.png", qr_png, 1), ("qr.png @ 2.5 cm", qr_png, 300 / 2000), ("card.png", card, 1)]:
    im = img.resize((int(img.width * scale), int(img.height * scale)), Image.LANCZOS) if scale != 1 else img
    data, _, _ = det.detectAndDecode(cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR))
    ok = data == URL
    print(f"{'OK ' if ok else 'FAIL'} {name}: {data!r}")
    if not ok:
        sys.exit(1)
print("written to", OUT.resolve())
