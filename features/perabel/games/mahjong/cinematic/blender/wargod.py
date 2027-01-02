"""The ancient god of war of the thirteen orphans: armour with gold inlay, a beast on each shoulder, and his sword.

blender --background --factory-startup --python wargod.py -- <folder of the site's pictures> [look]
"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sculpt import *
rng = np.random.default_rng(9); folder, shows, fast = sys.argv[sys.argv.index("--") + 1], "look" in sys.argv, "fast" in sys.argv
FACE, GOLD, LEATHER, EYE, DARK, STEEL, CLOTH, MAIL = range(8)

def beast(f, c, r, way):
    """The face of a lion that bites into the armour. `way` is where it looks, in the plane of x and z."""
    c = np.array(c, float); a = math.atan2(way[0], way[1]); tilt = way[2] if len(way) > 2 else 0
    def at(x, y, z): y, z = y * math.cos(tilt) - z * math.sin(tilt), y * math.sin(tilt) + z * math.cos(tilt); return tuple(c + r * np.array((x * math.cos(a) + z * math.sin(a), y, -x * math.sin(a) + z * math.cos(a))))
    f.ball(GOLD, at(0, .1, .0), .85 * r, .05 * r); f.ball(GOLD, at(0, -.15, .72), .38 * r, .2 * r); f.ball(GOLD, at(0, .05, 1.0), .15 * r, .06 * r); f.ball(DARK, at(0, -.5, .72), .3 * r, 0)
    for s in (-1, 1):
        f.ball(GOLD, at(s * .24, -.15, .92), .2 * r, .06 * r); f.chain(GOLD, [at(s * .08, .32, .95), at(s * .36, .5, .78), at(s * .7, .42, .45), at(s * .85, .62, .15)], [.09 * r, .13 * r, .1 * r, .01 * r], .05 * r, 4); f.ball(EYE, at(s * .34, .24, .78), .12 * r, 0)
        f.cone(GOLD, at(s * .25, -.3, .95), at(s * .27, -.72, .98), .07 * r, .008 * r, 0); f.chain(GOLD, [at(s * .5, -.2, .65), at(s * .58, -.55, .5), at(s * .3, -.82, .6)], [.12 * r, .11 * r, .08 * r], .05 * r, 4)
        for i in range(7): b = -.3 + i * .42; f.chain(GOLD, [at(s * .7 * math.sin(b + .4), .15 + .75 * math.cos(b), .25), at(s * 1.0 * math.sin(b + .45), .15 + 1.02 * math.cos(b), .1), at(s * (1.1 * math.sin(b + .7)), .15 + 1.15 * math.cos(b + .25), .2)], [.15 * r, .13 * r, .03 * r], .04 * r, 4)

def body():
    f = Field((-.98, -2.1, -.72), (.98, 1.98, .78), .0145 if fast else .0078)
    # Face: a bronze mask with a deep brow, moustache and open mouth
    f.ball(FACE, (0, .98, .05), (.165, .215, .175), .03); f.cone(FACE, (0, 1.07, .2), (0, .945, .255), .026, .042, .025); f.ball(FACE, (0, .8, .15), (.085, .07, .07), .05); f.ball(DARK, (0, .868, .215), (.066, .026, .045), .01)
    f.cone(CLOTH, (0, .55, -.01), (0, .85, .0), .15, .12, .05)
    # Helmet: bowl with ribs, brow band, crest, neck guard
    f.ball(STEEL, (0, 1.12, .0), (.235, .245, .25), .02); f.ball(DARK, (0, .98, .22), (.135, .135, .12), .0, True); f.slab(STEEL, (0, 1.115, .22), (.17, .011, .085), .01, .01, (.42, 0, 0))
    f.chain(GOLD, [(-.235, 1.08, .03), (-.19, 1.12, .17), (0, 1.145, .25), (.19, 1.12, .17), (.235, 1.08, .03)], [.021] * 5, .006, 5); f.chain(GOLD, [(0, 1.16, .255), (0, 1.3, .18), (0, 1.385, .0), (0, 1.3, -.18), (0, 1.1, -.26)], [.024, .026, .03, .024, .02], .008, 6)
    beast(f, (0, 1.235, .225), .078, (0, 1, .1)); f.cone(GOLD, (0, 1.36, 0), (0, 1.5, 0), .05, .022, .015); f.ball(GOLD, (0, 1.53, 0), .036, .01); f.cone(GOLD, (0, 1.54, 0), (0, 1.72, 0), .018, .003, .01)
    for i in range(5):
        r0, y = .255 + .034 * i, .99 - .062 * i; f.chain(MAIL, [(-r0 - .01, y + .01, .07), (-r0 * .84, y, -.14), (-r0 * .42, y - .01, -.25 - .03 * i), (r0 * .42, y - .01, -.25 - .03 * i), (r0 * .84, y, -.14), (r0 + .01, y + .01, .07)], [.036] * 6, .008, 5, flat=(1, .82, 1))
    # Trunk: breastplate with two mirrors, collar, belt with a beast
    f.ball(STEEL, (0, .32, .02), (.44, .36, .27), .06); f.chain(STEEL, [(-.3, .47, .02), (0, .46, .05), (.3, .47, .02)], [.17, .2, .17], .08); f.cone(STEEL, (0, .22, .02), (0, -.16, .02), .295, .265, .08, flat=(1, 1, 1.18)); f.ball(STEEL, (0, .12, .1), (.24, .2, .2), .08)
    f.chain(GOLD, [(-.2, .6, -.14), (-.25, .62, .04), (-.13, .56, .2), (0, .53, .25), (.13, .56, .2), (.25, .62, .04), (.2, .6, -.14)], [.036] * 7, .02, 5); f.chain(GOLD, [(0, .5, .275), (0, .46, .29)], [.024] * 2, .01, 2); f.chain(GOLD, [(0, .12, .3), (0, -.12, .285)], [.022] * 2, .01, 2)
    # The mirror that guards the heart, in a ring of flames
    f.ball(STEEL, (0, .29, .27), (.15, .15, .055), .01); f.chain(GOLD, [(.165 * math.sin(a), .29 + .165 * math.cos(a), .285 - .03 * abs(math.sin(a))) for a in np.linspace(0, math.tau, 17)], [.022] * 17, .004, 3)
    for a in np.linspace(0, math.tau, 13)[:-1]: f.chain(GOLD, [(.17 * math.sin(a), .29 + .17 * math.cos(a), .285 - .03 * abs(math.sin(a))), (.215 * math.sin(a + .12), .29 + .215 * math.cos(a + .12), .285 - .05 * abs(math.sin(a))), (.25 * math.sin(a + .34), .29 + .25 * math.cos(a + .34), .285 - .07 * abs(math.sin(a)))], [.02, .017, .003], .006, 3)
    f.chain(CLOTH, [(-.31, -.155, .06), (-.2, -.17, .25), (0, -.18, .32), (.2, -.17, .25), (.31, -.155, .06), (.22, -.15, -.24), (0, -.15, -.29), (-.22, -.15, -.24), (-.31, -.155, .06)], [.062] * 9, .02, 5)
    f.chain(GOLD, [(-.325, -.15, .06), (-.21, -.16, .265), (0, -.17, .345), (.21, -.16, .265), (.325, -.15, .06)], [.03] * 5, .01, 5, flat=(1, .6, 1)); beast(f, (0, -.17, .335), .125, (0, 1))
    def side(s):
        f.ball(EYE, (s * .066, 1.018, .182), (.034, .017, .03), 0); f.chain(FACE, [(s * .02, 1.05, .235), (s * .07, 1.075, .22), (s * .14, 1.075, .16)], [.022, .026, .014], .012, 4); f.ball(FACE, (s * .095, .935, .165), (.05, .045, .05), .03); f.chain(FACE, [(s * .025, .915, .24), (s * .075, .9, .215), (s * .095, .845, .18)], [.018, .016, .01], .012, 4)
        # Wings at the temples and the crescent of the crest
        for i in range(5): f.chain(GOLD, [(s * .225, 1.09 + .016 * i, .07 - .02 * i), (s * (.32 + .02 * i), 1.17 + .055 * i, .03 - .05 * i), (s * (.37 + .012 * i), 1.3 + .1 * i, -.03 - .075 * i)], [.022, .026, .003], .005, 5, flat=(1.5, 1, 1))
        f.chain(GOLD, [(s * .03, 1.3, .27), (s * .17, 1.38, .28), (s * .285, 1.56, .25), (s * .29, 1.78, .2)], [.02, .032, .027, .003], .006, 6, flat=(1, 1, 2))
        f.chain(LEATHER, [(s * .2, .6, .1), (s * .2, .5, .22), (s * .18, .46, .24)], [.035] * 3, .01, 4, flat=(1, 1, 1.5))
        # Shoulders: cloth, a beast, and five rows of lames
        f.ball(CLOTH, (s * .47, .47, 0), (.17, .17, .18), .06)
        # Skirt of lames: front, sides and back, over a long robe
        for a, w in ((.42, .3), (1.25, .34), (2.15, .34), (2.85, .22)):
            for i in range(7):
                R, y = .31 + .032 * i, -.3 - .112 * i; p = [(s * math.sin(a + d) * R * 1.12, y - .012 * abs(d) * 4, math.cos(a + d) * R * .98 + .01) for d in (-w, -w * .5, 0, w * .5, w)]; f.chain(MAIL, p, [.06] * 5, .004, 3, flat=(1, 1, 1))
            p = [(s * math.sin(a + d) * (.33 + .032 * 7) * 1.12, -.3 - .112 * 6.65, math.cos(a + d) * (.33 + .032 * 7) * .98 + .01) for d in (-w, 0, w)]; f.chain(GOLD, p, [.024] * 3, .004, 4)
        f.chain(CLOTH, [(s * .15, -.3, .0), (s * .22, -.9, .02), (s * .32, -1.5, .04), (s * .37, -2.0, .06)], [.17, .22, .29, .33], .1, 5)
    both(side)
    f.chain(CLOTH, [(0, -.3, .1), (0, -.8, .16), (0, -1.4, .32), (0, -2.0, .44)], [.1, .11, .14, .17], .05, 5, flat=(.55, 1, 1.5))
    # Ends of the sash
    for s, l in ((-.05, .75), (.06, .62)): f.chain(LEATHER, [(s, -.25, .37), (s * 1.6, -.25 - l * .5, .48), (s * 2.2, -.25 - l, .5)], [.035, .05, .055], .01, 5, flat=(1, 1, 2.6))
    return f

def arm_():
    """The left arm, straight along x from the shoulder at the origin. The other one is its mirror."""
    f = Field((-.34, -.42, -.34), (1.34, .5, .4), .0115 if fast else .0066)
    f.chain(CLOTH, [(.0, 0, 0), (.2, -.01, 0), (.42, -.02, 0), (.56, -.01, 0), (.66, 0, 0)], [.15, .15, .14, .13, .1], .05, 5)
    for i in range(5):
        x = .02 + .085 * i; f.chain(MAIL, [(x + .02, -.13 - .0 * i, -.17), (x, .02, -.185 - .004 * i), (x - .01, .15, -.1), (x - .01, .175, 0), (x - .01, .15, .1), (x, .02, .185 + .004 * i), (x + .02, -.13, .17)], [.045] * 7, .004, 4)
    f.chain(GOLD, [(.4, -.14, -.175), (.375, .02, -.2), (.365, .165, -.1), (.36, .19, 0), (.365, .165, .1), (.375, .02, .2), (.4, -.14, .175)], [.022] * 7, .004, 4)
    beast(f, (.05, .17, .0), .19, (.8, .6, .25))
    # Bracer with ribs, the hand closed round something that runs along z
    f.cone(STEEL, (.64, 0, 0), (.96, 0, 0), .118, .078, .01)
    for x, r in ((.65, .125), (.95, .088)): f.chain(GOLD, [(x, r * math.sin(a), r * math.cos(a)) for a in np.linspace(0, math.tau, 13)], [.018] * 13, .004, 3)
    for a in (-.7, 0, .7): f.cone(GOLD, (.67, .116 * math.cos(a), .116 * math.sin(a)), (.94, .08 * math.cos(a), .08 * math.sin(a)), .013, .011, .004)
    f.ball(LEATHER, (1.04, 0, 0), (.075, .062, .085), .03)
    for i in range(4): z = -.066 + .044 * i; f.chain(LEATHER, [(1.08, .035, z), (1.155, .03, z), (1.168, -.045, z), (1.1, -.08, z)], [.027, .026, .025, .022], .008, 4)
    f.chain(LEATHER, [(1.03, .01, .07), (1.08, -.05, .09), (1.13, -.085, .05)], [.03, .027, .022], .01, 4); f.slab(STEEL, (1.06, .062, 0), (.05, .014, .075), .01, .005)
    return f

def sword():
    """It lies along z: the hand holds it at the origin, and its point is in front."""
    f = Field((-.2, -.3, -.5), (.2, .3, 2.75), .0095 if fast else .0058)
    f.cone(LEATHER, (0, 0, -.3), (0, 0, .2), .03, .032, 0, flat=(1.25, 1, 1)); f.ball(GOLD, (0, 0, -.36), (.05, .06, .06), .01); f.ball(GOLD, (0, 0, -.42), .024, .01)
    beast(f, (0, 0, .25), .07, (0, 1)); f.chain(GOLD, [(0, -.19, .34), (0, -.13, .25), (0, 0, .23), (0, .13, .25), (0, .2, .33)], [.006, .034, .04, .034, .006], .01, 6, flat=(1.3, 1, 1))
    P = [(0, 0, .28), (0, -.004, .8), (0, .0, 1.4), (0, .02, 2.0), (0, .07, 2.4), (0, .14, 2.68)]; f.chain(STEEL, P, [.07, .073, .08, .088, .075, .002], 0, 8, flat=(5.5, 1, 1)); f.chain(GOLD, [(0, -.0, .3), (0, .0, .62), (0, .01, .8)], [.03, .024, .002], .0, 5, flat=(1.9, 1, 1))
    return f

def paint(P, N, kind):
    n = len(P); x, y, z = P.T; out = np.zeros(n, F); color = np.ones((n, 3), F) * .2; rough = np.full(n, .5, F); metal = np.zeros(n, F)
    worn = fbm(P, .09, 4, 2); fine = fbm(P, .018, 2, 5); up = np.clip(N[:, 1], 0, 1)
    k = kind == STEEL; a = fbm(P, .2, 2, 7)[k]; lines = np.abs(((a * 3.2) % 1) - .5) * 2; inlay = 1 - step(lines, .05, .1)
    out[k] = (fine[k] - .5) * .002 + inlay * .0035; color[k] = mix(mix(rgb("#15181f"), rgb("#3a414e"), worn[k]), rgb("#d59a3c"), inlay); rough[k] = .3 + .25 * worn[k] - .05 * inlay; metal[k] = 1
    k = kind == MAIL; ang = np.arctan2(x, z + .0001) * np.maximum(.25, np.hypot(x, z)) if "x" == PLACE else x * 0 + z; 
    if PLACE == "x": col_ = ang[k] / .058
    else: col_ = np.arctan2(z, y + .05)[k] * .18 / .05
    row = (-y[k] / .0373 if PLACE == "x" else (x[k] + .02) / .0285); own = np.floor(row / 3); c = np.abs((col_ + .5 * (own % 2)) % 1 - .5) * 2; gap = step(c, .84, .97)
    cord = (1 - step(np.abs(c - .0), .1, .2)) * step(np.sin(row * math.pi * 2 / 3), .1, .5); shade = .7 + .5 * _hash(np.stack([np.floor(col_ + .5 * (own % 2)), own, own * 0], 1))[:, 0]
    out[k] = -gap * .009 + (1 - c ** 2) * .004 + cord * .005; color[k] = mix(mix(rgb("#1b1e26"), rgb("#4a5260"), worn[k]) * shade[:, None] * (1 - .8 * gap)[:, None], rgb("#a3221b"), cord * .95); rough[k] = .34 + .3 * worn[k] + .3 * cord; metal[k] = 1 - cord
    k = kind == GOLD; dirt = step(fbm(P, .05, 3, 11)[k], .42, .62); out[k] = (fine[k] - .5) * .005; color[k] = mix(rgb("#8a5418"), rgb("#f0bf62"), dirt); rough[k] = .26 + .22 * (1 - dirt); metal[k] = 1
    k = kind == FACE; out[k] = (fine[k] - .5) * .003; color[k] = mix(rgb("#2c1a10"), rgb("#7c4a24"), worn[k]); rough[k] = .36; metal[k] = .85
    k = kind == LEATHER; wrap = np.abs(((z[k] * 24 + np.arctan2(y[k], x[k]) / math.tau) % 1) - .5) * 2; out[k] = step(wrap, .1, .5) * .003; color[k] = mix(rgb("#1d0f0a"), rgb("#54301a"), worn[k] * step(wrap, .0, .3)); rough[k] = .6
    k = kind == CLOTH; weave = np.sin(x[k] * 620) * np.sin(y[k] * 620); fold = np.sin(np.arctan2(x[k], z[k]) * 15 + fbm(P[k], .4, 2) * 4) * step(-y[k], .2, .9); out[k] = fold * .018 + weave * .0006; flower = step(np.abs(fbm(P[k], .22, 2, 31) - .5), .006, .018); color[k] = mix(rgb("#c48a34"), mix(rgb("#3d0709"), rgb("#8c1512"), worn[k] * .6 + fold * .25 + .2), .25 + .75 * flower); rough[k] = .82
    color[kind == EYE] = rgb("#ffb02e"); rough[kind == EYE] = .2; color[kind == DARK] = rgb("#050404"); rough[kind == DARK] = .9
    return out, color, rough, metal
from sculpt import _hash

def hair():
    locks = []; add = lambda *a: locks.append(a)
    for i in range(70): a, k = i * 2.4, rng.random(); add((.03 * math.sin(a), 1.5 + .03 * k, .03 * math.cos(a)), (math.sin(a) * .45, .9 - .5 * k, -.55 + math.cos(a) * .35), .75 + .45 * k, .017, (math.sin(a) * .1, -.75, -.3), (0, .1, 0))
    plume = len(locks)
    for i in range(44): u, k = (i % 11) / 10 * 2 - 1, rng.random(); add((u * .09, .8 - .035 * abs(u) + .012 * (i // 11), .2 - .05 * abs(u) - .03 * (i // 11)), (u * .3, -1, .25), .42 + .25 * k - .15 * abs(u), .012, (0, .0, -.18), (u * .1, 0, .2 * (k - .5)))
    for s in (-1, 1):
        for i in range(7): k = rng.random(); add((s * .035, .9, .235), (s * 1, -.35 - .1 * i, .1), .26 + .16 * k, .009, (0, -.6, -.2), (0, .3, 0))
    return strands("plume", locks[:plume], 5, 9), strands("beard", locks[plume:], 5, 8)

made = []; views = []
size = 1024 if fast else 2048
PLACE = "x"; h, _ = high("body", body(), paint); l = low(h, 12000 if fast else 30000, "body"); pics = bake(h, l, size, "body", .025); material(l, pics, "body"); h.hide_render = True; torso = l
PLACE = "z"; h, _ = high("arm", arm_(), paint); l = low(h, 5000 if fast else 11000, "armL"); pics = bake(h, l, size // 2, "arm", .02); material(l, pics, "arm"); left = l
PLACE = "x"; h, _ = high("sword", sword(), paint); l = low(h, 1500 if fast else 3600, "sword"); pics = bake(h, l, size // 2, "sword", .012); material(l, pics, "sword"); blade = l
plume, beard = hair()
right = left.copy(); right.data = left.data.copy(); right.name = "armR"; bpy.context.scene.collection.objects.link(right); only(right); right.scale.x = -1; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
S, BIG = (.49, .47, 0), 1.2
for ob, s in ((left, 1), (right, -1)): ob.location = (s * S[0], S[1], 0); only(ob); ob.scale = (BIG,) * 3; bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
def trunk(P): y = P[:, 1]; up, n, c = step(y, -.22, .0), step(y, .6, .72), step(y, .0, .25); return {"hips": 1 - up, "spine": up * (1 - c), "chest": c * (1 - n), "head": n}
def armed(s, side):
    def w(P): x = (P[:, 0] * s - S[0]) / BIG; e, h = step(x, .5, .68), step(x, .94, 1.02); return {"upper" + side: 1 - e, "lower" + side: e * (1 - h), "hand" + side: h}
    return w
bones = [("hips", (0, -.3, 0), (0, -.1, 0), None), ("spine", (0, -.1, 0), (0, .2, 0), "hips"), ("chest", (0, .2, 0), (0, .6, 0), "spine"), ("head", (0, .72, 0), (0, 1.1, 0), "chest")]
for s, side in ((1, "L"), (-1, "R")): bones += [("upper" + side, (s * S[0], S[1], 0), (s * (S[0] + .72), S[1], 0), "chest"), ("lower" + side, (s * (S[0] + .72), S[1], 0), (s * (S[0] + 1.176), S[1], 0), "upper" + side), ("hand" + side, (s * (S[0] + 1.176), S[1], 0), (s * (S[0] + 1.38), S[1], 0), "lower" + side)]
arm = rig("wargod", bones, [(torso, trunk), (left, armed(1, "L")), (right, armed(-1, "R")), (plume, lambda P: {"head": 1}), (beard, lambda P: {"head": 1})])
if shows:
    blade.location = (1.45, .2, .2); every = [torso, left, right, plume, beard, blade]
    look(folder + "/look-god1.jpg", every, (0, -.1, 0), (1.6, .2, 5.4), 42, (1100, 1000)); look(folder + "/look-god2.jpg", every, (0, .85, .1), (.7, .8, 2.1), 36); look(folder + "/look-god3.jpg", every, (.5, .4, 0), (1.9, .9, 1.9), 40); blade.location = (0, 0, 0)
if not fast: write(folder + "/wargod.glb", [arm, torso, left, right, plume, beard]); write(folder + "/wargod-sword.glb", [blade])
