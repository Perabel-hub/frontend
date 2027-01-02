"""Models the creatures of the mahjong shows and writes them as small binary files.

blender --background --factory-startup --python bake.py -- <folder> [name ...]

Every creature is told as a field of distances that is put together from simple bodies. All of it is made for this game.
File: u32 vertices, u32 indices, f32 size, then i16 x 4 (place, stuff), i8 x 3 + u8 (normal, open sky) per vertex, then u16 indices.
Stuff: 0 skin, 1 horn and teeth, 2 hair and feathers, 3 eyes, 4 inside, 5 metal, 6 cloth.
"""
import sys, struct, math
import numpy as np
import openvdb as vdb
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

F = np.float32
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

class Field:
    """Distances on a grid, one layer for each kind of stuff."""
    def __init__(self, low, high, step):
        self.low, self.step = np.array(low, F), step
        n = [int(math.ceil((b - a) / step)) for a, b in zip(low, high)]
        self.n = n
        self.axes = [self.low[i] + np.arange(n[i], dtype=F) * step for i in range(3)]
        self.layers = {}
    def layer(self, stuff):
        if stuff not in self.layers: self.layers[stuff] = np.full(self.n, 1.0, F)
        return self.layers[stuff]
    def box(self, low, high, pad):
        out = []
        for i in range(3):
            a = int(max(0, math.floor((low[i] - pad - self.low[i]) / self.step))); b = int(min(self.n[i], math.ceil((high[i] + pad - self.low[i]) / self.step) + 1))
            out.append(slice(a, max(a, b)))
        return tuple(out)
    def grid(self, s): return np.meshgrid(*[ax[c] for ax, c in zip(self.axes, s)], indexing="ij")
    def add(self, stuff, s, d, k=0.06, cut=False):
        if d.size == 0: return
        have = self.layer(stuff)
        have[s] = -smin(-have[s], d, k) if cut else smin(have[s], d, k)
    def cone(self, stuff, a, b, ra, rb, k=0.06, cut=False, flat=(1, 1, 1)):
        a, b = np.array(a, F), np.array(b, F); r = max(ra, rb)
        s = self.box(np.minimum(a, b) - r / min(flat), np.maximum(a, b) + r / min(flat), 0.12 + k)
        x, y, z = self.grid(s); ab = b - a; ll = float(ab @ ab) + 1e-9
        px, py, pz = x - a[0], y - a[1], z - a[2]
        h = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / ll, 0, 1)
        d = np.sqrt(((px - ab[0] * h) * flat[0]) ** 2 + ((py - ab[1] * h) * flat[1]) ** 2 + ((pz - ab[2] * h) * flat[2]) ** 2) - (ra + (rb - ra) * h)
        self.add(stuff, s, d, k, cut)
    def chain(self, stuff, pts, radii, k=0.05, smooth=4, cut=False, flat=(1, 1, 1)):
        P, R = curve(pts, radii, smooth)
        for i in range(len(P) - 1): self.cone(stuff, P[i], P[i + 1], R[i], R[i + 1], k, cut, flat)
    def ball(self, stuff, c, r, k=0.06, cut=False):
        r = np.array(r if np.ndim(r) else (r, r, r), F); c = np.array(c, F)
        s = self.box(c - r, c + r, 0.12 + k); x, y, z = self.grid(s)
        q = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2)
        self.add(stuff, s, (q - 1) * float(r.min()), k, cut)
    def slab(self, stuff, c, half, round_=0.02, k=0.0, turn=(0, 0, 0), cut=False, bend=0.0):
        c = np.array(c, F); half = np.array(half, F); r = float(np.linalg.norm(half)) + abs(bend)
        s = self.box(c - r, c + r, 0.1); x, y, z = self.grid(s); p = [x - c[0], y - c[1], z - c[2]]
        for axis, angle in zip((0, 1, 2), turn):
            if angle:
                i, j = [(1, 2), (2, 0), (0, 1)][axis]; co, si = math.cos(-angle), math.sin(-angle)
                p[i], p[j] = p[i] * co - p[j] * si, p[i] * si + p[j] * co
        if bend: p[1] = p[1] - bend * (p[0] ** 2 + p[2] ** 2)
        q = [np.abs(p[i]) - half[i] + round_ for i in range(3)]
        d = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - round_
        self.add(stuff, s, d, k, cut)

def curve(pts, radii, n):
    P, R = np.array(pts, F), np.array(radii, F)
    if len(P) < 3 or n <= 1: return P, R
    out, rs = [], []
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    for i in range(len(P) - 1):
        for j in range(n):
            t = j / n; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); rs.append(R[i] + (R[i + 1] - R[i]) * t)
    out.append(P[-1]); rs.append(R[-1])
    return np.array(out, F), np.array(rs, F)
def both(run):
    for s in (-1, 1): run(s)
rng = np.random.default_rng(7)
def lock(f, at, way, long, r, bend, stuff=2, k=0.02, curl=0.25):
    """One lock of hair or a flame: it starts thick, swings and ends in a point."""
    at, way = np.array(at, F), np.array(way, F); way = way / np.linalg.norm(way); bend = np.array(bend, F)
    f.chain(stuff, [at, at + way * long * .35 + bend * long * .1, at + way * long * .7 + bend * long * curl, at + way * long * .9 + bend * long * (curl * 2.3)], [r, r * 1.05, r * .6, .008], k, 3)

def dragon():
    f = Field((-1.05, -1.15, -2.1), (1.05, 1.55, 1.5), 0.0165)
    f.ball(0, (0, .14, -.28), (.43, .36, .52)); f.chain(0, [(0, .16, 0), (0, .13, .5), (0, .17, .95)], [.34, .25, .225], .1)
    f.ball(0, (0, .2, 1.03), (.2, .15, .14), .1)
    def side(s):
        f.ball(0, (s * .125, .29, 1.06), .105, .07); f.ball(0, (s * .16, .3, 1.17), .05, .03, True)
        f.chain(0, [(s * .09, .33, .62), (s * .25, .49, .26), (s * .4, .56, -.1), (s * .5, .7, -.34)], [.05, .1, .085, .02], .05)
        f.ball(0, (s * .32, .33, .2), .125, .05, True); f.ball(3, (s * .29, .32, .18), .105, 0)
        f.chain(0, [(s * .31, .2, .32), (s * .37, .2, .1)], [.045, .06], .04)
        f.chain(0, [(s * .1, .02, 1.14), (s * .2, -.02, .95), (s * .25, .03, .6), (s * .33, -.04, .25), (s * .42, -.02, -.1)], [.06, .075, .06, .07, .09], .05)
        f.ball(0, (s * .36, .02, -.12), (.14, .2, .2), .1)
        f.chain(0, [(s * .38, -.16, -.16), (s * .29, -.4, .18), (s * .2, -.55, .56), (s * .1, -.57, .86), (0, -.55, .93)], [.13, .1, .08, .075, .07], .07)
        # Horns like those of a stag
        f.chain(1, [(s * .2, .42, -.24), (s * .32, .78, -.56), (s * .44, .92, -1.0), (s * .4, 1.24, -1.42)], [.1, .085, .062, .012], .03, 5)
        f.chain(1, [(s * .35, .82, -.66), (s * .52, 1.06, -.74), (s * .56, 1.3, -.94)], [.06, .045, .01], .04)
        f.chain(1, [(s * .44, .95, -1.05), (s * .62, 1.0, -1.3)], [.045, .008], .03)
        # Fangs and teeth
        f.cone(1, (s * .15, .0, 1.05), (s * .17, -.3, 1.1), .055, .006, 0); f.cone(1, (s * .12, -.53, .87), (s * .15, -.27, .93), .045, .006, 0)
        for i in range(6):
            z = .9 - i * .125; f.cone(1, (s * (.2 + .018 * i), -.0, z), (s * (.2 + .018 * i), -.13 + .008 * i, z + .02), .036, .005, 0)
            if i < 5: f.cone(1, (s * (.155 + .024 * i), -.52 + .035 * i, z - .07), (s * (.17 + .024 * i), -.38 + .04 * i, z - .05), .03, .005, 0)
        # Ears, cheeks that end in fins, mane and beard
        for y, z, up, l in [(.3, -.22, .5, .7), (.14, -.2, .2, .82), (-.02, -.16, -.05, .74), (-.18, -.12, -.35, .56)]: lock(f, (s * .37, y, z), (s * .75, up, -.75), l, .085, (s * .1, .35, -.35))
        for i in range(8):
            a = -.25 + i * .28; lock(f, (s * .3 * math.sin(a + .5), .1 + .34 * math.cos(a), -.55), (s * math.sin(a) * .62, math.cos(a) * .6, -1.0), .95 - .05 * (i % 3), .095, (s * .2, .5 - .2 * i / 4, .1))
        for i in range(4): lock(f, (s * (.3 - .06 * i), -.42 - .05 * i, .1 + .2 * i), (s * .3, -.9, -.45), .42 - .03 * i, .055, (0, -.1, -.7))
        for i in range(3): lock(f, (s * .22, .5 + .03 * i, .2 - .15 * i), (s * .25, .8, -.5), .3, .05, (0, .2, -.6))
    both(side)
    f.ball(0, (0, -.5, .45), (.19, .075, .5), .06); f.ball(0, (0, -.3, -.1), (.25, .14, .25), .08)
    for i in range(3): lock(f, (0, -.57, .82 - .1 * i), (0, -1, -.1 - .3 * i), .44, .06, (0, -.05, -.5))
    f.ball(4, (0, -.18, .3), (.24, .13, .55), .05); f.chain(4, [(0, -.36, .1), (0, -.38, .55), (0, -.26, .85), (0, -.3, 1.05)], [.1, .1, .07, .03], .04, flat=(.7, 1, 1))
    f.chain(0, [(0, .05, -.5), (0, -.02, -1.0), (0, -.02, -1.45)], [.38, .36, .34], .12)
    for i in range(7): f.cone(1 if i % 2 else 2, (0, .42 - .03 * i, -.35 - .16 * i), (0, .62 - .03 * i, -.5 - .16 * i), .05, .008, .02)
    return f, 15000

def claw():
    """A leg with four talons. Its shoulder is at the origin."""
    f = Field((-.6, -1.45, -.55), (.6, .35, 1.1), 0.0135)
    f.chain(0, [(0, .05, 0), (0, -.3, -.16), (0, -.58, -.02), (0, -.82, .22)], [.24, .2, .12, .1], .08); f.ball(0, (0, -.24, -.14), (.17, .24, .18), .1); f.ball(0, (0, -.9, .32), (.15, .1, .16), .08)
    for i, a in enumerate((-.62, -.2, .22, .64)):
        x, z = math.sin(a), math.cos(a); f.chain(0, [(x * .08, -.9, .34), (x * .26, -.86, .34 + z * .24), (x * .36, -1.02, .34 + z * .4)], [.075, .068, .05], .04)
        f.chain(1, [(x * .34, -.99, .34 + z * .37), (x * .44, -1.05, .34 + z * .5), (x * .46, -1.24, .34 + z * .56)], [.05, .04, .005], 0)
    f.chain(0, [(0, -.9, .25), (0, -.94, .04)], [.07, .055], .04); f.chain(1, [(0, -.93, .06), (0, -1.0, -.06), (0, -1.16, -.07)], [.045, .035, .005], 0)
    for i in range(6): lock(f, (0, -.3 - .07 * i, -.24 + .03 * i), (math.sin(i) * .3, -.2, -1), .4 - .03 * i, .05, (0, .5, -.1))
    return f, 5000

def phoenix():
    """Body, neck and head of the bird. Wings and tail are made of single feathers by the show."""
    f = Field((-.62, -.75, -1.15), (.62, 1.75, 1.35), 0.0145)
    f.ball(2, (0, 0, 0), (.3, .29, .56), .1); f.ball(2, (0, .06, .32), (.27, .3, .32), .14); f.chain(2, [(0, -.0, -.4), (0, .04, -.8), (0, .1, -1.05)], [.2, .11, .03], .1)
    f.chain(2, [(0, .12, .42), (0, .5, .62), (0, .86, .5), (0, 1.14, .52)], [.235, .14, .105, .105], .08, 6); f.ball(0, (0, 1.2, .6), (.115, .12, .16), .05)
    f.chain(1, [(0, 1.2, .7), (0, 1.19, .86), (0, 1.1, .98)], [.065, .04, .006], .02); f.chain(1, [(0, 1.14, .7), (0, 1.11, .82)], [.04, .01], .01)
    def side(s):
        f.ball(3, (s * .1, 1.23, .66), .032, 0); f.chain(0, [(s * .05, 1.29, .72), (s * .11, 1.3, .62), (s * .1, 1.26, .5)], [.015, .022, .01], .01)
        for i in range(5): lock(f, (s * .05, 1.27 - .07 * i, .5 - .01 * i), (s * .3, .8 - .3 * i, -1), .5 - .05 * i, .032, (s * .1, .8, .2), 2, .01)
        for i in range(6):
            for j in range(4):
                a = .35 + j * .5; y = .5 - i * .13; lock(f, (s * math.sin(a) * (.13 + .03 * i), y * .9 + .1, .6 - .06 * i + math.cos(a) * .1), (s * math.sin(a) * .5, -.8, math.cos(a) * .2 - .5), .2, .038, (0, -.2, -.2), 2, .01)
        f.ball(0, (s * .3, .12, .2), (.1, .12, .17), .08)
        f.chain(1, [(s * .13, -.24, -.1), (s * .15, -.48, -.05), (s * .14, -.58, .1)], [.055, .026, .024], .02)
        for a in (-.5, 0, .5): f.chain(1, [(s * .14, -.58, .1), (s * .14 + math.sin(a) * .12, -.56, .1 + math.cos(a) * .12), (s * .14 + math.sin(a) * .16, -.66, .1 + math.cos(a) * .18)], [.024, .022, .004], .01)
    both(side)
    for i in range(3): lock(f, (0, 1.3, .58 - .05 * i), (0, 1, -.35 - .35 * i), .46, .03, (0, .2, -.7), 2, .01)
    return f, 12000

def head_of(f, y, mask=True):
    """A helmet with its neck guard, a gilded crest and a mask."""
    f.ball(5, (0, y + .1, 0), (.25, .24, .28), .02); f.slab(5, (0, y + .04, .25), (.2, .015, .1), .012, .01, (.35, 0, 0))
    for i in range(4): f.chain(5, [(-.27 - .035 * i, y - .06 - .075 * i, .1), (-.24 - .05 * i, y - .07 - .08 * i, -.17 - .03 * i), (0, y - .07 - .085 * i, -.3 - .045 * i), (.24 + .05 * i, y - .07 - .08 * i, -.17 - .03 * i), (.27 + .035 * i, y - .06 - .075 * i, .1)], [.03] * 5, .01, 4, flat=(1, .6, 1))
    f.ball(0, (0, y - .05, .1), (.16, .2, .15), .03)
    def side(s):
        f.chain(1, [(s * .05, y + .2, .27), (s * .3, y + .36, .27), (s * .42, y + .66, .22), (s * .36, y + .92, .17)], [.045, .05, .034, .006], .01, 5, flat=(1, 1, 2))
        f.chain(5, [(s * .24, y + .0, .14), (s * .36, y + .08, .14), (s * .33, y + .2, .1)], [.03, .035, .02], .01)
        if mask:
            f.ball(0, (s * .07, y - .0, .225), (.05, .024, .04), .01, True); f.ball(3, (s * .07, y - .0, .2), (.045, .018, .03), 0)
            f.chain(5, [(s * .03, y + .035, .27), (s * .15, y + .065, .21)], [.02, .015], .01); f.chain(2, [(s * .03, y - .11, .26), (s * .12, y - .14, .22), (s * .17, y - .24, .2)], [.02, .022, .004], .01); f.cone(1, (s * .04, y - .15, .25), (s * .045, y - .09, .27), .012, .003, 0)
    both(side)
    if mask: f.cone(0, (0, y + .02, .25), (0, y - .07, .285), .025, .035, .02); f.ball(0, (0, y - .145, .25), (.07, .025, .05), .01, True)
    f.ball(1, (0, y + .22, .25), (.06, .06, .03), .01)

def warrior():
    """An armoured man without his right arm, which the show moves."""
    f = Field((-1.15, -1.55, -.75), (1.15, 1.85, .75), 0.0155)
    head_of(f, .95); f.cone(0, (0, .6, 0), (0, .85, .03), .12, .12, .04)
    f.ball(5, (0, .25, .02), (.38, .46, .27), .05); f.cone(5, (0, .2, .02), (0, -.25, .02), .3, .28, .06, flat=(1, 1, 1.2))
    for i in range(5): f.chain(5, [(-.37, .42 - .14 * i, .0), (-.24, .42 - .14 * i, .25), (0, .42 - .14 * i, .31), (.24, .42 - .14 * i, .25), (.37, .42 - .14 * i, .0)], [.03] * 5, .008, 4)
    def side(s):
        for i in range(5): f.slab(5, (s * (.5 + .03 * i), .56 - .13 * i, .0), (.07, .08, .26), .025, .008, (0, 0, s * (.5 - .09 * i)))
        f.ball(5, (s * .4, .55, 0), (.16, .13, .18), .03)
        for i, a in enumerate((-.9, -.3, .3, .9)):
            for j in range(4): f.slab(5, (s * .0 + math.sin(a) * (.33 + .05 * j), -.34 - .13 * j, math.cos(a) * (.26 + .045 * j)), (.13, .075, .022), .015, .006, (0, a, 0))
            for j in range(4): f.slab(5, (math.sin(a) * (.31 + .05 * j), -.34 - .13 * j, -math.cos(a) * (.24 + .045 * j)), (.13, .075, .022), .015, .006, (0, -a, 0))
        f.chain(6, [(s * .2, -.5, 0), (s * .3, -.9, .05), (s * .3, -1.28, -.02), (s * .32, -1.55, .0)], [.22, .25, .19, .12], .05); f.cone(5, (s * .32, -1.2, .07), (s * .33, -1.5, .06), .12, .09, .02)
    both(side)
    f.chain(6, [(-.46, .42, 0), (-.66, .1, .08), (-.52, -.14, .34)], [.15, .14, .1], .04); f.cone(5, (-.66, .08, .09), (-.54, -.1, .32), .12, .085, .01); f.ball(0, (-.48, -.17, .4), .085, .02)
    # The sheath at the left hip
    f.chain(1, [(-.36, -.2, .44), (-.52, -.34, -.1), (-.66, -.4, -.72)], [.035, .035, .03], .0, 4, flat=(1, .8, 1)); f.ball(5, (-.36, -.2, .44), .05, 0)
    f.chain(6, [(-.28, -.25, .2), (0, -.27, .3), (.28, -.25, .2)], [.06, .07, .06], .02)
    for i in range(5): lock(f, (-.2 + .1 * i, .58, -.24), (-.2 + .1 * i, -1, -.5), 1.1 - .06 * abs(i - 2), .07, (-.35, .2, -.5), 6, .03)
    return f, 12000

def sword_arm():
    """The right arm from its shoulder at the origin, straight along x, with the blade in its hand."""
    f = Field((-.2, -.32, -.32), (2.45, .42, .32), 0.0115)
    f.chain(6, [(0, 0, 0), (.3, 0, 0), (.56, 0, 0)], [.15, .14, .1], .04)
    for i in range(3): f.slab(5, (.06 + .13 * i, .1, 0), (.08, .03, .2 - .02 * i), .02, .004, (0, 0, -.25))
    f.cone(5, (.36, 0, 0), (.6, 0, 0), .115, .08, .01); f.ball(0, (.68, 0, 0), (.1, .085, .085), .02)
    f.chain(6, [(.52, .0, 0), (.9, .0, 0)], [.03, .028], 0, 1); f.slab(5, (.92, 0, 0), (.014, .075, .06), .01)
    f.chain(1, [(.92, 0, 0), (1.35, .012, 0), (1.85, .06, 0), (2.28, .14, 0), (2.4, .19, 0)], [.045, .043, .04, .034, .004], 0, 5, flat=(1, 1, 3.6))
    return f, 3400

def tiger():
    """Head, chest and forepaws of a leaping tiger."""
    f = Field((-.95, -1.25, -1.75), (.95, .95, 1.1), 0.016)
    f.ball(0, (0, .25, .35), (.4, .36, .36)); f.ball(0, (0, .1, .68), (.23, .19, .2), .1); f.ball(0, (0, .22, .84), (.1, .06, .06), .03)
    def side(s):
        f.ball(0, (s * .13, .06, .82), (.14, .1, .12), .05); f.ball(0, (s * .3, .1, .45), (.16, .2, .2), .08)
        f.ball(0, (s * .17, .36, .67), .07, .03, True); f.ball(3, (s * .165, .345, .635), .065, 0); f.chain(0, [(s * .06, .4, .73), (s * .19, .46, .65), (s * .3, .42, .52)], [.03, .045, .03], .03)
        f.ball(0, (s * .29, .58, .2), (.13, .14, .07), .03); f.ball(4, (s * .29, .59, .25), (.08, .09, .04), 0)
        f.cone(1, (s * .09, .0, .85), (s * .1, -.2, .88), .035, .005, 0); f.cone(1, (s * .08, -.28, .74), (s * .085, -.13, .79), .03, .005, 0)
        for i in range(5): lock(f, (s * .36, .22 - .09 * i, .3), (s * .8, -.25 * i + .1, -.35), .36, .05, (0, -.3, -.5))
        f.chain(0, [(s * .3, -.18, -.3), (s * .4, -.5, .1), (s * .38, -.62 + .2 * (s > 0), .55), (s * .36, -.72 + .34 * (s > 0), .82)], [.28, .2, .14, .15], .08)
        for i in range(4):
            x = s * .36 - .12 + .08 * i; y = -.74 + .34 * (s > 0); f.ball(0, (x, y - .02, .94), (.055, .06, .08), .03); f.chain(1, [(x, y - .02, .99), (x, y - .06, 1.06), (x, y - .15, 1.07)], [.022, .018, .003], 0)
    both(side)
    f.chain(0, [(-.15, -.2, .55), (0, -.25, .68), (.15, -.2, .55)], [.08, .08, .08], .05); f.ball(4, (0, -.1, .66), (.13, .11, .14), .02)
    f.chain(0, [(0, .15, .1), (0, .0, -.35), (0, .05, -.9), (0, .0, -1.4)], [.38, .44, .42, .34], .15); f.ball(0, (0, -.28, -.05), (.3, .3, .3), .12)
    return f, 12000

def tortoise():
    """The dark warrior of the north: a tortoise, and the snake that winds round it."""
    f = Field((-1.25, -.8, -1.35), (1.25, 1.35, 1.7), 0.018)
    f.ball(5, (0, .05, -.1), (.92, .58, 1.05), .04); f.slab(5, (0, -.52, -.1), (1.3, .36, 1.4), .05, .0, cut=True)
    for i in range(13):
        a = i / 13 * 2 * math.pi; f.ball(5, (math.sin(a) * .9, -.13, -.1 + math.cos(a) * 1.02), (.15, .07, .16), .03)
    for (x, z) in [(0, .45), (0, -.1), (0, -.65), (-.42, .2), (.42, .2), (-.42, -.4), (.42, -.4), (-.7, -.1), (.7, -.1)]: f.ball(5, (x, .05 + .56 * math.sqrt(max(.05, 1 - (x / .92) ** 2 - ((z + .1) / 1.05) ** 2)), z), (.17, .1, .19), .05)
    f.ball(0, (0, -.15, -.1), (.8, .18, .95), .04); f.chain(0, [(0, -.1, .8), (0, .1, 1.1), (0, .3, 1.3)], [.22, .17, .17], .06); f.ball(0, (0, .33, 1.42), (.18, .15, .2), .05); f.ball(4, (0, .24, 1.56), (.12, .02, .1), 0, True)
    def side(s):
        f.ball(3, (s * .14, .4, 1.5), .035, 0); f.chain(0, [(s * .06, .46, 1.55), (s * .16, .46, 1.46)], [.02, .03], .02)
        for z in (.55, -.75): f.chain(0, [(s * .6, -.2, z), (s * .9, -.35, z + .08), (s * .95, -.64, z + .12)], [.19, .16, .17], .06); [f.cone(1, (s * (.88 + .07 * i), -.7, z + .24), (s * (.89 + .08 * i), -.74, z + .36), .03, .004, 0) for i in range(3)]
    both(side)
    f.chain(2, [(.7, -.5, -1.1), (1.05, -.1, -.5), (.7, .62, .15), (-.1, .84, .0), (-.85, .4, -.3), (-.98, .1, .35), (-.55, .55, .8), (-.25, 1.0, .75), (-.1, 1.16, 1.0)], [.03, .1, .12, .125, .125, .12, .11, .1, .1], .02, 7); f.ball(2, (-.08, 1.16, 1.1), (.13, .085, .17), .04)
    both(lambda s: f.ball(3, (-.08 + s * .09, 1.2, 1.16), .024, 0))
    return f, 12000

def wind_god():
    """Half a giant who comes out of the clouds with the sack of the winds over his shoulders."""
    f = Field((-1.95, -1.25, -.95), (1.95, 2.25, 1.0), 0.0205)
    f.ball(0, (0, .1, 0), (.62, .55, .36), .1); f.ball(0, (0, -.42, .04), (.46, .5, .33), .14); f.chain(0, [(0, .5, .05), (0, .78, .14)], [.24, .2], .08)
    both(lambda s: f.ball(0, (s * .25, .2, .27), (.27, .2, .14), .05))
    for i in range(3): both(lambda s: f.ball(0, (s * .13, -.14 - .17 * i, .33), (.125, .085, .07), .03))
    f.ball(0, (0, 1.02, .2), (.28, .32, .29)); f.ball(0, (0, .9, .42), (.13, .09, .09), .05); f.ball(4, (0, .82, .44), (.12, .07, .1), .02, True)
    def side(s):
        f.ball(0, (s * .12, 1.06, .46), .055, .02, True); f.ball(3, (s * .115, 1.06, .42), .055, 0); f.chain(0, [(s * .04, 1.1, .5), (s * .14, 1.18, .46), (s * .25, 1.2, .34)], [.04, .05, .02], .03)
        f.chain(1, [(s * .13, 1.28, .26), (s * .22, 1.5, .24), (s * .2, 1.72, .18)], [.075, .05, .008], .02); f.cone(1, (s * .07, .84, .48), (s * .08, .96, .5), .025, .004, 0); f.chain(0, [(s * .28, 1.05, .16), (s * .4, 1.2, .06)], [.06, .01], .03)
        for i in range(8): a = i * .36; lock(f, (s * .2 * math.sin(a + .3), 1.12 + .2 * math.cos(a), .02), (s * math.sin(a), math.cos(a) + .25, -.5), .62, .085, (s * .5, .4, -.1))
        f.ball(0, (s * .62, .42, 0), (.27, .26, .26), .08); f.chain(0, [(s * .66, .42, 0), (s * 1.08, .3, .14), (s * 1.22, .34, .2)], [.2, .19, .15], .05); f.chain(0, [(s * 1.2, .32, .2), (s * 1.34, .7, .3), (s * 1.3, 1.02, .28)], [.15, .15, .1], .06); f.ball(0, (s * 1.29, 1.13, .28), .13, .04)
        for i in range(4): f.cone(0, (s * 1.29 - .1 + .065 * i, 1.16, .37), (s * 1.29 - .1 + .065 * i, 1.07, .4), .04, .035, .01)
        f.chain(5, [(s * 1.2, .9, .2), (s * 1.3, .87, .4), (s * 1.42, .92, .26), (s * 1.3, .9, .15), (s * 1.2, .9, .2)], [.035] * 5, 0, 3)
        for i in range(3): lock(f, (s * .5, -.5 - .1 * i, -.1), (s * .7, -.5, -.2), .7, .1, (s * .4, .3, 0), 6, .03)
    both(side)
    P = [(math.cos(a) * 1.32, 1.06 + math.sin(a) * .78 - .1, -.25 + .5 * abs(math.cos(a)) ** 2) for a in np.linspace(0, math.pi, 9)]
    f.chain(6, P, [.09, .2, .27, .3, .31, .3, .27, .2, .09], .05, 5)
    f.chain(6, [(-.45, -.62, .3), (0, -.72, .38), (.45, -.62, .3)], [.13, .15, .13], .04)
    return f, 13000

MODELS = dict(dragon=dragon, claw=claw, phoenix=phoenix, warrior=warrior, sword=sword_arm, tiger=tiger, tortoise=tortoise, windgod=wind_god)

def bake(name, folder):
    f, most = MODELS[name]()
    kinds = sorted(f.layers); stack = np.stack([f.layers[k] for k in kinds]); whole = stack.min(axis=0)
    g = vdb.FloatGrid(1.0); g.copyFromArray(np.clip(whole, -.12, .12).astype(np.float32)); g.transform = vdb.createLinearTransform(f.step)
    points, tris, quads = g.convertToPolygons(0.0, 0.0)
    mesh = bpy.data.meshes.new(name); mesh.from_pydata((points + f.low).tolist(), [], [t[::-1].tolist() for t in tris] + [q[::-1].tolist() for q in quads]); mesh.update()
    ob = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    sm = ob.modifiers.new("s", "SMOOTH"); sm.factor = .5; sm.iterations = 2
    faces = len(mesh.polygons) * 2; de = ob.modifiers.new("d", "DECIMATE"); de.ratio = min(1, most / faces)
    for m in ("s", "d"): bpy.ops.object.modifier_apply(modifier=m)
    bm = bmesh.new(); bm.from_mesh(mesh); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Loose crumbs are left away
    seen, drop = set(), []
    for v in bm.verts:
        if v in seen: continue
        heap, island = [v], []
        seen.add(v)
        while heap:
            one = heap.pop(); island.append(one)
            for e in one.link_edges:
                o = e.other_vert(one)
                if o not in seen: seen.add(o); heap.append(o)
        if len(island) < 12: drop += island
    bmesh.ops.delete(bm, geom=drop, context="VERTS"); bm.verts.ensure_lookup_table(); bm.normal_update()
    P = np.array([v.co for v in bm.verts], F); N = np.array([v.normal for v in bm.verts], F); I = np.array([[v.index for v in face.verts] for face in bm.faces]); bm.verts.index_update(); I = np.array([[v.index for v in face.verts] for face in bm.faces], np.uint16)
    tree = BVHTree.FromBMesh(bm); dirs = rng.normal(size=(48, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; ao = np.zeros(len(P))
    for i in range(len(P)):
        at, n = Vector(P[i]) + Vector(N[i]) * .012, N[i]; hit = all_ = 0.0
        for d in dirs:
            c = float(d @ n)
            if c < 0: d, c = -d, -c
            all_ += c; h = tree.ray_cast(at, Vector(d), 1.1)
            if h[0] is not None: hit += c * (1 - h[3] / 1.1)
        ao[i] = 1 - hit / all_
    at = np.clip(((P - f.low) / f.step).round().astype(int), 0, np.array(f.n) - 1); stuff = np.array(kinds)[np.argmin(stack[:, at[:, 0], at[:, 1], at[:, 2]], axis=0)]
    size = float(np.abs(P).max())
    place = np.zeros((len(P), 4), "<i2"); place[:, :3] = np.round(P / size * 32767); place[:, 3] = stuff
    way = np.zeros((len(P), 4), np.uint8); way[:, :3] = np.round(N * 127).astype(np.int8).view(np.uint8); way[:, 3] = np.round(np.clip(ao, 0, 1) * 255)
    with open(f"{folder}/{name}.bin", "wb") as out: out.write(struct.pack("<IIf", len(P), I.size, size)); out.write(place.tobytes()); out.write(way.tobytes()); out.write(I.astype("<u2").tobytes())
    print("MADE", name, len(P), len(I), round((12 + len(P) * 12 + I.size * 2) / 1024), "KB", flush=True)

args = sys.argv[sys.argv.index("--") + 1:]
for name in args[1:] or MODELS: bake(name, args[0])
