"""The beasts that stand still: four guardian lions of stone, the white tiger, the black tortoise, and the seal of jade.

blender --background --factory-startup --python beasts.py -- <folder> <lion0..lion3 | tiger | turtle | seal> [look] [fast]
"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sculpt import *
folder, which = sys.argv[sys.argv.index("--") + 1:][:2]; shows, fast = "look" in sys.argv, "fast" in sys.argv
SKIN, HORN, EYE, MOUTH, CURL, SHELL, GOLD = range(7); rng = np.random.default_rng(3)

def spiral(f, kind, c, r, way, fat, k=.02, turns=1.6):
    """A lock that is rolled up, as masons cut the mane of a lion. `way` is the axis it is rolled around."""
    w = np.array(way, float); w /= np.linalg.norm(w); a = np.cross(w, (0, 1, .1)); a /= np.linalg.norm(a); b = np.cross(w, a); c = np.array(c, float); n = 9
    f.chain(kind, [tuple(c + (a * math.cos(t * turns * math.tau) + b * math.sin(t * turns * math.tau)) * r * (1 - .82 * t) + w * r * .55 * t) for t in np.linspace(0, 1, n)], [fat * (.6 + .5 * math.sin(math.pi * min(1, t + .25))) for t in np.linspace(0, 1, n)], k, 3)

def lion(v):
    """A guardian that sits. Each of the four has its own horns, mane and look."""
    f = Field((-.95, -1.2, -1.25), (.95, 1.5, 1.05), .0165 if fast else .0092)
    f.ball(SKIN, (0, -.42, -.42), (.5, .52, .52), .1); f.chain(SKIN, [(0, -.5, -.45), (0, -.05, -.12), (0, .32, .1)], [.44, .42, .34], .1, 5); f.ball(SKIN, (0, .02, .2), (.36, .4, .24), .12)
    f.ball(SKIN, (0, .66, .2), (.37, .35, .36), .08); f.chain(SKIN, [(0, .6, .42), (0, .565, .585)], [.26, .215], .06); f.ball(SKIN, (0, .565, .62), (.25, .1, .17), .06); f.ball(SKIN, (0, .685, .735), (.15, .07, .085), .035); f.ball(MOUTH, (0, .43, .62), (.19, .085, .24), .0); f.chain(SKIN, [(0, .3, .32), (0, .29, .6)], [.16, .13], .05)
    f.slab(HORN, (0, -1.08, -.1), (.78, .085, .95), .03); f.slab(HORN, (0, -.98, -.1), (.7, .05, .87), .02)
    def side(s):
        # Front legs like columns, paws with four toes, folded hind legs
        f.chain(SKIN, [(s * .3, .1, .22), (s * .335, -.35, .38), (s * .33, -.8, .44)], [.17, .145, .125], .08, 5); f.ball(SKIN, (s * .33, -.85, .52), (.165, .105, .2), .05); f.chain(SKIN, [(s * .36, -.45, -.5), (s * .55, -.5, -.18), (s * .5, -.72, -.02)], [.34, .27, .17], .09, 5); f.ball(SKIN, (s * .5, -.86, .16), (.15, .095, .24), .05)
        for i in range(4): x = -.1 + .067 * i; f.ball(SKIN, (s * .33 + x, -.87, .68), (.042, .06, .075), .012); f.cone(HORN, (s * .33 + x, -.885, .74), (s * .33 + x, -.925, .79), .02, .004, 0); f.ball(SKIN, (s * .5 + x * .9, -.87, .38), (.038, .055, .07), .012)
        # Face: brows that burn like flames, round eyes, cheeks, lips and teeth
        f.ball(EYE, (s * .165, .735, .5), .082, 0); f.chain(SKIN, [(s * .045, .77, .64), (s * .16, .865, .6), (s * .31, .87, .46), (s * .44, 1.0 + .03 * v, .34)], [.05, .078, .066, .008], .025, 5); f.chain(SKIN, [(s * .25, .62, .5), (s * .4, .56, .4), (s * .47, .7, .3)], [.06, .06, .006], .03, 5); f.chain(SKIN, [(s * .07, .67, .6), (s * .17, .645, .57), (s * .27, .69, .45)], [.025, .03, .02], .015, 4); f.ball(MOUTH, (s * .065, .68, .815), (.032, .026, .03), 0)
        f.chain(SKIN, [(0, .56, .83), (s * .12, .53, .78), (s * .22, .46, .6), (s * .24, .36, .42)], [.045, .055, .05, .04], .02, 4); f.chain(SKIN, [(0, .345, .74), (s * .12, .35, .7), (s * .2, .38, .54)], [.035, .038, .035], .02, 4)
        for i in range(4): f.cone(HORN, (s * (.045 + .052 * i), .5, .785 - .05 * i), (s * (.045 + .052 * i), .43 - (.07 if i == 2 else 0), .79 - .05 * i), .022, .007, 0)
        f.cone(HORN, (s * .13, .38, .7), (s * .135, .48, .71), .024, .005, 0); f.chain(SKIN, [(s * .34, .72, .2), (s * .47, .76, .18), (s * .52, .66, .12)], [.09, .075, .01], .03, 4, flat=(1, 1, 1.6))
        # Flames at the shoulders and hips
        for i in range(4): a = .4 + .5 * i; f.chain(CURL, [(s * (.44 + .0 * i), .0 - .1 * i, .05 - .1 * i), (s * .52, .1 - .09 * i, -.07 - .13 * i), (s * .5, .24 - .08 * i, -.13 - .17 * i)], [.04, .045, .004], .01, 4)
        for i in range(3): spiral(f, CURL, (s * .6, -.42 - .15 * i, -.45 + .13 * i), .095, (s, .1, .1), .032)
        if v == 1: f.chain(HORN, [(s * .14, .95, .28), (s * .2, 1.15, .15), (s * .18, 1.34, -.06), (s * .28, 1.46, -.2)], [.065, .055, .042, .004], .03, 6); f.chain(HORN, [(s * .2, 1.13, .16), (s * .34, 1.24, .12), (s * .37, 1.36, .05)], [.04, .03, .004], .02, 4)
        if v == 2: f.chain(HORN, [(s * .22, .92, .2), (s * .46, 1.06, .1), (s * .62, .94, .12), (s * .58, .74, .28), (s * .5, .72, .36)], [.09, .085, .065, .04, .005], .03, 6)
        if v == 3: 
            for i in range(3): f.chain(CURL, [(s * (.1 + .1 * i), .96 - .03 * i, .2), (s * (.15 + .16 * i), 1.18 - .05 * i, .05), (s * (.12 + .22 * i), 1.4 - .1 * i, -.05)], [.055, .06, .004], .02, 5)
    both(side)
    if v == 0: f.chain(HORN, [(0, .96, .4), (0, 1.14, .42), (0, 1.38, .28)], [.08, .06, .005], .03, 6)
    # The mane: rolled locks in rows, smaller above
    rows = [(.36, .9, 7, .105), (.16, 1.0, 9, .12), (-.06, .98, 9, .125), (-.28, .8, 7, .12)] if v != 3 else [(.3, .9, 6, .1), (.05, 1.0, 8, .12)]
    for n, (z, w, count, r) in enumerate(rows):
        for i in range(count):
            a = (i / (count - 1) * 2 - 1) * 2.05; x, y = math.sin(a) * .4 * w, .58 + math.cos(a) * .4 * w - .03 * n
            if z > .25 and abs(a) < .75: continue
            spiral(f, CURL, (x, y, z - .07), r, (math.sin(a), math.cos(a), -.15), r * .33)
    if v == 3: f.chain(CURL, [(0, .26, .62), (0, .08, .66), (0, -.16, .55), (.02, -.34, .62)], [.09, .1, .07, .005], .03, 6, flat=(.8, 1, 1.2))
    f.chain(CURL, [(0, -.72, -.95), (0, -.35, -1.08), (0, .05, -.95), (0, .3, -1.02)], [.1, .13, .15, .01], .03, 6); both(lambda s: spiral(f, CURL, (s * .15, -.2, -1.0), .12, (s, 0, -.5), .045))
    # A cord with a bell
    f.chain(GOLD, [(-.34, .24, .12), (-.25, .1, .38), (0, .03, .47), (.25, .1, .38), (.34, .24, .12)], [.03] * 5, .005, 5); f.ball(GOLD, (0, -.05, .5), .085, .01); f.slab(MOUTH, (0, -.09, .58), (.012, .05, .03), .005)
    return f

def tiger():
    """A white tiger, its head low and its mouth open. Its legs have joints, so that the page can let it run."""
    f = Field((-.7, -1.15, -1.75), (.7, .95, 1.75), .0165 if fast else .009)
    f.chain(SKIN, [(0, .1, -.85), (0, .2, -.45), (0, .17, .05), (0, .24, .45)], [.3, .3, .34, .33], .1, 5); f.ball(SKIN, (0, .02, .42), (.3, .36, .3), .1); f.chain(SKIN, [(0, .34, .6), (0, .42, .88)], [.27, .25], .08)
    f.ball(SKIN, (0, .5, 1.05), (.29, .25, .27), .06); f.chain(SKIN, [(0, .53, 1.2), (0, .485, 1.42)], [.13, .085], .05); f.chain(SKIN, [(0, .45, 1.2), (0, .42, 1.34)], [.17, .125], .05); f.ball(MOUTH, (0, .505, 1.5), (.042, .026, .03), .005); f.ball(MOUTH, (0, .29, 1.34), (.125, .09, .18), 0); f.chain(SKIN, [(0, .22, 1.12), (0, .145, 1.34)], [.125, .09], .05); f.ball(MOUTH, (0, .2, 1.36), (.06, .03, .11), .0)
    f.chain(SKIN, [(0, .12, -1.0), (0, .06, -1.25), (.05, .18, -1.5), (.14, .48, -1.62), (.2, .74, -1.5)], [.085, .06, .055, .052, .045], .05, 6)
    def side(s):
        # Shoulder, elbow and paw; thigh, knee and heel
        front = .06; back = -.06
        f.chain(SKIN, [(s * .24, .1, .45), (s * .29, -.3, .5 + front * .3), (s * .27, -.62, .58 + front), (s * .27, -.86, .6 + front * 1.2)], [.2, .14, .1, .085], .08, 5); f.ball(SKIN, (s * .27, -.93, .68 + front * 1.2), (.125, .08, .16), .04)
        f.chain(SKIN, [(s * .2, .08, -.82), (s * .3, -.28, -.68 + back * .2), (s * .26, -.55, -1.0 + back * .6), (s * .26, -.88, -.9 + back * .9)], [.27, .2, .1, .075], .08, 5); f.ball(SKIN, (s * .26, -.95, -.8 + back * .9), (.11, .075, .16), .04)
        for z in (.8 + front * 1.2, -.68 + back * .9):
            for i in range(4): x = s * .265 - .083 + .055 * i; f.ball(SKIN, (x, -.95, z), (.036, .05, .06), .01); f.chain(HORN, [(x, -.945, z + .04), (x, -.96, z + .095), (x, -1.01, z + .11)], [.015, .012, .002], 0, 3)
        f.ball(EYE, (s * .125, .58, 1.29), .05, 0); f.chain(SKIN, [(s * .05, .6, 1.36), (s * .12, .64, 1.335), (s * .2, .635, 1.24), (s * .25, .6, 1.14)], [.026, .03, .026, .015], .02, 5); f.chain(SKIN, [(s * .07, .54, 1.35), (s * .15, .535, 1.32), (s * .21, .56, 1.23)], [.018, .018, .012], .012, 4); f.ball(SKIN, (s * .08, .415, 1.425), (.085, .07, .095), .03); f.ball(SKIN, (s * .205, .725, .98), (.08, .085, .045), .03); f.ball(SKIN, (s * .21, .735, 1.03), (.046, .05, .03), .01, cut=True)
        f.cone(HORN, (s * .075, .4, 1.47), (s * .075, .25, 1.485), .024, .004, 0); f.cone(HORN, (s * .065, .185, 1.42), (s * .065, .3, 1.435), .02, .004, 0)
        for i in range(3): f.cone(HORN, (s * .02 + s * .018 * i, .375, 1.495), (s * .02 + s * .018 * i, .335, 1.495), .009, .004, 0)
        f.chain(SKIN, [(s * .2, .5, 1.12), (s * .28, .36, 1.05), (s * .23, .2, 1.02)], [.1, .1, .02], .05, 4)
    both(side); return f

def turtle():
    """The black tortoise: a domed shell with a ridge, and a head like that of a dragon."""
    f = Field((-1.25, -.95, -1.5), (1.25, .85, 1.95), .019 if fast else .0105)
    f.ball(SHELL, (0, -.12, 0), (.98, .74, 1.16), .03); f.slab(SHELL, (0, -1.0, 0), (2, .62, 2), .0, .06, cut=True); f.ball(SKIN, (0, -.28, 0), (.9, .26, 1.05), .05)
    ring = [(math.sin(a) * 1.02, -.24 - .03 * math.cos(a * 2), math.cos(a) * 1.2) for a in np.linspace(0, math.tau, 25)]; f.chain(SHELL, ring, [.085] * 25, .04, 2)
    for i in range(7): z = -.9 + .3 * i; f.chain(SHELL, [(0, .6 - .42 * (z / 1.1) ** 2 - .05, z + .1), (0, .7 - .42 * (z / 1.1) ** 2, z), (0, .72 - .42 * (z / 1.1) ** 2, z - .1)], [.07, .05, .004], .05, 4)
    f.chain(SKIN, [(0, -.25, .95), (0, -.12, 1.25), (0, .12, 1.42), (0, .26, 1.55)], [.2, .17, .15, .16], .06, 5); f.ball(SKIN, (0, .3, 1.58), (.17, .15, .2), .05); f.chain(SKIN, [(0, .27, 1.7), (0, .24, 1.84)], [.115, .09], .04); f.ball(MOUTH, (0, .18, 1.76), (.1, .03, .13), 0); f.chain(SKIN, [(0, .14, 1.6), (0, .12, 1.8)], [.085, .06], .03)
    f.chain(SKIN, [(0, -.35, -1.1), (0, -.4, -1.35), (.06, -.36, -1.48)], [.1, .06, .005], .04, 4)
    def side(s):
        for z, a in ((.72, .5), (-.72, -.4)):
            f.chain(SKIN, [(s * .72, -.34, z), (s * 1.0, -.48, z + a * .2), (s * 1.02, -.76, z + a * .3)], [.2, .17, .15], .06, 4); f.ball(SKIN, (s * 1.04, -.84, z + a * .3 + .06), (.17, .085, .2), .04)
            for i in range(4): x = s * 1.04 - .11 + .073 * i; f.cone(HORN, (x, -.86, z + a * .3 + .2), (x, -.9, z + a * .3 + .34), .03, .005, .01)
        f.ball(EYE, (s * .115, .335, 1.69), .036, 0); f.chain(SKIN, [(s * .05, .36, 1.74), (s * .12, .39, 1.69), (s * .17, .38, 1.55)], [.025, .03, .01], .015, 4); f.chain(HORN, [(s * .08, .42, 1.55), (s * .13, .55, 1.44), (s * .12, .66, 1.28)], [.035, .028, .003], .015, 5)
        f.cone(HORN, (s * .06, .2, 1.84), (s * .06, .1, 1.85), .017, .003, 0); f.chain(SKIN, [(s * .15, .26, 1.5), (s * .25, .28, 1.4), (s * .33, .22, 1.28)], [.05, .04, .003], .02, 4)
    both(side); return f

def snake():
    """The head of the snake that winds around the black tortoise."""
    f = Field((-.5, -.45, -.95), (.5, .5, .95), .0095 if fast else .0052)
    f.chain(SKIN, [(0, -.02, -.9), (0, 0, -.45), (0, .03, -.1)], [.25, .23, .24], .08, 5); f.ball(SKIN, (0, .04, .08), (.33, .2, .36), .08); f.chain(SKIN, [(0, .05, .3), (0, .03, .62)], [.2, .13], .07, flat=(1, 1.25, 1)); f.ball(MOUTH, (0, -.07, .45), (.19, .05, .33), 0); f.chain(SKIN, [(0, -.15, .05), (0, -.17, .35), (0, -.15, .6)], [.14, .11, .07], .05, 4, flat=(.75, 1, 1))
    def side(s):
        f.ball(EYE, (s * .215, .125, .34), .05, 0); f.chain(SKIN, [(s * .1, .2, .42), (s * .2, .21, .36), (s * .29, .16, .2), (s * .3, .1, .02)], [.03, .045, .04, .01], .02, 5); f.ball(MOUTH, (s * .055, .08, .735), (.018, .014, .015), 0); f.ball(SKIN, (s * .24, -.02, .08), (.12, .13, .2), .05)
        f.chain(HORN, [(s * .085, -.01, .62), (s * .085, -.1, .625), (s * .085, -.17, .59)], [.024, .018, .002], 0, 4)
    both(side); return f

def seal():
    """The great seal: a block of jade with a lion on it. What it prints is cut into its foot by the page."""
    f = Field((-.8, -.8, -.8), (.8, 1.2, .9), .0125 if fast else .0074)
    f.slab(SKIN, (0, -.38, 0), (.62, .36, .62), .05); f.slab(GOLD, (0, -.06, 0), (.64, .045, .64), .02)
    f.chain(SKIN, [(0, .12, -.34), (0, .24, 0), (0, .36, .22)], [.24, .22, .2], .08, 5); f.ball(SKIN, (0, .55, .3), (.24, .22, .22), .05); f.chain(SKIN, [(0, .5, .45), (0, .48, .56)], [.15, .12], .04); f.ball(SKIN, (0, .555, .64), (.07, .045, .04), .02); f.ball(MOUTH, (0, .39, .56), (.11, .045, .12), 0); f.chain(SKIN, [(0, .33, .4), (0, .32, .54)], [.1, .07], .03)
    f.chain(CURL, [(0, .1, -.5), (0, .4, -.6), (0, .62, -.45), (0, .72, -.55)], [.08, .1, .09, .01], .03, 5)
    def side(s):
        f.chain(SKIN, [(s * .2, .25, .25), (s * .3, .12, .42), (s * .28, .03, .5)], [.12, .09, .08], .04, 4); f.chain(SKIN, [(s * .2, .12, -.32), (s * .36, .12, -.18), (s * .36, .03, -.02)], [.16, .12, .08], .04, 4); f.ball(EYE, (s * .105, .6, .49), .045, 0); f.chain(SKIN, [(s * .04, .63, .56), (s * .12, .68, .5), (s * .24, .72, .36)], [.03, .035, .005], .015, 4)
        f.chain(SKIN, [(0, .46, .675), (s * .09, .44, .62), (s * .15, .37, .46)], [.028, .033, .025], .012, 4); f.cone(HORN, (s * .07, .42, .635), (s * .07, .34, .64), .018, .004, 0); f.chain(CURL, [(s * .1, .74, .26), (s * .18, .92, .12), (s * .14, 1.08, -.04)], [.04, .035, .003], .02, 5)
        for z, y in ((.14, .62), (-.02, .5), (-.16, .36)):
            for a in (.5, 1.2, 1.9): spiral(f, CURL, (s * math.sin(a) * .25, y + math.cos(a) * .22, z), .07, (s * math.sin(a), math.cos(a), -.1), .024)
    both(side); f.ball(GOLD, (0, .12, .62), .11, .01); return f

def stone(P, N, kind):
    n = len(P); out = (fbm(P, .05, 4, 2) - .5) * .008 + (fbm(P, .3, 3, 4) - .5) * .014; worn = fbm(P, .22, 4, 9); a, h = cells(P, .42); chip = step(fbm(P, .12, 3, 12), .62, .7); out -= chip * .006
    c = kind == CURL; out[c] += np.sin(P[c] @ np.array((61., 83., 47.), F)) * .0012
    color = mix(rgb("#5d5a55"), rgb("#a9a498"), worn) * (.75 + .4 * fbm(P, .03, 2, 7))[:, None]; moss = step(N[:, 1], .2, .8) * step(fbm(P, .2, 3, 21), .5, .62); color = mix(color, rgb("#45512e"), moss * .6); eye = kind == EYE; color[eye] = rgb("#ffffff"); out[eye] = 0
    # Metal tells the page where the eyes are, and the blue of a crack
    return out, color, np.full(n, .86, F), eye.astype(F)
def fur(P, N, kind):
    n = len(P); x, y, z = P.T; hair = fbm(P * np.array((1, 1, .22), F), .018, 2, 3); out = (hair - .5) * .006; lines = np.sin((z * 1.1 + np.abs(x) * .55 + fbm(P, .32, 3, 5) * .6 + np.where(y < -.15, y * 2.0, 0)) * 25); belly = step(-N[:, 1], .1, .6) * step(.25 - y, .05, .3)
    stripe = step(lines + (fbm(P, .07, 2, 11) - .5) * .5, .62, .76) * (1 - belly) * step(fbm(P, .16, 2, 9), .36, .46); face = z > 1.15; stripe[face] *= step(np.abs(x[face]) + np.maximum(0, y[face] - .6) * 2, .14, .2); color = mix(mix(rgb("#cfc8bb"), rgb("#fffaf0"), hair), rgb("#14110f"), stripe)
    lid = np.linalg.norm((np.abs(P) * (1, 0, 0) + P * (0, 1, 1) - np.array((.125, .58, 1.29))) * (1, 1.25, 1), axis=1); color = mix(color, rgb("#0d0a09"), step(.088 - lid, 0, .012)); rough = np.full(n, .7, F); k = kind == MOUTH; color[k] = mix(rgb("#3b1414"), rgb("#8a4a48"), hair[k]); rough[k] = .3; k = kind == HORN; color[k] = rgb("#efe4c4"); out[k] = 0; rough[k] = .25; k = kind == EYE; color[k] = rgb("#ffffff"); out[k] = 0; rough[k] = .08; return out, color, rough, (kind == EYE).astype(F)
def scutes(P, N, kind):
    n = len(P); out = np.zeros(n, F); color = np.ones((n, 3), F); rough = np.full(n, .5, F); k = kind == SHELL; Q = P[k]; a = np.arctan2(Q[:, 0], .0001 + np.abs(Q[:, 1] + .9)) ; u, v = a * 2.35, Q[:, 2] * 1.75; row = np.floor(v); u2 = u + .5 * (row % 2); cx = np.abs(u2 - np.floor(u2) - .5) * 2; cy = np.abs(v - row - .5) * 2; hexed = np.maximum(cx * .92 + cy * .32, cy); rings = np.sin(hexed * 26) * .5 + .5; gap = step(hexed, .86, .97)
    out[k] = -gap * .03 + rings * .004 + (1 - hexed ** 2) * .03; w = fbm(Q, .15, 4, 3); color[k] = mix(mix(rgb("#0c1414"), rgb("#2f4742"), w), rgb("#b48a3c"), step(hexed, .78, .83) * (1 - gap) * .75) * (1 - .6 * gap)[:, None]; rough[k] = .34 + .25 * w
    k = kind == SKIN; d, h = cells(P[k], .07); plate = step(d, .02, .2); out[k] = (plate - .6) * .011; color[k] = mix(rgb("#0a1010"), rgb("#33433f"), plate * (.6 + .5 * h)); rough[k] = .5; k = kind == MOUTH; color[k] = rgb("#5a1412"); k = kind == HORN; color[k] = mix(rgb("#3a2f22"), rgb("#cbb98c"), step(P[k][:, 1], -.9, -.6)); rough[k] = .35; k = kind == EYE; rough[k] = .08; return out, color, rough, (kind == EYE).astype(F)
def serpent(P, N, kind):
    n = len(P); out = np.zeros(n, F); d, h = cells(P, .062); plate = step(d, .02, .22); broad = step(P[:, 2], .1, .4) * step(N[:, 1], .2, .6); d2, h2 = cells(P, .15, .7); plate = plate * (1 - broad) + step(d2, .02, .16) * broad; out = (plate - .6) * .008
    color = mix(rgb("#05100d"), rgb("#2c5a48"), plate * (.55 + .5 * h)); belly = step(-N[:, 1], .3, .8); color = mix(color, rgb("#b9ab78"), belly * .8 * plate); rough = np.full(n, .32, F)
    k = kind == MOUTH; color[k] = rgb("#7a1f1f"); out[k] = 0; k = kind == HORN; color[k] = rgb("#efe6cc"); out[k] = 0; rough[k] = .2; k = kind == EYE; color[k] = rgb("#ffffff"); out[k] = 0; rough[k] = .06; return out, color, rough, (kind == EYE).astype(F)
def jade(P, N, kind):
    n = len(P); out = np.zeros(n, F); w = fbm(P, .35, 4, 3); v = np.abs(fbm(P, .3, 3, 8) - .5); color = mix(mix(rgb("#1d6a4a"), rgb("#8fd3a6"), w), rgb("#d9f0d6"), step(.03 - v, 0, .03) * .5); rough = np.full(n, .22, F); metal = np.zeros(n, F)
    k = (kind == SKIN) & (P[:, 1] < -.1) & (P[:, 1] > -.7); Q = P[k]; side = np.where(np.abs(Q[:, 0]) > np.abs(Q[:, 2]), Q[:, 2], Q[:, 0]); a = ((side * 6.5) % 1 - .5) * 2; b = ((Q[:, 1] + .38) * 5) ; out[k] = -step(.14 - np.abs(np.hypot(a, b % 2 - 1) - .62), .0, .05) * .012
    k = kind == GOLD; color[k] = mix(rgb("#8a5418"), rgb("#f0c060"), fbm(P[k], .05, 3, 4)); metal[k] = 1; rough[k] = .28; out[k] = (fbm(P[k], .03, 2, 3) - .5) * .006; k = kind == MOUTH; color[k] = rgb("#0c3a28"); k = kind == EYE; color[k] = rgb("#ffcf5a"); return out, color, rough, metal

plans = {"tiger": (tiger, fur, 16000, 2048), "turtle": (turtle, scutes, 13000, 2048), "snake": (snake, serpent, 5000, 1024), "seal": (seal, jade, 9000, 1024), **{f"lion{v}": ((lambda v: lambda: lion(v))(v), stone, 12000, 1024) for v in range(4)}}
make, carve, faces, size = plans[which]
h, _ = high(which, make(), carve); l = low(h, faces // (3 if fast else 1), which); pics = bake(h, l, size // (2 if fast else 1), which, .03); material(l, pics, which); parts = [l]
if which == "tiger":
    locks = []
    for s in (-1, 1):
        for i in range(34): u, k = i / 33, rng.random(); a = -1.2 + 2.6 * u; locks.append(((s * .22 * math.cos(a * .5), .44 + .24 * math.sin(a), .98), (s * .9, .35 * math.sin(a), -.75), .2 + .12 * k, .016, (0, -.25, -.3), (0, .1, 0)))
        for i in range(6): locks.append(((s * .12, .43 - .02 * i, 1.46), (s * 1, .25 - .1 * i, -.1), .34, .0035, (0, -.3, -.2), (0, .05, 0)))
    parts.append(strands("ruff", locks, 4, 6))
    chin = lambda P: step(.33 - P[:, 1], .0, .07) * step(P[:, 2], 1.02, 1.16)
    def part(P):
        w = chin(P); n = step(P[:, 2], .5, .95) * (1 - w); t = step(-P[:, 2], 1.0, 1.25); u = step(-P[:, 2], 1.3, 1.5) * t;         # Every leg has two parts that swing; what is above them belongs to the breast or the hips.
        out = {"jaw": w, "head": n, "tail": t * (1 - u), "tip": u}; z = P[:, 2]; rest = np.clip(1 - w - n - t, 0, 1); hip = step(.0 - z, -.25, .25); side = step(P[:, 0], -.07, .07)
        fore = step(.02 - P[:, 1], .0, .24) * step(z, .1, .3) * rest; hind = step(.1 - P[:, 1], .0, .3) * step(-z, .35, .55) * rest * step(np.abs(P[:, 0]), .05, .16)
        for name, much, knee in (("fore", fore, step(-.34 - P[:, 1], -.06, .1)), ("hind", hind, step(-.42 - P[:, 1], -.08, .1))):
            for k, own in (("L", 1 - side), ("R", side)): out[name + k] = much * own * (1 - knee); out[name + k + "2"] = much * own * knee
        trunk = np.clip(rest - fore - hind, 0, 1); out["body"] = trunk * hip; out["chest"] = trunk * (1 - hip); return out
    legs = [b for k, x in (("L", -1), ("R", 1)) for b in (("fore" + k, (x * .24, .06, .45), (x * .28, -.34, .52), "chest"), ("fore" + k + "2", (x * .28, -.34, .52), (x * .27, -.9, .62), "fore" + k), ("hind" + k, (x * .2, .08, -.8), (x * .29, -.38, -.78), "body"), ("hind" + k + "2", (x * .29, -.38, -.78), (x * .26, -.9, -.95), "hind" + k))]
    arm = rig("tiger", [("body", (0, .1, -.8), (0, .16, -.1), None), ("chest", (0, .16, -.1), (0, .2, .5), "body"), *legs, ("head", (0, .38, .75), (0, .5, 1.1), "chest"), ("jaw", (0, .3, 1.08), (0, .15, 1.38), "head"), ("tail", (0, .1, -1.0), (0, .2, -1.35), "body"), ("tip", (0, .2, -1.35), (.16, .7, -1.6), "tail")], [(l, part), (parts[1], lambda P: {"head": 1})]); every = [arm, *parts]
elif which == "turtle":
    def part(P): w = step(P[:, 2], 1.05, 1.5); j = step(.2 - P[:, 1], .0, .03) * step(P[:, 2], 1.58, 1.68); return {"head": w * (1 - j), "jaw": w * j, "body": 1 - w}
    arm = rig("turtle", [("body", (0, 0, -.3), (0, 0, .3), None), ("head", (0, -.1, 1.15), (0, .3, 1.55), "body"), ("jaw", (0, .17, 1.58), (0, .12, 1.84), "head")], [(l, part)]); every = [arm, *parts]
elif which == "snake":
    def part(P): j = step(-.055 - P[:, 1], -.01, .03) * step(P[:, 2], .0, .16); return {"jaw": j, "head": 1 - j}
    arm = rig("snake", [("head", (0, 0, 0), (0, 0, .5), None), ("jaw", (0, -.06, .05), (0, -.12, .6), "head")], [(l, part)]); every = [arm, *parts]
else: every = parts
if shows: look(f"{folder}/look-{which}.jpg", parts, (0, .0, .1), (2.2, .8, 4.6), 30 if which != "turtle" else 34)
if not fast: write(f"{folder}/{which}.glb", every)
