# Hand-drawn straight-on structures for botanical cells 3-6.
# Same view, ramps and outline as the approved tools/heritage/build.mjs sheet:
# front walls face the camera, eaves are horizontal, roofs are seen from slightly above.
from PIL import Image

INK = (0x2a, 0x16, 0x22)


def hexes(*values):
    return [tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for v in values]


C = {
    "coral": hexes("#7a1418", "#b8222a", "#e03a36", "#ff7a66"),
    "mint": hexes("#7cbca6", "#ade2cc", "#d0f4e2", "#eefcf4"),
    "sky": hexes("#8ab6d6", "#b8d8ee", "#dcecf8", "#f2f8fc"),
    "teal": hexes("#0e5a7e", "#1c96bc", "#5ad8e8"),
    "white": hexes("#b9c4c8", "#dfe8ea", "#f6fbf8"),
    "basalt": hexes("#3a3a44", "#5c5c68", "#8a8a96"),
    "wood": hexes("#5a3420", "#8a5530", "#b87a44", "#dca46a"),
    "leaf": hexes("#1c6a2e", "#29a629", "#40cf43", "#8ef070"),
    "blue": hexes("#123a86", "#1a5cc0", "#2f86e0", "#7fc0f4"),
    "red": hexes("#7e1c22", "#c02a30", "#ea4a40", "#ff8a70"),
    "yellow": hexes("#b88a10", "#f2c420", "#ffe46a"),
    "brass": hexes("#7a5414", "#b88a24", "#e6bc44", "#fff0a0"),
    "pink": hexes("#a0206a", "#e040a0", "#ff8ad0", "#ffc0e8"),
    "soil": hexes("#3a2418", "#5a3824", "#7a4e30"),
}
POT = hexes("#a8502c", "#d8784a")


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = {}

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[(x, y)] = c

    def rect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, c)

    def ellipse(self, cx, cy, rx, ry, c):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                if nx * nx + ny * ny <= 1:
                    self.set(x, y, c)

    def image(self):
        """Ring the silhouette like Img.outline(0.7, INK), then trim to the drawing."""
        ring = {}
        for y in range(self.h):
            for x in range(self.w):
                if (x, y) in self.px:
                    continue
                for ox, oy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                    c = self.px.get((x + ox, y + oy))
                    if c:
                        ring[(x, y)] = tuple(round(a + (b - a) * .7) for a, b in zip(c, INK))
                        break
        self.px.update(ring)
        img = Image.new("RGBA", (self.w, self.h))
        for (x, y), c in self.px.items():
            img.putpixel((x, y), (*c, 255))
        return img.crop(img.getbbox())


def foundation(s, x0, x1, y0, rows=6):
    s.rect(x0, y0, x1 - x0, rows, C["basalt"][1])
    for y in range(y0, y0 + rows):
        row = y - y0
        off = 3 if (row >> 1) % 2 else 0
        for x in range(x0, x1):
            if row % 2 == 1 or (x + off) % 6 == 0:
                s.set(x, y, C["basalt"][0])
            elif (x + off) % 6 == 1 and row == 0:
                s.set(x, y, C["basalt"][2])


def steps(s, cx, y, w):
    s.rect(cx - w // 2, y, w, 2, C["basalt"][2])
    s.rect(cx - w // 2 - 1, y + 2, w + 2, 2, C["basalt"][1])
    s.rect(cx - w // 2 - 1, y + 2, w + 2, 1, C["basalt"][2])


def boards(s, x0, x1, y0, y1, ramp):
    s.rect(x0, y0, x1 - x0, y1 - y0, ramp[1])
    for y in range(y0, y1):
        if (y - y0) % 3 == 2:
            s.rect(x0, y, x1 - x0, 1, ramp[0])
        elif (y - y0) % 3 == 0:
            s.rect(x0, y, x1 - x0, 1, ramp[2])
    s.rect(x0, y0, x1 - x0, 2, ramp[0])


def door(s, cx, top, bottom, ramp):
    s.rect(cx - 5, top, 10, bottom - top, C["white"][1])
    s.rect(cx - 4, top + 2, 8, bottom - top - 2, ramp[1])
    s.rect(cx - 4, top + 2, 1, bottom - top - 2, ramp[2])
    s.rect(cx - 1, top + 2, 2, bottom - top - 2, ramp[0])
    for y in range(top + 5, bottom, 3):
        s.rect(cx - 3, y, 2, 1, ramp[0])
        s.rect(cx + 1, y, 3, 1, ramp[0])
    s.rect(cx - 4, top, 8, 2, C["teal"][2])
    s.set(cx - 1, top, C["white"][2])
    s.set(cx, top, C["white"][2])
    s.set(cx - 2, top + 9, C["brass"][3])
    s.set(cx + 1, top + 9, C["brass"][3])


def window(s, wx, top, shutter, box):
    s.rect(wx - 1, top, 11, 11, C["white"][1])
    s.rect(wx, top + 1, 9, 9, shutter[1])
    s.rect(wx + 4, top + 1, 1, 9, shutter[0])
    for y in range(top + 2, top + 10, 2):
        s.rect(wx, y, 4, 1, shutter[0])
        s.rect(wx + 5, y, 4, 1, shutter[0])
    s.rect(wx, top + 1, 9, 1, shutter[2])
    s.rect(wx - 1, top + 11, 11, 1, C["white"][0])
    s.rect(wx - 2, top + 12, 13, 1, C["white"][2])
    for x in range(wx, wx + 9):
        s.set(x, top + 11, box[2] if x % 2 else C["leaf"][2])


def veranda(s, x0, x1, top, bottom, posts):
    for px in posts:
        s.rect(px, top, 2, bottom - top, C["white"][2])
        s.rect(px + 1, top, 1, bottom - top, C["white"][0])
        s.rect(px - 1, bottom - 2, 4, 2, C["white"][1])
    for a, b in ((posts[0] + 2, posts[1]), (posts[-2] + 2, posts[-1])):
        s.rect(a, bottom - 8, b - a, 1, C["white"][2])
        s.rect(a, bottom - 1, b - a, 1, C["white"][1])
        for x in range(a + 1, b, 2):
            s.rect(x, bottom - 7, 1, 6, C["white"][1])


def lean_to(s, x0, x1, y, roof):
    for yy in range(y, y + 5):
        for x in range(x0, x1):
            c = roof[1] if x % 2 else roof[2]
            s.set(x, yy, roof[3] if yy == y else roof[0] if yy == y + 4 else c)
    s.rect(x0, y + 5, x1 - x0, 1, C["white"][2])
    for x in range(x0, x1):
        k = (x - x0) % 4
        s.set(x, y + 6, C["white"][0 if k == 2 else 2])
        if k != 2:
            s.set(x, y + 7, C["white"][1] if k == 0 else C["white"][2])
        if k in (0, 1):
            s.set(x, y + 8, C["white"][1])
        if k == 0:
            s.set(x, y + 9, C["white"][0])


def hip_roof(s, cx, top, bottom, ridge, spread, front, roof):
    """Hipped roof: lit left hip, ribbed front slope, shaded right hip."""
    for y in range(top, bottom):
        t = (y - top) / max(bottom - top - 1, 1)
        left, right = round(cx - ridge - spread * t), round(cx + ridge - 1 + spread * t)
        fl, fr = round(cx - ridge - front * t), round(cx + ridge - 1 + front * t)
        for x in range(left, right + 1):
            if x < fl:
                c = roof[2] if (x + y) % 2 else roof[3]
            elif x > fr:
                c = roof[0] if x % 2 else roof[1]
            else:
                c = roof[1] if x % 2 else roof[2]
            if x == fl:
                c = roof[3]
            elif x == fr:
                c = roof[0]
            s.set(x, y, c)
    s.rect(cx - ridge, top - 1, ridge * 2, 1, roof[3])
    s.rect(cx - ridge + 1, top - 2, ridge * 2 - 2, 1, roof[2])
    s.rect(cx - ridge - spread, bottom - 1, (ridge + spread) * 2, 1, roof[0])


def pot(s, x, y, bloom):
    s.rect(x - 1, y, 3, 3, POT[0])
    s.rect(x - 1, y, 3, 1, POT[1])
    s.ellipse(x + .5, y - 2, 2.5, 2.2, C["leaf"][1])
    s.set(x - 1, y - 3, C["leaf"][2])
    s.set(x, y - 3, bloom[2])
    s.set(x + 1, y - 2, bloom[1])
    s.set(x, y - 4, bloom[3] if len(bloom) > 3 else bloom[2])
    s.set(x - 1, y - 1, bloom[1])


def house(roof, wall, shutter, door_ramp, gable):
    w, cx = 68, 34
    s = Canvas(w, 66)
    foundation(s, 2, w - 2, 57)
    steps(s, cx, 60, 12)
    boards(s, 4, w - 4, 36, 57, wall)
    door(s, cx, 41, 57, door_ramp)
    for wx in (7, 52):
        window(s, wx, 40, shutter, C["red"])
    for wx in (21, 39):
        window(s, wx, 40, shutter, C["pink"])
    veranda(s, 4, w - 4, 37, 57, [3, 18, 48, 63])
    lean_to(s, 0, w, 30, roof)
    if gable:
        # Hipped roof with a projecting centred gable and round vent over the door.
        hip_roof(s, cx, 9, 30, 9, 25, 8, roof)
        for y in range(12, 30):
            half = (y - 12) * 12 // 17
            for x in range(cx - half - 1, cx + half + 1):
                edge = x <= cx - half or x >= cx + half - 1
                s.set(x, y, roof[3] if x < cx and edge else roof[0] if edge else C["white"][2 if x < cx else 1])
        s.set(cx - 1, 10, roof[3])
        s.set(cx, 10, roof[2])
        s.set(cx - 1, 11, roof[3])
        s.set(cx, 11, roof[1])
        s.ellipse(cx, 21.5, 3.6, 3.6, C["white"][0])
        s.ellipse(cx, 21.5, 2.6, 2.6, shutter[0])
        s.rect(cx - 2, 21, 4, 1, shutter[1])
        s.rect(cx - 1, 19, 2, 1, shutter[1])
        s.rect(cx - 1, 23, 2, 1, shutter[1])
        s.rect(cx - 13, 29, 26, 1, C["white"][0])
    else:
        hip_roof(s, cx, 8, 30, 12, 25, 7, roof)
        # Twin dormer vents on the front slope.
        for vx in (cx - 9, cx + 1):
            s.rect(vx, 16, 8, 6, C["white"][1])
            s.rect(vx + 1, 17, 6, 4, shutter[0])
            s.rect(vx + 1, 18, 6, 1, shutter[1])
            s.rect(vx + 1, 20, 6, 1, shutter[1])
            s.rect(vx - 1, 15, 10, 1, roof[3])
    for x, bloom in ((23, C["red"]), (44, C["red"]), (9, C["pink"]), (58, C["yellow"])):
        pot(s, x, 59, bloom)
    return s.image()


def red_house():
    return house(C["coral"], C["mint"], C["teal"], C["yellow"], gable=False)


def blue_house():
    return house(C["blue"], C["sky"], C["teal"], C["red"], gable=True)


def chapel():
    w, cx = 46, 23
    s = Canvas(w, 60)
    foundation(s, 3, w - 3, 52, 5)
    steps(s, cx, 55, 10)
    # Nave front: white render with quoins.
    s.rect(6, 28, w - 12, 24, C["white"][1])
    s.rect(6, 28, w - 12, 1, C["white"][0])
    for y in range(30, 52, 3):
        s.rect(6, y, 2, 2, C["white"][2])
        s.rect(w - 8, y, 2, 2, C["white"][0])
    # Front gable with coral roof edges and a white pediment.
    for y in range(13, 30):
        half = (y - 13) * 19 // 16
        for x in range(cx - half - 2, cx + half + 2):
            inner = cx - half + 1 <= x <= cx + half - 2
            s.set(x, y, (C["white"][2] if x < cx else C["white"][1]) if inner else
                  (C["coral"][3] if x < cx else C["coral"][1]))
        s.set(cx - half - 3, y, C["coral"][0]) if y > 15 else None
        s.set(cx + half + 2, y, C["coral"][0]) if y > 15 else None
    s.rect(3, 29, w - 6, 2, C["coral"][2])
    s.rect(3, 30, w - 6, 1, C["coral"][0])
    # Bell tower on the ridge.
    s.rect(cx - 4, 4, 8, 11, C["white"][1])
    s.rect(cx - 4, 4, 2, 11, C["white"][2])
    s.rect(cx - 2, 7, 4, 5, C["teal"][0])
    s.rect(cx - 1, 8, 2, 3, C["brass"][2])
    s.set(cx - 1, 8, C["brass"][3])
    s.rect(cx - 5, 3, 10, 2, C["coral"][2])
    s.rect(cx - 4, 2, 8, 1, C["coral"][3])
    s.rect(cx - 5, 4, 10, 1, C["coral"][0])
    s.rect(cx, -1, 1, 4, C["brass"][2])
    s.rect(cx - 1, 0, 3, 1, C["brass"][2])
    # Round window and arched door.
    s.ellipse(cx, 22.5, 3.5, 3.5, C["blue"][1])
    s.ellipse(cx, 22.5, 2, 2, C["blue"][3])
    s.rect(cx, 19, 1, 7, C["white"][2])
    s.rect(cx - 3, 22, 7, 1, C["white"][2])
    s.rect(cx - 5, 36, 10, 16, C["white"][0])
    s.ellipse(cx, 37.5, 4, 4, C["teal"][1])
    s.rect(cx - 4, 38, 8, 14, C["teal"][1])
    s.rect(cx - 4, 38, 1, 14, C["teal"][2])
    s.rect(cx, 35, 1, 17, C["teal"][0])
    s.set(cx - 2, 44, C["brass"][3])
    s.set(cx + 2, 44, C["brass"][3])
    # Lancet windows.
    for wx in (11, w - 14):
        s.rect(wx - 1, 35, 5, 11, C["white"][0])
        s.rect(wx, 36, 3, 9, C["blue"][2])
        s.set(wx + 1, 35, C["blue"][2])
        s.rect(wx, 36, 1, 9, C["blue"][3])
        s.rect(wx - 1, 46, 5, 1, C["white"][2])
    for x, bloom in ((cx - 9, C["pink"]), (cx + 8, C["red"])):
        pot(s, x, 54, bloom)
    return s.image()


def flower_bed():
    w = 42
    s = Canvas(w, 30)
    # Back kerb seen from above, then a mounded planting and the straight basalt front face.
    s.rect(2, 9, w - 4, 2, C["basalt"][2])
    s.rect(3, 11, w - 6, 8, C["soil"][1])
    for i in range(7):
        x = 6 + i * 5
        s.ellipse(x + .5, 11 + (i % 2), 4.2, 4.5 + (i % 3), C["leaf"][0])
    for i in range(7):
        x = 6 + i * 5
        s.ellipse(x - .5, 10 + (i % 2), 3, 3.4 + (i % 3) * .6, C["leaf"][1])
        s.set(x - 2, 8 + (i % 2) - i % 3, C["leaf"][3])
        s.set(x - 1, 8 + (i % 2) - i % 3, C["leaf"][2])
    blooms = (C["pink"], C["yellow"], C["red"], C["pink"], C["red"], C["yellow"], C["red"], C["pink"])
    spots = ((5, 9), (11, 7), (16, 11), (21, 6), (26, 10), (31, 7), (36, 10), (9, 14),
             (19, 15), (29, 15), (35, 14), (14, 5), (24, 13), (3, 15), (38, 6))
    for n, (x, y) in enumerate(spots):
        bloom = blooms[n % len(blooms)]
        s.set(x, y, bloom[2])
        s.set(x + 1, y, bloom[1])
        s.set(x, y + 1, bloom[1])
        s.set(x + 1, y + 1, bloom[0])
        s.set(x, y - 1, bloom[3] if len(bloom) > 3 else bloom[2])
    foundation(s, 1, w - 1, 19, 7)
    s.rect(1, 18, w - 2, 1, C["basalt"][2])
    # Leaves spill over the front kerb.
    for x in (5, 14, 27, 35):
        s.set(x, 18, C["leaf"][2])
        s.set(x + 1, 18, C["leaf"][1])
        s.set(x, 19, C["leaf"][1])
    return s.image()


DRAWN = {3: red_house, 4: blue_house, 5: chapel, 6: flower_bed}
