"""The body of the phoenix: a long neck, a small proud head with a comb, a breast covered with little feathers, and legs. The page puts the large feathers on.

blender --background --factory-startup --python phoenix.py -- <folder> [look] [fast]
"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sculpt import *
folder, shows, fast = sys.argv[sys.argv.index("--") + 1], "look" in sys.argv, "fast" in sys.argv; PLUME, BEAK, EYE, LEG, COMB = range(5); rng = np.random.default_rng(5)
def bird():
    f = Field((-.5, -1.05, -1.1), (.5, 1.5, 1.35), .0115 if fast else .0064)
    f.ball(PLUME, (0, 0, 0), (.27, .26, .55), .08); f.chain(PLUME, [(0, .02, -.3), (0, .08, -.65), (0, .12, -.95)], [.25, .15, .04], .08, 5); f.ball(PLUME, (0, .02, .26), (.22, .25, .28), .08)
    f.chain(PLUME, [(0, .12, .38), (0, .36, .64), (0, .64, .62), (0, .92, .58), (0, 1.1, .72)], [.17, .088, .054, .045, .054], .05, 6); f.ball(PLUME, (0, 1.14, .81), (.085, .082, .12), .03)
    f.chain(BEAK, [(0, 1.15, .9), (0, 1.148, 1.0), (0, 1.125, 1.085), (0, 1.085, 1.115)], [.038, .027, .014, .002], .015, 5, flat=(1.25, 1, 1)); f.chain(BEAK, [(0, 1.09, .9), (0, 1.075, 1.0), (0, 1.05, 1.06)], [.03, .02, .004], .01, 4, flat=(1.25, 1, 1))
    def side(s):
        f.ball(EYE, (s * .066, 1.16, .865), .022, 0); f.chain(COMB, [(s * .03, 1.2, .93), (s * .09, 1.205, .87), (s * .1, 1.18, .74), (s * .07, 1.2, .6)], [.014, .018, .014, .002], .006, 5)
        f.ball(PLUME, (s * .27, .1, .12), (.12, .18, .26), .08)
        f.chain(PLUME, [(s * .15, -.18, -.1), (s * .16, -.38, -.04)], [.15, .07], .07, 4); f.chain(LEG, [(s * .16, -.38, -.04), (s * .16, -.58, -.12), (s * .16, -.82, -.04)], [.045, .03, .032], .02, 4)
        for a in (-.45, 0, .45): f.chain(LEG, [(s * .16, -.83, -.03), (s * .16 + math.sin(a) * .12, -.83, .07 + .03 * math.cos(a)), (s * .16 + math.sin(a) * .2, -.87, .15)], [.03, .024, .018], .012, 3); f.chain(BEAK, [(s * .16 + math.sin(a) * .2, -.865, .15), (s * .16 + math.sin(a) * .24, -.88, .2), (s * .16 + math.sin(a) * .25, -.94, .215)], [.016, .012, .001], 0, 3)
        f.chain(LEG, [(s * .16, -.83, -.05), (s * .16, -.85, -.14)], [.026, .018], .01); f.chain(BEAK, [(s * .16, -.85, -.14), (s * .16, -.92, -.18)], [.014, .001], 0)
    both(side); return f
def paint(P, N, kind):
    n = len(P); out = np.zeros(n, F); color = np.ones((n, 3), F); rough = np.full(n, .5, F); metal = np.zeros(n, F); k = kind == PLUME; Q = P[k]
    # Little feathers that lie over each other from the head to the tail
    small = .034 + .034 * step(.75 - Q[:, 1], 0, .8); way = np.where(Q[:, 1] > .35, -Q[:, 1] * 1.0 + .9, -Q[:, 2] + .6 - .3 * Q[:, 1]); ang = np.where(Q[:, 1] > .35, np.arctan2(Q[:, 0], Q[:, 2] - .6) * .1, np.arctan2(Q[:, 0], Q[:, 1] + .02) * .3)
    size = .052; v = way / size; row = np.floor(v); u = ang / (size * .8) + .5 * (row % 2); x = (u - np.floor(u) - .5) * 2; y = v - row; d = np.hypot(x * .8, y * .95); tip = step(d, .7, .98); barbs = np.sin((np.abs(x) * 9 - y * 7) * 3.0)
    out[k] = (1 - d * .6) * .011 - step(d, .95, 1.05) * .006 + barbs * .0011; own = _hash(np.stack([np.floor(u), row, row * 0], 1))[:, 0]; color[k] = ((.5 + .5 * (1 - tip)) * (.75 + .4 * own) * (.9 + .1 * barbs))[:, None]; metal[k] = tip * .5 + .5
    k = kind == BEAK; color[k] = mix(rgb("#7a4a12"), rgb("#f2c869"), step(fbm(P[k], .06, 2), .3, .7)); rough[k] = .25; k = kind == LEG; d, h = cells(P[k], .03); out[k] = (step(d, .02, .2) - .5) * .004; color[k] = mix(rgb("#5a3510"), rgb("#d9a848"), step(d, .02, .2)); rough[k] = .4
    k = kind == COMB; color[k] = mix(rgb("#7a0f0a"), rgb("#e0321c"), fbm(P[k], .05, 2)); rough[k] = .35; k = kind == EYE; color[k] = rgb("#120604"); rough[k] = .05; return out, color, rough, metal
from sculpt import _hash
h, _ = high("phoenix", bird(), paint); l = low(h, 5000 if fast else 14000, "phoenix"); pics = bake(h, l, 1024 if fast else 2048, "phoenix", .02); material(l, pics, "phoenix"); locks = []
for i in range(9): u = i / 8 * 2 - 1; locks.append(((u * .03, 1.235, .74), (u * .35, .8 - .15 * abs(u), -.75), .42 + .2 * (1 - abs(u)), .012, (0, -.35, -.5), (0, .1, 0)))
m = strands("crest", locks, 5, 10)
def part(P):
    a, b, c = step(P[:, 1] + P[:, 2] * .2, .36, .56), step(P[:, 1], .68, .86), step(P[:, 1], .98, 1.08); leg = step(-P[:, 1], .26, .42); return {"neck": a * (1 - b), "throat": b * (1 - c), "head": c, "legs": leg * (1 - a), "body": np.clip(1 - a - leg, 0, 1)}
arm = rig("phoenix", [("body", (0, 0, -.3), (0, 0, .3), None), ("neck", (0, .2, .45), (0, .7, .6), "body"), ("throat", (0, .7, .6), (0, 1.02, .66), "neck"), ("head", (0, 1.02, .66), (0, 1.14, 1.0), "throat"), ("legs", (0, -.3, -.06), (0, -.8, -.05), "body")], [(l, part), (m, lambda P: {"head": 1})])
if shows: look(folder + "/look-phoenix.jpg", [l, m], (0, .2, .1), (2.6, .6, 3.4), 36)
if not fast: write(folder + "/phoenix.glb", [arm, l, m])
