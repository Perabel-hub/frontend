"""Buildings: a pavilion, the hall of a palace, and a gate with two wings that open. Their light and shade is baked into the points, the page gives them wood, glaze, stone and gold by the names of the materials.

blender --background --factory-startup --python halls.py -- <folder> <pavilion | palace | gate> [look]
"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sculpt import *
folder, which = sys.argv[sys.argv.index("--") + 1:][:2]; shows = "look" in sys.argv
class Work:
    """Collects faces by what they are made of."""
    def __init__(self): self.parts = {}
    def add(self, stuff, P, faces):
        p, q = self.parts.setdefault(stuff, ([], [])); n = len(p); p.extend(tuple(map(float, x)) for x in P); q.extend(tuple(i + n for i in f) for f in faces)
    def box(self, stuff, c, half, bevel=.012):
        (x, y, z), (a, b, d) = c, half; e = min(bevel, a * .45, b * .45, d * .45); P = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1): P += [(x + sx * (a - e), y + sy * (b - e), z + sz * d), (x + sx * (a - e), y + sy * b, z + sz * (d - e)), (x + sx * a, y + sy * (b - e), z + sz * (d - e))]
        i = lambda sx, sy, sz, k: (sx * 4 + sy * 2 + sz) * 3 + k; faces = []
        for s in (0, 1): faces += [(i(0, 0, s, 0), i(1, 0, s, 0), i(1, 1, s, 0), i(0, 1, s, 0)), (i(0, s, 0, 1), i(1, s, 0, 1), i(1, s, 1, 1), i(0, s, 1, 1)), (i(s, 0, 0, 2), i(s, 0, 1, 2), i(s, 1, 1, 2), i(s, 1, 0, 2))]
        for u in (0, 1):
            for v in (0, 1): faces += [(i(0, u, v, 0), i(1, u, v, 0), i(1, u, v, 1), i(0, u, v, 1)), (i(u, 0, v, 0), i(u, 1, v, 0), i(u, 1, v, 2), i(u, 0, v, 2)), (i(u, v, 0, 1), i(u, v, 1, 1), i(u, v, 1, 2), i(u, v, 0, 2))]
        for a_ in (0, 1):
            for b_ in (0, 1):
                for c_ in (0, 1): faces.append((i(a_, b_, c_, 0), i(a_, b_, c_, 1), i(a_, b_, c_, 2)))
        self.add(stuff, P, faces)
    def tube(self, stuff, pts, radii, sides=12, n=1, flat=1):
        P, R = curve(pts, radii, n); out, faces = [], []
        for k, (p, r) in enumerate(zip(P, R)):
            d = P[min(len(P) - 1, k + 1)] - P[max(0, k - 1)]; d /= np.linalg.norm(d); s = np.cross(d, (0, 0, 1) if abs(d[2]) < .8 else (0, 1, 0)); s /= np.linalg.norm(s); u = np.cross(s, d)
            out += [p + (s * math.cos(a) + u * math.sin(a) * flat) * r for a in np.linspace(0, math.tau, sides, endpoint=False)]
            if k: faces += [((k - 1) * sides + i, (k - 1) * sides + (i + 1) % sides, k * sides + (i + 1) % sides, k * sides + i) for i in range(sides)]
        faces += [tuple(range(sides)), tuple((len(P) - 1) * sides + i for i in range(sides))]; self.add(stuff, out, faces)
    def roof(self, y, w, d, high, ridge, lift=.5, rib=.15, curl=1.55, top=None):
        """Four curved sides with rows of round tiles, corners that rise, ridges with little beasts. `w` and `d` are half of the eaves, `ridge` half of the ridge."""
        td = top if top is not None else .0
        for side in range(4):
            long, deep, r, other = (w, d, ridge, td) if side % 2 == 0 else (d, w, td, ridge); count = int(2 * long / rib); U = count * 6 + 1; V = 15; P = []
            for j in range(V + 1):
                v = j / V
                for i in range(U):
                    s = i / (U - 1) * 2 - 1; half = long + (r - long) * v; far = deep + (other - deep) * v; x = s * long; x = max(-half, min(half, x)); e = min(1, abs(x) / long) ; h = high * v ** curl + lift * (e ** 5) * (1 - v) ** 2; phase = (x / rib) % 1; bump = .05 * max(0, math.cos((phase - .5) * math.tau)) ** .6 if abs(x) < half - .01 else 0; step_ = .012 * ((v * V * 1.0) % 1)
                    out = far + .14 * (e ** 5) * (1 - v) ** 2; p = (x, y + h + bump, out); p = [p, (p[2], p[1], -p[0]), (-p[0], p[1], -p[2]), (-p[2], p[1], p[0])][side]; P.append(p)
            self.add("glaze", P, [(j * U + i, j * U + i + 1, (j + 1) * U + i + 1, (j + 1) * U + i) for j in range(V) for i in range(U - 1)])
            # Below the eaves: a board, and rafters
            turn = lambda p: [p, (p[2], p[1], -p[0]), (-p[0], p[1], -p[2]), (-p[2], p[1], p[0])][side]
            edge = [(s * long, y + lift * abs(s) ** 5 - .02, deep + .14 * abs(s) ** 5 - .03) for s in np.linspace(-1, 1, 25)]; self.tube("gold", [turn(p) for p in edge], [.045] * 25, 6)
            P = []; 
            for s in np.linspace(-1, 1, 25): e = abs(s) ** 5; P += [turn((s * long, y + lift * e - .05, deep + .14 * e - .04)), turn((s * long * .72, y + .1, deep * .72))]
            self.add("paint", P, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(24)])
            for i in range(int(long / .17)): s = (i + .5) / int(long / .17) * 2 - 1; e = abs(s) ** 5; self.tube("red", [turn((s * long, y + lift * e - .09, deep + .14 * e - .09)), turn((s * long * .74, y + .04, deep * .74))], [.032, .032], 6)
        for sx in (-1, 1):
            for sz in (-1, 1):
                line = []
                for v in np.linspace(0, 1, 12): line.append((sx * (w + (ridge - w) * v + .1 * (1 - v) ** 2), y + high * v ** curl + lift * (1 - v) ** 2 + .07, sz * (d + (td - d) * v + .1 * (1 - v) ** 2)))
                self.tube("ridge", line, [.075] * 12, 8, 2); a = np.array(line[0]); self.tube("gold", [a, a + (sx * .1, .12, sz * .1), a + (sx * .13, .3, sz * .13)], [.07, .06, .01], 8, 4)
                for k in range(3): p = np.array(line[1 + k]); self.tube("gold", [p + (0, .05, 0), p + (0, .16, 0), p + (sx * .05, .25, sz * .05)], [.05, .05, .012], 7, 3)
        if ridge > .05:
            self.box("ridge", (0, y + high + .1, 0), (ridge + .05, .13, .09)); self.box("ridge", (0, y + high + .24, 0), (ridge + .05, .03, .12))
            for s in (-1, 1): self.tube("gold", [(s * ridge, y + high + .05, 0), (s * (ridge + .12), y + high + .35, 0), (s * (ridge - .02), y + high + .62, 0), (s * (ridge - .2), y + high + .58, 0)], [.16, .15, .09, .02], 10, 5, .7)
        else: self.tube("gold", [(0, y + high - .02, 0), (0, y + high + .12, 0), (0, y + high + .25, 0), (0, y + high + .42, 0), (0, y + high + .7, 0)], [.2, .12, .17, .1, .005], 16, 4)
    def brackets(self, y, w, d, gap=.62):
        """Arms that carry the eaves, three on each other."""
        for side in range(4):
            long, deep = (w, d) if side % 2 == 0 else (d, w); n = max(2, int(2 * long / gap))
            for i in range(n + 1):
                x = -long + 2 * long * i / n
                for k in range(3):
                    c, h = (x, y + .09 * k, deep + .1 * k), (.05 + .055 * k, .032, .06 + .05 * k); c, h = (c, h) if side == 0 else ((c[2], c[1], -c[0]), (h[2], h[1], h[0])) if side == 1 else ((-c[0], c[1], -c[2]), h) if side == 2 else ((-c[2], c[1], c[0]), (h[2], h[1], h[0])); self.box("paint" if k % 2 else "red", c, h, .008)
    def column(self, x, z, y0, y1, r=.1): self.tube("red", [(x, y0, z), (x, y1, z)], [r, r * .93], 18); self.tube("stone", [(x, y0 - .02, z), (x, y0 + .07, z), (x, y0 + .14, z)], [r * 1.65, r * 1.6, r * 1.15], 18); self.tube("gold", [(x, y1 - .2, z), (x, y1 - .14, z)], [r * 1.06, r * 1.06], 18)
    def rail(self, y, w, d, gate=.7):
        for sx, sz, n, along in ((0, 1, w, 0), (0, -1, w, 0), (1, 0, d, 1), (-1, 0, d, 1)):
            count = max(2, int(2 * n / .55))
            for i in range(count + 1):
                u = -n + 2 * n * i / count
                if not along and sz > 0 and abs(u) < gate: continue
                p = (u, sz * d) if not along else (sx * w, u); self.box("stone", (p[0], y + .2, p[1]), (.045, .22, .045)); self.tube("stone", [(p[0], y + .42, p[1]), (p[0], y + .48, p[1]), (p[0], y + .54, p[1])], [.045, .055, .01], 8)
                if i < count:
                    v = u + n / count
                    if not along and sz > 0 and abs(v) < gate: continue
                    q = (v, sz * d) if not along else (sx * w, v); h = n / count - .04; self.box("stone", (q[0], y + .33, q[1]), (h, .025, .03) if not along else (.03, .025, h)); self.box("stone", (q[0], y + .13, q[1]), (h, .09, .018) if not along else (.018, .09, h))
    def steps(self, y, z, wide, n, high=.09, deep=.15):
        for i in range(n): self.box("stone", (0, y - high * (i + .5), z + deep * (i + .5)), (wide, high * .5, deep * .5 + .01), .01)
    def build(self):
        out = []
        for stuff, (P, faces) in self.parts.items():
            ob = mesh_of(f"{which}-{stuff}", np.array(P, F), faces); only(ob); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.shade_smooth_by_angle(angle=.6); out.append((stuff, ob))
        return out

W = Work(); leaves = []
if which == "pavilion":
    R, r = 1.9, 1.35
    for k, h in ((0, .16), (1, .14)): W.box("stone", (0, -.1 - .2 * k, 0), (1.95 + .28 * k, .1, 1.95 + .28 * k), .03)
    W.steps(-.0, 2.2, .6, 3); W.rail(0, 1.82, 1.82, .62)
    for x in (-r, r):
        for z in (-r, r): W.column(x, z, 0, 2.15)
    for z in (-r, r): W.box("paint", (0, 2.0, z), (r, .11, .06)); W.box("gold", (0, 1.87, z), (r, .02, .065)); W.box("paint", (z, 2.0, 0), (.06, .11, r)); W.box("gold", (z, 1.87, 0), (.065, .02, r))
    for s in (-1, 1):
        for z in (-r, r):
            W.tube("gold", [(s * r, 1.55, z), (s * (r - .18), 1.78, z), (s * (r - .5), 1.86, z)], [.035, .05, .02], 6, 4); W.tube("gold", [(z, 1.55, s * r), (z, 1.78, s * (r - .18)), (z, 1.86, s * (r - .5))], [.035, .05, .02], 6, 4)
    W.brackets(2.16, r, r, .55); W.roof(2.42, 2.35, 2.35, 1.55, 0, .55)
elif which == "palace":
    for k in range(3): W.box("stone", (0, -.2 - .4 * k, 0), (5.4 + .5 * k, .2, 3.2 + .5 * k), .03); W.rail(-.4 * k, 5.3 + .5 * k, 3.1 + .5 * k, 1.5)
    W.steps(-.0, 3.2, 1.3, 13, .092, .17); xs = [-4.4, -3.05, -1.75, 0 - .62, .62, 1.75, 3.05, 4.4]
    for x in xs:
        for z in (-2.2, 2.2): W.column(x, z, 0, 2.3, .13)
    W.box("red", (0, 1.15, 0), (4.3, 1.15, 1.75), .02)
    for i in range(len(xs) - 1):
        a, b = xs[i], xs[i + 1]; c, h = (a + b) / 2, (b - a) / 2 - .16; W.box("gold", (c, 1.1, 1.78), (h, .95, .02)); W.box("glow", (c, 1.25, 1.79), (h * .9, .74, .02))
        for k in range(int(h * 2 / .11)): W.box("red", (c - h * .9 + (k + .5) * .11, 1.25, 1.815), (.009, .74, .012), .003)
        for k in range(13): W.box("red", (c, .54 + k * .118, 1.818), (h * .9, .009, .012), .003)
    for z in (-2.2, 2.2): W.box("paint", (0, 2.18, z), (4.5, .13, .08)); W.box("gold", (0, 2.03, z), (4.5, .022, .085))
    for x in (-4.4, 4.4): W.box("paint", (x, 2.18, 0), (.08, .13, 2.2))
    W.brackets(2.32, 4.45, 2.25, .6); W.roof(2.6, 5.7, 3.5, 1.1, 3.7, .6, .16, 1.4, 1.5)
    W.box("red", (0, 3.9, 0), (3.5, .42, 1.35), .02); W.box("paint", (0, 4.24, 0), (3.6, .1, 1.45)); W.brackets(4.34, 3.55, 1.45, .6); W.roof(4.62, 4.75, 2.65, 1.75, 2.9, .65, .16); W.box("gold", (0, 3.95, 1.5), (.62, .3, .05)); W.box("paint", (0, 3.95, 1.55), (.54, .22, .02))
else:
    # The gate: towers of hewn stone, a lintel, a roof, and two wings on hinges
    for s in (-1, 1):
        for k in range(9): a = 1.0 - .035 * k; W.box("stone", (s * 2.35, .25 + .5 * k, 0), (a, .245, a * .8), .035)
        W.box("stone", (s * 2.35, 4.7, 0), (.85, .16, .75), .04); W.tube("stone", [(s * 1.42, 0, .62), (s * 1.42, 3.6, .62)], [.17, .15], 12)
        for k in range(5): W.box("gold", (s * 1.42, .35 + .78 * k, .62), (.185, .035, .185), .01)
    W.box("stone", (0, 3.98, 0), (1.75, .36, .62), .04); W.box("gold", (0, 3.98, .64), (1.2, .24, .03)); W.box("paint", (0, 3.98, .67), (1.1, .16, .02)); W.box("stone", (0, 4.5, 0), (3.1, .14, .82), .04); W.brackets(4.68, 2.9, .75, .55); W.roof(4.95, 4.0, 1.75, 1.25, 2.6, .6, .16); W.box("stone", (0, -.1, 0), (3.6, .1, 1.3), .04)
    for s in (-1, 1):
        w = Work(); w.box("door", (s * -.7, 1.82, 0), (.7, 1.8, .09), .02)
        for y in (.25, 1.05, 2.6, 3.4): w.box("gold", (s * -.7, y, .1), (.69, .05, .02), .01)
        for i in range(5):
            for j in range(7): y = .5 + j * .46; w.tube("gold", [(s * (-.18 - .26 * i), y, .08), (s * (-.18 - .26 * i), y, .14), (s * (-.18 - .26 * i), y, .17)], [.05, .042, .008], 9)
        w.tube("gold", [(s * -1.16 + .16 * math.cos(a), 1.72 + .16 * math.sin(a), .22) for a in np.linspace(0, math.tau, 17)], [.022] * 17, 6); w.tube("gold", [(s * -1.16, 1.88, .1), (s * -1.16, 1.88, .2), (s * -1.16, 1.88, .27)], [.13, .11, .02], 12, 3); leaves.append((s, w))
made = W.build(); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "OPTIX"; prefs.get_devices()
for d in prefs.devices: d.use = d.type == "OPTIX"
groups = [(f"{which}", made)] + [("leafL" if s < 0 else "leafR", w.build()) for s, w in leaves]
def finish(made):
    obs = []
    for stuff, ob in made:
        if stuff not in bpy.data.materials: m = bpy.data.materials.new(stuff); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); v = m.node_tree.nodes.new("ShaderNodeVertexColor"); v.layer_name = "open"; m.node_tree.links.new(v.outputs[0], b.inputs["Base Color"])
        ob.data.materials.clear(); ob.data.materials.append(bpy.data.materials[stuff]); ob.data.color_attributes.new("open", "FLOAT_COLOR", "POINT"); ob.data.color_attributes.active_color_index = 0; obs.append(ob)
    sc.cycles.samples = 48; sc.render.bake.target = "VERTEX_COLORS"; sc.world = sc.world or bpy.data.worlds.new("w"); sc.world.light_settings.distance = 1.6
    for ob in obs: only(ob); bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_selected_to_active=False)
    return obs
written = []
for (title, parts), (s, _) in zip(groups, [(0, None)] + leaves):
    obs = finish(parts); only(*obs); bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = ob.data.name = title
    if s: ob.location = (s * 1.4, 0, .35)
    written.append(ob); print("HIGH", title, len(ob.data.polygons), flush=True)
if shows: look(f"{folder}/look-{which}.jpg", written, (0, 2 if which != "pavilion" else 1.4, 0), {"palace": (9, 4, 17), "gate": (5, 2.5, 11), "pavilion": (4.5, 2.2, 8.5)}[which], 42)
write(f"{folder}/{which}.glb", written)
