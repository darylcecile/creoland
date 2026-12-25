# Build public/heritage/botanical.png from source.png (3x3 sheet; RGBA, transparent backdrop).
# Run: uv run --with pillow --with numpy python tools/heritage/botanical/build.py
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from structures import DRAWN

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
SRC = HERE / "source.png"
OUT = ROOT / "public/heritage/botanical.png"
PREVIEW = HERE / "preview.png"
CELL = 96
# Final (w, h) per cell, row-major, including the 1px outline.
SIZES = [(58, 47), (42, 56), (57, 54),
         (69, 62), (70, 64), (56, 54),
         (38, 29), (37, 36), (49, 46)]
BUILDINGS = {3, 4, 5}
STONELESS = {0, 1, 2, 7}

# Outline first, then shadow to highlight.
RAMPS = {
    "leaf": ["12323a", "0f5a4e", "1c8a3c", "36bf3c", "7fe33e", "c8f65c"],
    "red": ["3a1022", "8e1a26", "c8262e", "ee423c", "ff7a66"],
    "flame": ["4a1020", "a81c24", "e02c24", "ff5030", "ff9a4a"],
    "blue": ["142050", "1a4ea8", "1f72d8", "3b98f2", "84ccfa"],
    "teal": ["12304c", "0e5a7e", "1c96bc", "42c4d8", "9aeef0"],
    "gold": ["4a2a14", "b06e14", "e8a820", "ffd030", "fff08a"],
    "wood": ["2a1622", "5a3420", "96592f", "c98a4c", "f0c484"],
    "stone": ["22202c", "3a3a48", "5c5c6c", "8a8a9a", "b8bcc8"],
    "white": ["3a3a54", "8a9cc0", "c0d0e4", "e8f0f6", "fffdf4"],
    "pink": ["4a1238", "a0206a", "e040a0", "ff8ad0", "ffc0e8"],
}
NAMES = list(RAMPS)
LEAF, RED, FLAME, BLUE, TEAL, GOLD, WOOD, STONE, WHITE, PINK = range(len(NAMES))
ROOFS = {3: RED, 4: BLUE, 5: RED}
COLOURS = [np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in RAMPS[n]]) for n in NAMES]
# Small accents lose a plain majority vote to the leaves around them.
VOTE = np.array([1, 1.25, 1.25, 1.2, 1.2, 1.35, 1, 1, 1, 1.6])


def shift(a, dx, dy):
    """Shift a 2D array without wrapping."""
    out = np.zeros_like(a)
    h, w = a.shape
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = \
        a[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def neighbours(mask):
    return [shift(mask, dx, dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]


def grow(mask):
    return mask | np.logical_or.reduce(neighbours(mask))


def main_body(mask):
    """Drop debris, such as leaf tips spilling over from the next cell."""
    rest, kept = mask.copy(), np.zeros_like(mask)
    while rest.any():
        seed = np.zeros_like(mask)
        seed[tuple(np.argwhere(rest)[0])] = True
        while True:
            following = grow(seed) & rest
            if (following == seed).all():
                break
            seed = following
        rest &= ~seed
        if seed.sum() > 400:
            kept |= seed
    return kept


def foreground(rgba):
    """Use the source alpha, then trim the pale antialiased fringe."""
    mask = rgba[..., 3] > 127
    rgb = rgba[..., :3]
    soft = (rgba[..., 3] < 250) & (rgb.min(2) > 150)
    for _ in range(2):
        mask &= ~(grow(~mask) & soft)
    return main_body(mask)


def classify(rgb, index):
    """Label every source pixel with the material whose ramp will paint it."""
    r, g, b = (rgb[..., k].astype(float) for k in range(3))
    high, low = rgb.max(2).astype(float), rgb.min(2).astype(float)
    chroma = np.maximum(high - low, 1)
    sat = chroma / np.maximum(high, 1)
    hue = np.where(high == r, (g - b) / chroma % 6,
                   np.where(high == g, (b - r) / chroma + 2, (r - g) / chroma + 4)) * 60
    neutral = np.where(high > 165, WHITE, STONE)
    warm = np.where((sat > .72) & (high > 175), GOLD, WOOD)
    label = np.select(
        [sat < .2, hue < 24, hue < 52, hue < 170, hue < 203, hue < 260, hue < 342],
        [neutral, FLAME if index not in BUILDINGS else RED, warm, LEAF, TEAL, BLUE, PINK], RED)
    label[(chroma < 40) & (high < 120)] = STONE
    if index not in BUILDINGS:
        label[(label == BLUE) | (label == TEAL)] = STONE
    if index in STONELESS:
        # Near-black gaps between leaves are leaf shadow, not rock.
        label[(label == STONE) | (label == WHITE)] = LEAF
    if index == 4:
        label[label == TEAL] = BLUE
    label[(label == RED) & (sat < .5)] = WOOD
    label[(label == FLAME) & (sat < .6)] = WOOD
    return label


def reduce_blocks(values, size):
    return np.asarray(Image.fromarray(values.astype(np.float32)).resize(size, Image.BOX))


def tones(light, label, mask, index):
    """Quantise light to ramp steps, stretching contrast per material."""
    h, w = mask.shape
    yy, xx = np.mgrid[0:h, 0:w]
    smooth = np.asarray(Image.fromarray(light.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(float)
    broad = np.asarray(Image.fromarray(light.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(float)
    crisp = light + .5 * (light - smooth)
    out = np.zeros(mask.shape, int)
    for material in range(len(NAMES)):
        area = mask & (label == material)
        if not area.any():
            continue
        steps = len(COLOURS[material]) - 1
        roof = area & (yy < h * .55) if material == ROOFS.get(index) else np.zeros_like(area)
        value = np.where(roof, broad, crisp)
        if material == WHITE:
            level = (value - 120) / 125
        else:
            lo, hi = np.percentile(value[area], (6, 94))
            level = (value - lo) / max(hi - lo, 12)
        if material in (LEAF, FLAME) and index not in BUILDINGS:
            # One broad light from the upper left, so the canopy reads as a volume.
            ys, xs = np.nonzero(area)
            fall = (yy - ys.min()) / max(np.ptp(ys), 1) * .7 + (xx - xs.min()) / max(np.ptp(xs), 1) * .3
            level = .62 * level + .6 * (1 - fall) - .18
        if material == STONE:
            level *= .8
        if roof.any():
            level = np.where(roof, np.clip(level, 0, 1) * .8 + .1, level)
        out[area] = 1 + np.clip((level * steps).astype(int), 0, steps - 1)[area]
        # Corrugated iron: one rib every third column, a single tone darker.
        ribs = roof & (xx % 3 == 0) & (out > 1)
        out[ribs] -= 1
    return out


def tidy(label, tone, mask):
    """Merge single-pixel noise into the surrounding cluster."""
    key = label * 10 + tone
    around = np.stack([np.where(m, k, -1) for m, k in zip(neighbours(mask), neighbours(key))])
    result = key.copy()
    for y, x in zip(*np.nonzero(mask)):
        near = around[:, y, x]
        near = near[near >= 0]
        if len(near) < 3 or key[y, x] in near:
            continue
        values, counts = np.unique(near, return_counts=True)
        same = values // 10 == label[y, x]
        if same.any() and counts[same].max() >= 2:
            result[y, x] = values[same][counts[same].argmax()]
    return result // 10, result % 10


def sprite(rgba, index):
    rgb, mask = rgba[..., :3], foreground(rgba)
    ys, xs = np.nonzero(mask)
    window = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    rgb, mask = rgb[window], mask[window]
    size = tuple(v - 2 for v in SIZES[index])
    label = classify(rgb, index)
    light = rgb @ np.array([.3, .59, .11])
    cover = reduce_blocks(mask, size)
    shares = np.stack([reduce_blocks(mask & (label == m), size) for m in range(len(NAMES))])
    chosen = (shares * VOTE[:, None, None]).argmax(0)
    # Light comes only from the winning material, so colours never bleed together.
    lights = np.stack([reduce_blocks(light * (mask & (label == m)), size) for m in range(len(NAMES))])
    chosen_light = np.take_along_axis(lights, chosen[None], 0)[0]
    chosen_share = np.take_along_axis(shares, chosen[None], 0)[0]
    solid = cover >= .45
    solid &= np.logical_or.reduce(neighbours(solid))
    chosen_light = np.where(solid, chosen_light / np.maximum(chosen_share, 1e-6), 0)
    tone = tones(chosen_light, chosen, solid, index)
    chosen, tone = tidy(chosen, tone, solid)
    return outline(np.pad(chosen, 1), np.pad(tone, 1), np.pad(solid, 1))


def outline(label, tone, mask):
    """Paint the ramps, then ring the silhouette in each material's darkest tone."""
    out = np.zeros((*mask.shape, 4), np.uint8)
    for material, colours in enumerate(COLOURS):
        area = mask & (label == material)
        out[area, :3] = colours[tone[area]]
        out[area, 3] = 255
    ring = grow(mask) & ~mask
    for near, material in zip(neighbours(mask), neighbours(label)):
        for m, colours in enumerate(COLOURS):
            area = ring & near & (material == m) & (out[..., 3] == 0)
            out[area] = (*colours[0], 255)
    return Image.fromarray(out)


def main():
    source = Image.open(SRC).convert("RGBA")
    w, h = source.size
    atlas = Image.new("RGBA", (CELL * 3, CELL * 3))
    for index, size in enumerate(SIZES):
        cx, cy = index % 3, index // 3
        if index in DRAWN:
            image = DRAWN[index]()
            size = image.size
        else:
            cell = source.crop((cx * w // 3, cy * h // 3, (cx + 1) * w // 3, (cy + 1) * h // 3))
            image = sprite(np.asarray(cell).astype(int), index)
        if image.size != size or image.getbbox() != (0, 0, *size) or max(size) > CELL - 2:
            raise SystemExit(f"cell {index}: expected {size}, drew {image.getbbox()}")
        atlas.alpha_composite(image, (cx * CELL + (CELL - size[0]) // 2, cy * CELL + CELL - size[1] - 2))
    atlas.save(OUT, optimize=True)
    # Same lawn checker as the approved heritage sheet.
    backdrop = Image.new("RGBA", atlas.size, (168, 240, 75, 255))
    for y in range(0, atlas.height, 8):
        for x in range(y % 16, atlas.width, 16):
            backdrop.paste((154, 222, 72, 255), (x, y, x + 8, y + 8))
    backdrop.alpha_composite(atlas)
    backdrop.resize((atlas.width * 4, atlas.height * 4), Image.NEAREST).save(PREVIEW)


main()
