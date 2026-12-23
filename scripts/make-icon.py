"""Generate a premium app icon (1024x1024) with Pillow:
deep navy background, glossy green shield, white power symbol.
Also derives splash/foreground/background/monochrome/favicon variants.
"""
import math
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
NAVY = (15, 23, 42)
GREEN = (34, 197, 94)
GREEN_DARK = (22, 163, 74)
GREEN_LIGHT = (74, 222, 128)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", (size, size), top)
    draw = ImageDraw.Draw(img)
    for y in range(size):
        draw.line([(0, y), (size, y)], fill=lerp(top, bottom, y / size))
    return img


def qbezier(p0, p1, p2, steps=24):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        pts.append((x, y))
    return pts


def shield_points(cx, cy, w, h):
    """Symmetric shield: flat-ish top with center dip, straight upper sides,
    curved taper to a rounded bottom point."""
    top = cy - h / 2
    bottom = cy + h / 2
    left = cx - w / 2
    right = cx + w / 2
    dip = h * 0.07          # center dip of top edge
    shoulder = h * 0.30     # where the taper starts

    pts = []
    # Top edge: left -> center (dip) -> right
    pts += qbezier((left, top), (cx - w * 0.22, top + dip), (cx, top + dip))
    pts += qbezier((cx, top + dip), (cx + w * 0.22, top + dip), (right, top), steps=12)[1:]
    # Right side: vertical drop then curve to bottom point
    pts += qbezier((right, top), (right, top + shoulder), (right - w * 0.06, top + shoulder + h * 0.18), steps=12)[1:]
    pts += qbezier((right - w * 0.06, top + shoulder + h * 0.18),
                   (right - w * 0.16, bottom - h * 0.20),
                   (cx, bottom), steps=20)[1:]
    # Left side mirrored: bottom point -> up to top-left
    pts += qbezier((cx, bottom),
                   (left + w * 0.16, bottom - h * 0.20),
                   (left + w * 0.06, top + shoulder + h * 0.18), steps=20)[1:]
    pts += qbezier((left + w * 0.06, top + shoulder + h * 0.18),
                   (left, top + shoulder), (left, top), steps=12)[1:]
    return pts


def shield_mask(size, cx, cy, w, h):
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.polygon(shield_points(cx, cy, w, h), fill=255)
    return mask


def draw_shield(base, cx, cy, w, h):
    # Glow
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.polygon(shield_points(cx, cy, w, h), fill=(34, 197, 94, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(38))
    base.alpha_composite(glow)

    # Vertical gradient body clipped to shield
    shade = Image.new("RGBA", base.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    top = int(cy - h / 2)
    for y in range(top, int(cy + h / 2) + 1):
        t = (y - top) / h
        sd.line([(0, y), (base.size[0], y)], fill=lerp(GREEN_LIGHT, GREEN_DARK, t) + (255,))
    mask = shield_mask(base.size[0], cx, cy, w, h)
    base.alpha_composite(Image.composite(shade, Image.new("RGBA", base.size, (0, 0, 0, 0)), mask))

    # Inner highlight border
    d2 = ImageDraw.Draw(base)
    d2.polygon(shield_points(cx, cy, w * 0.86, h * 0.86), outline=(255, 255, 255, 80), width=6)
    return base


def draw_power(base, cx, cy, r):
    d = ImageDraw.Draw(base)
    white = (255, 255, 255, 255)
    bbox = [cx - r, cy - r, cx + r, cy + r]
    d.arc(bbox, start=300, end=240, fill=white, width=int(r * 0.34))
    bar_w = int(r * 0.34)
    d.rounded_rectangle(
        [cx - bar_w / 2, cy - r * 1.08, cx + bar_w / 2, cy - r * 0.02],
        radius=bar_w / 2,
        fill=white,
    )
    return base


def add_circuit_ring(base, cx, cy):
    d = ImageDraw.Draw(base)
    ring_r = 440
    for i in range(36):
        a0 = math.radians(i * 10)
        a1 = a0 + math.radians(5)
        x0, y0 = cx + ring_r * math.cos(a0), cy + ring_r * math.sin(a0)
        x1, y1 = cx + ring_r * math.cos(a1), cy + ring_r * math.sin(a1)
        d.line([(x0, y0), (x1, y1)], fill=(56, 189, 248, 80), width=7)
    for deg in (45, 135, 225, 315):
        a = math.radians(deg)
        x, y = cx + ring_r * math.cos(a), cy + ring_r * math.sin(a)
        d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(56, 189, 248, 150))
    return base


def make_icon():
    img = vertical_gradient(SIZE, (21, 32, 56), (11, 18, 32)).convert("RGBA")
    img = add_circuit_ring(img, SIZE // 2, SIZE // 2)
    img = draw_shield(img, SIZE // 2, SIZE // 2, 540, 600)
    img = draw_power(img, SIZE // 2, SIZE // 2 - 6, 145)
    return img


def main():
    icon = make_icon()
    icon.convert("RGB").save("assets/images/icon.png", "PNG")
    print("icon.png done")

    splash = Image.new("RGB", (512, 512), NAVY)
    small = icon.resize((300, 300), Image.LANCZOS)
    splash.paste(small, (106, 106), small)
    splash.save("assets/images/splash-icon.png", "PNG")
    print("splash-icon.png done")

    # Adaptive foreground: shield art only, transparent bg, 62% safe size
    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    shield_only = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    shield_only = draw_shield(shield_only, 512, 512, 540, 600)
    shield_only = draw_power(shield_only, 512, 506, 145)
    art_small = shield_only.resize((640, 640), Image.LANCZOS)
    fg.alpha_composite(art_small, (192, 192))
    fg.save("assets/images/android-icon-foreground.png", "PNG")
    print("foreground done")

    bg = Image.new("RGB", (1024, 1024), NAVY)
    bg.save("assets/images/android-icon-background.png", "PNG")
    print("background done")

    mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    md = ImageDraw.Draw(mono)
    md.polygon(shield_points(512, 512, 540, 600), fill=(255, 255, 255, 255))
    mono_small = mono.resize((640, 640), Image.LANCZOS)
    mono_out = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    mono_out.alpha_composite(mono_small, (192, 192))
    mono_out.save("assets/images/android-icon-monochrome.png", "PNG")
    print("monochrome done")

    icon.resize((64, 64), Image.LANCZOS).convert("RGB").save("assets/images/favicon.png", "PNG")
    print("favicon done")


if __name__ == "__main__":
    main()
