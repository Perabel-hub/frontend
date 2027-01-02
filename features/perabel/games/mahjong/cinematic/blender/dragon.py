"""The head and the foot of the dragons. The body between them is made by the page along its path.

blender --background --factory-startup --python dragon.py -- <folder of the site's pictures> [look]
"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sculpt import *
rng = np.random.default_rng(5); folder, shows = sys.argv[sys.argv.index("--") + 1], "look" in sys.argv; fast = "fast" in sys.argv
SKIN, HORN, EYE, MOUTH, LIP = 0, 1, 3, 4, 6

def head():
    f = Field((-.86, -1.0, -1.75), (.86, 1.62, 1.42), .013 if fast else .0072)
    # Skull, muzzle and the heavy nose
    f.ball(SKIN, (0, .16, -.26), (.4, .35, .5)); f.chain(SKIN, [(0, .2, 0), (0, .15, .42), (0, .15, .86)], [.31, .235, .2], .1); f.ball(SKIN, (0, .2, 1.0), (.215, .15, .16), .09)
    f.chain(SKIN, [(0, .46, -.1), (0, .36, .3), (0, .3, .62), (0, .33, .92)], [.07, .06, .055, .05], .09)
    f.ball(SKIN, (0, .31, 1.06), (.085, .07, .1), .05)
    for i in range(5): f.ball(SKIN, (0, .5 - .035 * i, .02 + .15 * i), (.05 - .004 * i, .05, .06), .045)
    def side(s):
        # Nostrils that flare, with a curled wing
        f.ball(SKIN, (s * .15, .26, 1.06), (.105, .095, .115), .05); f.chain(SKIN, [(s * .1, .36, 1.1), (s * .2, .37, 1.02), (s * .255, .28, .97), (s * .22, .19, 1.0)], [.03, .042, .04, .02], .025); f.ball(SKIN, (s * .165, .27, 1.16), (.05, .045, .06), .02, True)
        # Brows like flames over deep eyes
        f.chain(SKIN, [(s * .1, .37, .6), (s * .2, .47, .4), (s * .3, .55, .16), (s * .44, .62, -.1), (s * .58, .84, -.3)], [.032, .056, .062, .04, .006], .04, 5)
        for i in range(5): f.chain(SKIN, [(s * (.19 + .055 * i), .47 + .03 * i, .4 - .13 * i), (s * (.23 + .068 * i), .6 + .045 * i, .33 - .15 * i), (s * (.24 + .08 * i), .74 + .055 * i, .2 - .16 * i)], [.04, .03, .003], .02, 4)
        f.ball(SKIN, (s * .31, .34, .24), (.12, .1, .14), .05, True); f.ball(EYE, (s * .268, .345, .225), .098, 0)
        f.chain(SKIN, [(s * .22, .25, .38), (s * .345, .255, .24), (s * .385, .33, .08)], [.022, .036, .025], .02); f.chain(SKIN, [(s * .215, .43, .37), (s * .345, .445, .24), (s * .39, .4, .1)], [.02, .034, .025], .02)
        # Cheek bone, muscles of the jaw, and the lip that curls up over the fangs
        f.chain(SKIN, [(s * .24, .17, .55), (s * .36, .19, .2), (s * .41, .24, -.1)], [.035, .075, .05], .06); f.ball(SKIN, (s * .34, .0, -.1), (.13, .2, .2), .09)
        f.chain(SKIN, [(0, .065, 1.15), (s * .12, .05, 1.13), (s * .21, .02, .98), (s * .215, .065, .8), (s * .24, .035, .58), (s * .29, -.015, .32), (s * .35, -.08, .08), (s * .375, -.13, -.1)], [.045, .055, .058, .05, .05, .052, .055, .05], .04, 5)
        f.chain(LIP, [(s * .1, .01, 1.13), (s * .2, -.03, .97), (s * .205, .015, .8), (s * .235, -.02, .58), (s * .28, -.07, .32), (s * .335, -.125, .08)], [.018, .022, .02, .02, .02, .018], .01, 5)
        # The lower jaw
        f.chain(SKIN, [(s * .36, -.13, -.16), (s * .31, -.33, .12), (s * .225, -.44, .48), (s * .15, -.455, .78), (s * .06, -.445, .93)], [.12, .09, .075, .07, .065], .06, 5); f.chain(LIP, [(s * .3, -.255, .14), (s * .215, -.375, .48), (s * .14, -.39, .78), (s * .05, -.385, .94)], [.018, .02, .02, .018], .01, 5)
        for i in range(4): f.cone(SKIN, (s * (.3 - .05 * i), -.42 - .02 * i, .1 + .2 * i), (s * (.36 - .05 * i), -.58 - .03 * i, -.04 + .2 * i), .045, .004, .03)
        # Antlers
        f.chain(HORN, [(s * .17, .46, -.2), (s * .25, .74, -.44), (s * .38, .93, -.78), (s * .4, 1.14, -1.16), (s * .34, 1.42, -1.46)], [.088, .074, .062, .045, .006], .03, 7)
        f.chain(HORN, [(s * .28, .78, -.5), (s * .44, .98, -.5), (s * .56, 1.2, -.6), (s * .58, 1.38, -.76)], [.055, .046, .034, .005], .035, 5); f.chain(HORN, [(s * .385, .97, -.85), (s * .54, 1.05, -1.0), (s * .66, 1.2, -1.2)], [.046, .034, .005], .03, 5); f.chain(HORN, [(s * .4, 1.13, -1.12), (s * .3, 1.28, -1.12), (s * .24, 1.44, -1.2)], [.034, .024, .004], .025, 4)
        for a in np.linspace(0, math.tau, 9)[:-1]: f.ball(SKIN, (s * (.17 + .085 * math.cos(a)), .47 + .02 * math.cos(a), -.2 + .085 * math.sin(a)), .03, .02)
        # Ears
        f.chain(SKIN, [(s * .37, .3, -.28), (s * .56, .42, -.44), (s * .74, .46, -.72)], [.07, .085, .008], .03, 5, flat=(1, 1.3, 1)); f.chain(SKIN, [(s * .44, .35, -.3), (s * .6, .44, -.47)], [.045, .03], .02, 3, True)
        # Teeth: fangs that bend, and smaller ones between them
        f.chain(HORN, [(s * .165, .03, 1.04), (s * .18, -.13, 1.07), (s * .172, -.27, 1.03)], [.046, .032, .004], 0, 4); f.chain(HORN, [(s * .125, -.4, .87), (s * .145, -.24, .91), (s * .14, -.12, .88)], [.04, .027, .004], 0, 4)
        for i in range(8):
            z = .9 - i * .1; x = .195 + .0135 * i; f.cone(HORN, (s * x, .01 - .008 * i, z), (s * (x - .008), -.1 - .02 * (i % 3 == 0) - .006 * i, z - .015), .027, .003, 0)
            if i < 7: f.cone(HORN, (s * (.145 + .021 * i), -.385 + .017 * i, z - .09), (s * (.15 + .021 * i), -.285 + .02 * i + .02 * (i % 3 == 1), z - .09), .025, .003, 0)
        for i in range(2): f.cone(HORN, (s * (.035 + .065 * i), .03, 1.13 - .02 * i), (s * (.035 + .065 * i), -.07, 1.13 - .02 * i), .026, .004, 0); f.cone(HORN, (s * (.03 + .055 * i), -.39, .93 - .02 * i), (s * (.03 + .055 * i), -.3, .94 - .02 * i), .022, .004, 0)
    both(side)
    f.ball(SKIN, (0, -.42, .5), (.18, .065, .48), .06); f.ball(SKIN, (0, -.47, .86), (.1, .07, .1), .05); f.ball(SKIN, (0, -.28, -.1), (.24, .14, .28), .08)
    f.ball(MOUTH, (0, -.14, .2), (.22, .11, .6), .04); f.chain(MOUTH, [(0, -.27, .0), (0, -.34, .4), (0, -.3, .72), (0, -.22, .95), (0, -.25, 1.08)], [.1, .1, .085, .06, .012], .03, 6, flat=(.7, 1.5, 1))
    for i in range(6): f.chain(MOUTH, [(-.17, .0, .2 + .12 * i), (0, .035, .22 + .12 * i), (.17, .0, .2 + .12 * i)], [.018] * 3, .015, 3)
    f.chain(SKIN, [(0, .03, -.5), (0, -.02, -.95), (0, -.02, -1.72)], [.37, .345, .33], .12)
    for i in range(8): f.cone(SKIN, (0, .46 - .03 * i, -.3 - .17 * i), (0, .62 - .03 * i, -.46 - .17 * i), .05, .005, .03)
    return f

def skull(P, N, kind):
    """What is carved into the head, and how it is painted. The colour of the skin itself is light: the page dyes it."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; out = np.zeros(len(P), F); color = np.ones((len(P), 3), F); rough = np.full(len(P), .5, F); metal = np.zeros(len(P), F)
    skin = kind == SKIN; fine, big = np.zeros(len(P), F), np.zeros(len(P), F); own = np.zeros(len(P), F)
    # Large scales on neck and cheeks that become small ones towards the nose
    Q = P[skin] * np.array((1, 1, .78), F); a, ha = cells(Q, .088); b, hb = cells(Q, .043); back = step(-z[skin], -.1, .42); muzzle = step(z[skin], .5, .95)
    plate = step(a, .02, .2) * back + step(b, .02, .22) * (1 - back); belly = step(-y[skin], .2, .34) * step(-z[skin], .1, .4)
    bands = np.abs(((z[skin] * 7.5) % 1) - .5) * 2; plate = plate * (1 - belly) + step(1 - bands, .06, .3) * belly
    wrinkle = np.abs(np.sin((z[skin] * 46 + fbm(P[skin], .16, 3) * 9))); nose = muzzle * (1 - step(z[skin], 1.06, 1.12)) * step(y[skin], .12, .22)
    out[skin] = (plate - .6) * (.0125 * back + .0052 * (1 - back)) * (1 - muzzle * .6) - (1 - wrinkle) ** 3 * .008 * nose + (fbm(P[skin], .05, 3) - .5) * .006
    shade = .36 + .64 * plate; shade = shade * (.8 + .3 * (ha * back + hb * (1 - back))); light = np.array((1., 1., 1.), F)
    color[skin] = light * (shade * (.85 + .25 * fbm(P[skin], .3, 3, 3)))[:, None]
    # Nothing here is a metal, so that channel tells the page which parts are skin and take the colour of the dragon.
    rough[skin] = .4 + .3 * (1 - plate)
    metal[skin] = 1
    horn = kind == HORN; antler = horn & (y > .44); tooth = horn & ~antler
    along = P[antler]; ring = np.sin(along[:, 2] * 58 + along[:, 1] * 30 + fbm(along, .1, 2) * 6); groove = fbm(along * np.array((1, .22, .22), F), .018, 2)
    out[antler] = ring * .0035 + (groove - .5) * .012; tip = step(y[antler] - .5 * z[antler], .75, 1.9)
    color[antler] = mix(rgb("#6b4a26"), rgb("#f0dcae"), tip * .75 + groove * .35) * (.62 + .5 * groove)[:, None]; rough[antler] = .42
    color[tooth] = mix(rgb("#c9a66a"), rgb("#fff4dc"), step(np.abs(y[tooth] + .17), .0, .12)); rough[tooth] = .22
    eye = kind == EYE; color[eye] = rgb("#ffffff"); rough[eye] = .08
    wet = kind == MOUTH; out[wet] = (fbm(P[wet], .03, 2) - .5) * .008; color[wet] = mix(rgb("#3c0508"), rgb("#b8383a"), step(z[wet], .0, 1.0)); rough[wet] = .28
    lip = kind == LIP; color[lip] = rgb("#5c1a18"); rough[lip] = .35
    return out, color, rough, metal

def mane():
    locks = []; add = lambda *a: locks.append(a)
    for n in range(150):
        # Rows of hair that grow from behind the brows and the cheeks and lie back along the neck
        row = n % 5; a = (n // 5) / 29 * 4.9 - 2.45; s = math.copysign(1, a or 1); deep = -.34 - .17 * row; r = .36 - .01 * row; k = rng.random()
        at = (math.sin(a) * r, .06 + math.cos(a) * r, deep); out = .75 - .1 * row + k * .25
        add(at, (math.sin(a) * out, math.cos(a) * out + .18, -1), .62 + .5 * k + .07 * row, .03 + .018 * rng.random(), (0, .12 + .2 * math.cos(a), -.25), (math.sin(a) * .35, .5 * (k - .3), .1))
    for s in (-1, 1):
        for i in range(13): u = i / 12; k = rng.random(); add((s * (.37 - .2 * u), -.2 - .25 * u, -.14 + .9 * u), (s * (.55 - .4 * u), -.75, -.7 + .2 * u), .3 + .26 * k, .02 + .01 * k, (0, -.1, -.6), (s * .2, .3 * k, 0))
        for i in range(7): k = rng.random(); add((s * (.16 + .05 * i), .5 + .035 * i, .3 - .13 * i), (s * (.25 + .05 * i), .6, -.85), .3 + .22 * k, .018, (0, .1, -.4), (0, .25, 0))
        for i in range(8): k = rng.random(); add((s * .4, .28 - .07 * i, -.24 - .02 * i), (s * 1, .25 - .16 * i, -.75), .5 + .3 * k, .027, (0, .1, -.55), (0, .4 * k, .1))
    for i in range(16): a = i / 15 * 2 - 1; k = rng.random(); add((a * .1, -.5, .9 - .12 * abs(a) - .02 * (i % 3)), (a * .35, -1, -.2), .34 + .28 * k, .019, (0, .05, -.55), (a * .2, 0, .35 * (k - .5)))
    return strands("mane", locks, 5, 9)

def jaw(P):
    """The lower jaw turns in front of the ear. What lies under the line of the mouth goes with it."""
    line = -.13 - .1 * np.clip(P[:, 2], 0, 1.1); w = step(line - P[:, 1], -.015, .06) * step(P[:, 2], -.26, .06); return {"jaw": w, "head": 1 - w}

def foot():
    """A leg with four talons. Its shoulder is at the origin."""
    f = Field((-.62, -1.42, -.6), (.62, .36, 1.08), .0125 if fast else .0068)
    f.chain(SKIN, [(0, .05, 0), (0, -.3, -.17), (0, -.58, -.03), (0, -.82, .2)], [.235, .19, .105, .095], .08, 5); f.ball(SKIN, (0, -.2, -.1), (.17, .25, .2), .1); f.ball(SKIN, (0, -.9, .31), (.15, .09, .16), .08); f.ball(SKIN, (0, -.56, -.13), (.07, .09, .08), .06)
    for i, a in enumerate((-.66, -.22, .22, .66)):
        x, z = math.sin(a), math.cos(a); long = 1.0 + .1 * (i in (1, 2)); f.chain(SKIN, [(x * .08, -.89, .34), (x * .22 * long, -.8, .34 + z * .22 * long), (x * .33 * long, -.88, .34 + z * .36 * long), (x * .39 * long, -.99, .34 + z * .43 * long)], [.07, .07, .055, .05], .035, 5)
        for u in (.24, .36): f.ball(SKIN, (x * u * long, -.815 - .5 * max(0, u - .24), .34 + z * u * long), (.055, .05, .055), .03)
        f.chain(HORN, [(x * .37 * long, -.96, .34 + z * .41 * long), (x * .47 * long, -1.01, .34 + z * .53 * long), (x * .51 * long, -1.15, .34 + z * .58 * long), (x * .48 * long, -1.3, .34 + z * .55 * long)], [.046, .045, .03, .003], 0, 6)
    f.chain(SKIN, [(0, -.88, .24), (0, -.9, .06), (0, -.98, -.02)], [.07, .06, .045], .04, 4); f.chain(HORN, [(0, -.96, 0), (0, -1.05, -.1), (0, -1.2, -.1)], [.042, .034, .003], 0, 5)
    return f
def leather(P, N, kind):
    out = np.zeros(len(P), F); color = np.ones((len(P), 3), F); rough = np.full(len(P), .45, F); skin = kind == SKIN; down = step(-P[:, 1], .45, .85)[skin]
    a, ha = cells(P[skin], .085); b, hb = cells(P[skin] * np.array((1, 1.9, 1), F), .06); plate = step(a, .02, .2) * (1 - down) + step(b, .02, .2) * down
    out[skin] = (plate - .6) * (.012 - .004 * down); color[skin] = ((.36 + .64 * plate) * (.8 + .3 * ha))[:, None] * np.ones(3, F); rough[skin] = .4 + .3 * (1 - plate)
    c = kind == HORN; g = fbm(P[c] * np.array((1, .25, .5), F), .02, 2); color[c] = mix(rgb("#2a1c12"), rgb("#e8cf9a"), step(-P[c][:, 1], .95, 1.25)) * (.7 + .5 * g)[:, None]; out[c] = (g - .5) * .006; rough[c] = .28
    return out, color, rough, skin.astype(F)
def tufts():
    locks = []
    for i in range(26): k = rng.random(); u = i / 25; locks.append(((.05 * math.sin(i * 2.4), -.16 - .5 * u, -.27 + .15 * max(0, u - .6) + .03 * k), (math.sin(i * 2.4) * .35, -.25 + .3 * k, -1), .36 + .3 * k - .12 * u, .024, (0, .25, -.2), (0, .3, 0)))
    return strands("tuft", locks, 5, 7)

made = []
h, _ = high("head", head(), skull); l = low(h, 9000 if fast else 22000, "head"); pics = bake(h, l, 1024 if fast else 2048, "head"); material(l, pics, "head"); h.hide_render = True; m = mane()
arm = rig("dragon", [("head", (0, 0, -.3), (0, 0, .2), None), ("jaw", (0, -.13, -.1), (0, -.3, .8), "head")], [(l, jaw), (m, lambda P: (lambda w: {"jaw": w, "head": 1 - w})(step(-P[:, 1], .36, .44) * step(P[:, 2], .0, .2)))])
if shows: look(folder + "/look-head1.jpg", [l, m], (0, .2, -.1), (2.6, .9, 4.2), 32); look(folder + "/look-head2.jpg", [l, m], (0, .2, .1), (.9, .35, 4.6), 26); look(folder + "/look-head3.jpg", [l], (0, .2, .1), (3.6, .6, 1.6), 30)
if not fast: write(folder + "/dragon-head.glb", [arm, l, m])
h, _ = high("foot", foot(), leather); l = low(h, 2600 if fast else 7000, "foot"); pics = bake(h, l, 512 if fast else 1024, "foot"); material(l, pics, "foot"); m = tufts()
if shows: look(folder + "/look-foot.jpg", [l, m], (0, -.5, .1), (1.9, .2, 3.1), 32)
if not fast: write(folder + "/dragon-foot.glb", [l, m])
