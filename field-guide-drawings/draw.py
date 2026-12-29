"""
Draws the Mikatoa species 02-06 in the way of the original Nudibranch drawing
(01-mint-drifter.svg), with the strokes that drawing is made of:

  stripe    a long form along the body, tapered at both ends
  shoulder  a ball on the flank with a joined arm in front and behind, running back
            along the body as a stripe
  finger    a loose form between the arms: round at the base, pointed at the tip
  skin      the fine outline, which follows every form and runs on past its tip

Pose and anatomy of each species follow Ernst Haeckel's plates (see README.md).

    python draw.py [folder to write to]      # needs numpy, scipy, potrace
"""
import math
import re
import subprocess
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.interpolate import CubicSpline

SIZE = 1000                     # viewBox 0 0 1000 1000
PAD = 200                       # room around it while drawing; the result is centred
FULL = SIZE + 2 * PAD
RES = 3                         # pixels per unit while drawing
RIM = 13                        # paper between a form and the skin
GAP = 9                         # paper between two forms


class Drawing:
    def __init__(self, body, width):
        """body: points from head to tail; width: half the body's width along it"""
        pts = np.array(body, float)
        along = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
        self.length = along[-1]
        self.curve = CubicSpline(along / along[-1], pts)
        self.width = lambda u: np.interp(u, np.linspace(0, 1, len(width)), width)
        self.taken = np.zeros((FULL * RES, FULL * RES), bool)
        self.skin = self.taken.copy()
        self.forms = []
        us = np.linspace(0, 1, 400)
        self.sweep(self.skin, [(*self.at(u), self.width(u) + RIM * (1 - 0.8 * u)) for u in us])

    # -- places on the body

    def at(self, u, across=0.0):
        """a point at u along the body, across = -1 … 1 from flank to flank"""
        p, t = self.curve(u), self.curve(u, 1)
        t = t / np.hypot(*t)
        return p + across * self.width(u) * np.array([-t[1], t[0]])

    def heading(self, u, side, angle):
        """straight out from the flank at angle 0, towards the tail for positive angles"""
        t = self.curve(u, 1)
        out = math.atan2(t[0] * side, -t[1] * side)
        return out - side * math.radians(angle)

    # -- strokes: lists of discs (x, y, radius)

    def sweep(self, mask, discs):
        for x, y, r in discs:
            x, y, r = x + PAD, y + PAD, max(r, 0.6)
            x0, x1 = int((x - r) * RES), int((x + r) * RES) + 2
            y0, y1 = int((y - r) * RES), int((y + r) * RES) + 2
            yy, xx = np.ogrid[y0:y1, x0:x1]
            mask[y0:y1, x0:x1] |= (xx - x * RES) ** 2 + (yy - y * RES) ** 2 <= (r * RES) ** 2

    def limb(self, start, heading, length, width, bend=0.0, belly=0.3, base=0.6, past=0.26):
        """a finger; its skin runs on past the tip. bend turns it on the way (degrees)"""
        n = 120
        bend = math.radians(bend)
        x, y = start
        discs, skin = [], []
        step = length / n
        for i in range(int(n * (1 + past)) + 1):
            t = i / n
            if t <= belly:
                f = base + (1 - base) * math.sin(t / belly * math.pi / 2)
            else:
                f = max(0.0, 1 - ((t - belly) / (1 - belly)) ** 1.5)
            if t <= 1:
                discs.append((x, y, width / 2 * f))
            # the skin: the same shape, drawn out longer and thinner
            q = t / (1 + past)
            thin = 1.0 if q < belly else 1 - (q - belly) / (1 - belly)
            skin.append((x, y, max(width / 2 * f + RIM * 0.55 * (t <= 1), (width / 2 * max(f, thin) + RIM) * thin ** 0.8)))
            a = heading + bend * t
            x, y = x + math.cos(a) * step, y + math.sin(a) * step
        self.sweep(self.skin, skin)
        return discs

    def stripe(self, u0, u1, across, width, belly=0.35, wave=0.0, waves=4, ends=(0.25, 0.0)):
        """along the body from u0 to u1; across may run from one value to another"""
        a0, a1 = across if isinstance(across, tuple) else (across, across)
        discs = []
        for t in np.linspace(0, 1, 260):
            if t < belly:
                f = ends[0] + (1 - ends[0]) * math.sin(t / belly * math.pi / 2)
            else:
                f = ends[1] + (1 - ends[1]) * (1 - ((t - belly) / (1 - belly)) ** 1.6)
            a = a0 + (a1 - a0) * t + wave * math.sin(t * waves * 2 * math.pi)
            discs.append((*self.at(u0 + (u1 - u0) * t, a), width / 2 * f))
        return discs

    def form(self, *strokes, cut=None, melt=0):
        """the strokes as one black form, kept clear of the forms before it"""
        mask = np.zeros_like(self.taken)
        for s in strokes:
            self.sweep(mask, s)
        if cut:                 # a line of paper into the form, e.g. a leaf's vein
            knife = np.zeros_like(mask)
            self.sweep(knife, cut)
            mask &= ~knife
        # only look at the part of the page around the form
        ys, xs = np.nonzero(mask.any(1))[0], np.nonzero(mask.any(0))[0]
        m = 2 * GAP * RES
        window = (slice(max(0, ys[0] - m), ys[-1] + m), slice(max(0, xs[0] - m), xs[-1] + m))
        small, taken = mask[window], self.taken[window]
        if melt:                # fill the corners between joined strokes, as with a brush
            small |= ndimage.gaussian_filter(small.astype(np.float32), melt * RES) > 0.42
        if taken.any():
            small &= ndimage.distance_transform_edt(~taken) > GAP * RES
        # soften the corners the cuts left
        small = ndimage.gaussian_filter(small.astype(np.float32), 1.6 * RES) > 0.5
        taken |= small
        parts, n = ndimage.label(small)
        for i in range(1, n + 1):
            part = ndimage.binary_fill_holes(parts == i)
            if part.sum() > 330 * RES ** 2:
                self.forms.append((part, window[1].start, window[0].start))

    # -- the original's motif

    def shoulder(self, u, side, arms, fingers, back=0.16, size=1.0, ball=15, reach=1.25, width=None):
        """arms and fingers: (angle, length, width, bend). The arms are joined to the
        shoulder, the fingers stand free around its ball"""
        width = width or 0.5 * self.width(u)
        root = self.at(u, side * 0.8)
        ball_at = self.at(u, side * 1.0) + 0
        strokes = [self.stripe(u - 0.035, u + back, (side * 0.62, side * 0.7), width, belly=0.25),
                   [(*ball_at, ball * size)]]
        for angle, length, w, bend in arms:
            strokes.append(self.limb(root, self.heading(u, side, angle), length * size, w * size,
                                     -side * bend, belly=0.25, base=0.9))
        self.form(*strokes, melt=5)
        for angle, length, w, bend in fingers:
            h = self.heading(u, side, angle)
            start = ball_at + (ball * size + GAP + w * size * 0.35) * reach * np.array([math.cos(h), math.sin(h)])
            self.form(self.limb(start, h, length * size, w * size, -side * bend))

    def head(self, u=0.0, size=1.0):
        """the mark on the head: a crescent with two prongs towards the body"""
        r = self.width(u) * 0.62 * size
        t = self.curve(u, 1) / np.hypot(*self.curve(u, 1))
        n, c = np.array([-t[1], t[0]]), self.curve(u)
        arc = []
        for a in np.linspace(-1, 1, 90):
            p = c - t * r * (0.75 * math.cos(a * 1.75)) + n * r * math.sin(a * 1.75)
            arc.append((*p, 0.27 * r * (1 - abs(a) ** 1.8)))
        prongs = [[(*(c - t * r * 0.7 + (t * (1.75 + 0.2 * k) + n * 0.3 * k) * r * v), 0.17 * r * (1 - v ** 1.4))
                   for v in np.linspace(0, 1, 60)] for k in (0.2,)]
        self.form(arc, *prongs, melt=2)

    def free(self, start, angle, length, width, bend=0.0, **kw):
        """a finger anywhere; angle in degrees on the page (0 = right, 90 = down)"""
        self.form(self.limb(start, math.radians(angle), length, width, bend, **kw))

    # -- to SVG

    def svg(self):
        skin = ndimage.binary_fill_holes(self.skin | (ndimage.distance_transform_edt(~self.taken) < 0.6 * RIM * RES))
        # round the notches between limbs a little, keep the points
        soft = ndimage.gaussian_filter(skin.astype(np.float32), 5 * RES) > 0.5
        skin = ndimage.gaussian_filter((skin | soft).astype(np.float32), 0.8 * RES) > 0.5
        parts, n = ndimage.label(skin)
        if n > 1:
            skin = parts == 1 + np.argmax(ndimage.sum(skin, parts, range(1, n + 1)))
        # centre the animal on the page
        ys, xs = np.nonzero(skin.any(1))[0], np.nonzero(skin.any(0))[0]
        dx, dy = (SIZE / 2 - (v[0] + v[-1]) / 2 / RES for v in (xs, ys))
        out = ['<?xml version="1.0" encoding="UTF-8"?>'
               f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">']
        out.append(f'<path id="outline" d="{trace(skin, dx, dy)}" fill="none" stroke="#000" stroke-width="1"/>')
        out += [f'<path id="p{i}" d="{trace(f, dx + x / RES, dy + y / RES)}"/>'
                for i, (f, x, y) in enumerate(self.forms, 1)]
        return "\n".join(out + ["</svg>", ""])


def trace(mask, dx, dy):
    """a mask without holes as one smooth path (Potrace), in the drawing's units, moved
    by dx, dy"""
    h, w = mask.shape
    pbm = b"P4\n%d %d\n" % (w, h) + np.packbits(mask, axis=1).tobytes()
    svg = subprocess.run(["potrace", "-s", "-t", "40", "-a", "1.3", "-O", "1.2", "-o", "-", "-"],
                         input=pbm, capture_output=True, check=True).stdout.decode()
    d = re.search(r'<path d="([^"]+)"', svg).group(1)
    d = d[: d.index("z") + 1]
    k = 0.1 / RES               # Potrace counts in tenths of a pixel, upwards from the bottom
    out, start, odd = [], False, False
    for tok in re.findall(r"[a-zA-Z]|-?[\d.]+", d):
        if tok.isalpha():
            out.append(tok)
            start, odd = tok == "M", False
            continue
        v = float(tok) * k * (-1 if odd else 1)
        if start:               # the start is a place, everything after it a step
            v += h / RES + dy if odd else dx
        out.append(f"{v:.2f}")
        odd = not odd
    return " ".join(out)


# ---------------------------------------------------------------- the species

def coral_flame():
    """after Facelina auriculata: two long feelers, dense flames in groups along the back"""
    d = Drawing([(400, 235), (520, 330), (640, 480), (700, 650), (690, 800), (600, 945)],
                [40, 62, 60, 52, 34, 3])
    d.head(0.045)
    d.form(d.stripe(0.13, 0.97, 0, 38, belly=0.3))
    head = d.at(0.0)
    d.free(head + [-22, 14], 176, 215, 27, -58, belly=0.12)
    d.free(head + [6, -26], -78, 235, 27, 92, belly=0.12)
    # the outer side has more room than the inner one
    for side, groups in ((-1, ((0.18, 1.1, 4), (0.39, 1.05, 4), (0.58, 0.88, 3), (0.74, 0.62, 3))),
                         (1, ((0.2, 1.05, 3), (0.44, 0.86, 3), (0.66, 0.68, 3)))):
        for u, size, n in groups:
            d.shoulder(u, side, [(-48, 118, 27, 34)],
                       [(a, 132 - 8 * abs(i - 1), 26, 26) for i, a in enumerate(np.linspace(-14, 62, n))],
                       back=0.14, size=size, ball=15)
    return d


def lavender_dancer():
    """after Okenia elegans: a plume of gills on the back, a wavy mantle, a swinging body"""
    d = Drawing([(265, 760), (350, 655), (470, 560), (590, 440), (690, 290), (850, 110)],
                [58, 84, 98, 92, 62, 3])
    d.head(0.05, 0.75)
    d.form(d.stripe(0.14, 0.54, (0.05, 0.0), 40, belly=0.4, ends=(0.2, 0.0)))
    # the plume: a ball with a fan of gills, swept back over the body
    hub = d.at(0.66, 0.0)
    plume = [(-168, 175, 28, 42), (-146, 215, 33, 36), (-124, 240, 36, 26), (-101, 235, 36, 12),
             (-78, 190, 31, -4)]
    d.form([(*hub, 25)], d.stripe(0.66, 0.98, (0, 0), 34, belly=0.15, ends=(0.8, 0.0)))
    for a, length, w, bend in plume:
        r = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        d.free(hub + 48 * r, a, length, w, bend)
    # the mantle's edge: long waves on both flanks
    d.form(d.stripe(0.04, 0.9, 0.62, 34, belly=0.35, wave=0.09, waves=3.5, ends=(0.1, 0.0)))
    d.form(d.stripe(0.04, 0.56, -0.62, 32, belly=0.35, wave=0.09, waves=2, ends=(0.1, 0.0)))
    # small fringes along the mantle
    for side, us in ((1, (0.2, 0.31, 0.42, 0.53, 0.64, 0.75)), (-1, (0.2, 0.31, 0.42))):
        for i, u in enumerate(us):
            d.form(d.limb(d.at(u, side * 1.02), d.heading(u, side, 32), 92 - 5 * i, 25, -side * 34))
    # feelers
    d.free(d.at(0.0, 0.75), 92, 165, 27, 50, belly=0.15)
    d.free(d.at(0.0, 0.05), 128, 150, 25, 42, belly=0.15)
    d.free(d.at(0.02, -0.85), 190, 175, 28, -38, belly=0.18)
    return d


def leaf_sleeper():
    """after Hermaea bifida: a slender body in a coat of leaves, each with its vein"""
    d = Drawing([(735, 195), (640, 275), (500, 385), (400, 540), (355, 710), (215, 930)],
                [32, 42, 46, 42, 28, 3])
    d.head(0.03, 1.25)
    d.form(d.stripe(0.1, 0.98, 0, 32, belly=0.3, ends=(0.4, 0.0)))
    d.free(d.at(0.0, -0.4) + [8, -20], -82, 125, 25, 22, belly=0.2)
    d.free(d.at(0.0, 0.4) + [20, 4], 4, 125, 25, -30, belly=0.2)
    # more leaves on the outer side of the curve than on the inner one
    for side, us in ((1, np.linspace(0.14, 0.72, 7)), (-1, np.linspace(0.16, 0.7, 5))):
        for i, u in enumerate(us):
            k = (u - 0.14) / 0.58
            length = 150 + 85 * math.sin(math.pi * min(1, k * 0.85 + 0.12))
            w = length * 0.25
            start, h = d.at(u, side * 1.25), d.heading(u, side, 24 + 26 * k)
            leaf = d.limb(start, h, length, w, -side * 26, belly=0.42, base=0.3)
            vein = [(x, y, 2.6 * (1 - k / 75)) for k, (x, y, r) in enumerate(leaf[:70])]
            d.form(leaf, cut=[(leaf[0][0] - 12 * math.cos(h) * j / 6, leaf[0][1] - 12 * math.sin(h) * j / 6, 3)
                              for j in range(7)] + vein)
    return d


def sand_ember():
    """after Doto coronata: thick bunches of buds, two horns in wide collars"""
    d = Drawing([(765, 215), (660, 330), (520, 455), (380, 590), (255, 745), (95, 925)],
                [58, 66, 70, 62, 44, 3])
    d.head(0.045, 0.85)
    d.form(d.stripe(0.13, 0.97, 0, 42, belly=0.35))
    for side in (1, -1):
        d.form(d.limb(d.at(0.03, side * 0.55), d.heading(0.03, side, -38), 92, 40, side * 25, belly=0.4, base=0.7))
        d.free(d.at(0.0, side * 0.5) + [16, -16], -45 + side * 20, 118, 19, side * -14, belly=0.15)
        for u, size in ((0.2, 0.98), (0.38, 1.08), (0.56, 0.96), (0.73, 0.68)):
            d.shoulder(u, side, [(-62, 88, 30, 24)],
                       [(-30, 78, 38, 14), (10, 100, 42, 10), (50, 84, 38, 8)],
                       back=0.12, size=size, ball=19, reach=1.1)
    return d


def ink_ghost():
    """after Ancula gibbosa: almost only body, long lines, one small crown of gills"""
    d = Drawing([(845, 250), (820, 400), (735, 560), (570, 660), (380, 665), (230, 700), (70, 800)],
                [44, 58, 74, 70, 50, 30, 3])
    d.head(0.03)
    d.form(d.stripe(0.1, 0.42, (0, 0.05), 36, belly=0.4, ends=(0.3, 0.0)))
    hub = d.at(0.47, 0.05)
    d.form([(*hub, 21)], d.stripe(0.47, 0.98, (0.05, 0), 36, belly=0.12, ends=(0.8, 0.0)))
    for a, length, w, bend in ((-176, 120, 25, 40), (-150, 165, 30, 32), (-124, 185, 33, 20),
                               (-97, 160, 30, 6), (-70, 105, 24, -8)):
        r = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        d.free(hub + 42 * r, a, length, w, bend)
    for side in (1, -1):
        d.form(d.stripe(0.1, 0.66 if side < 0 else 0.34, side * 0.62, 32, belly=0.3, ends=(0.15, 0.0)))
        d.form(d.stripe(0.7 if side < 0 else 0.6, 0.92, side * 0.6, 20, belly=0.3, ends=(0.1, 0.0)))
        # horns, each with a side finger
        d.free(d.at(0.0, side * 0.55) + [0, -20], -90 + side * -26, 135, 25, side * -22, belly=0.2)
        d.form(d.limb(d.at(0.09, side * 1.05), d.heading(0.09, side, -18), 105, 23, -side * 40))
        d.form(d.limb(d.at(0.19, side * 1.05), d.heading(0.19, side, 12), 88, 22, -side * 36))
    return d


SPECIES = {
    "02-coral-flame": coral_flame, "03-lavender-dancer": lavender_dancer,
    "04-leaf-sleeper": leaf_sleeper, "05-sand-ember": sand_ember, "06-ink-ghost": ink_ghost,
}

def write(job):
    name, out = job
    drawing = SPECIES[name]()
    (out / f"{name}.svg").write_text(drawing.svg())
    return f"{name}: {len(drawing.forms)} forms"


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
    with Pool(len(SPECIES)) as pool:
        print(*pool.map(write, [(name, out) for name in SPECIES]), sep="\n")
