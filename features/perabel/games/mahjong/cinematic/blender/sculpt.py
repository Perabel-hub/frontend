"""Shared tools with which the figures of the mahjong cinematics are made in Blender. All of it is made for this game.

A figure is told as a field of distances, one layer for each kind of stuff. From it come a fine mesh with carved detail and a light one
that is unwrapped, gets the detail as pictures (colour, normals, and open sky + roughness + metal), is rigged and written as a GLB.
Places are told as the page sees them: y up, and z towards the viewer.
"""
import math
import numpy as np
import openvdb as vdb
import bpy
from mathutils import Vector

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

# ---- noise over many points at once
def _hash(c):
    c = c.astype(np.int64); n = (c[..., 0] * 73856093) ^ (c[..., 1] * 19349663) ^ (c[..., 2] * 83492791)
    n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff
    return np.stack([(n & 1023) / 1023, ((n >> 10) & 1023) / 1023, ((n >> 20) & 1023) / 1023], -1).astype(F)
def cells(P, size, jitter=.9):
    """Scales: how far every point is from the border of its cell (0 at the border), and a number of its own for each cell."""
    out, own = np.empty(len(P), F), np.empty(len(P), F)
    for a in range(0, len(P), 200000):
        q = P[a:a + 200000] / size; i = np.floor(q); near = np.full(len(q), 9., F); next_ = near.copy(); who = np.zeros(len(q), F)
        for x in (-1, 0, 1):
            for y in (-1, 0, 1):
                for z in (-1, 0, 1):
                    c = i + np.array((x, y, z), F); h = _hash(c); d = np.linalg.norm(q - c - .5 - (h - .5) * jitter, axis=1)
                    better = d < near; next_ = np.where(better, near, np.minimum(next_, d)); who = np.where(better, h[:, 0], who); near = np.where(better, d, near)
        out[a:a + 200000] = next_ - near; own[a:a + 200000] = who
    return out, own
def noise(P, size, seed=0):
    q = P / size + seed * 17.3; i = np.floor(q); f = (q - i).astype(F); f = f * f * (3 - 2 * f); s = np.zeros(len(P), F)
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                w = (f[:, 0] if x else 1 - f[:, 0]) * (f[:, 1] if y else 1 - f[:, 1]) * (f[:, 2] if z else 1 - f[:, 2])
                s += w * _hash(i + np.array((x, y, z), F))[:, 1]
    return s
def fbm(P, size, n=4, seed=0): return sum(noise(P, size / 2 ** i, seed + i) / 2 ** i for i in range(n)) / sum(1 / 2 ** i for i in range(n))
def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): k = np.asarray(k)[..., None]; return np.asarray(a, F) * (1 - k) + np.asarray(b, F) * k
def rgb(name):
    c = np.array([int(name[i:i + 2], 16) / 255 for i in (1, 3, 5)], F); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(F)

# ---- from the field to meshes
def mesh_of(name, points, faces):
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(points.tolist(), [], faces); mesh.update()
    ob = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(ob); return ob
def only(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in obs: ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def verts(ob):
    P = np.empty(len(ob.data.vertices) * 3, F); ob.data.vertices.foreach_get("co", P); return P.reshape(-1, 3)
def normals(ob):
    N = np.empty(len(ob.data.vertices) * 3, F); ob.data.vertex_normals.foreach_get("vector", N); return N.reshape(-1, 3)
def high(name, f, carve, smooth=2):
    """The fine mesh. `carve(P, N, kind)` tells how far every point is moved out, its colour, its roughness and how much of a metal it is."""
    kinds = sorted(f.layers); stack = np.stack([f.layers.pop(k) for k in kinds]); whole = np.clip(stack.min(axis=0), -.12, .12)
    g = vdb.FloatGrid(1.0); g.copyFromArray(whole.astype(np.float32)); g.transform = vdb.createLinearTransform(f.step)
    points, tris, quads = g.convertToPolygons(0.0, 0.0); points = points + f.low
    ob = mesh_of(name, points, [t[::-1].tolist() for t in tris] + [q[::-1].tolist() for q in quads])
    only(ob); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    m = ob.modifiers.new("s", "SMOOTH"); m.factor = .5; m.iterations = smooth; bpy.ops.object.modifier_apply(modifier="s")
    P, N = verts(ob), normals(ob); at = np.clip(((P - f.low) / f.step).round().astype(int), 0, np.array(f.n) - 1)
    kind = np.array(kinds)[np.argmin(stack[:, at[:, 0], at[:, 1], at[:, 2]], axis=0)]; del stack
    out, color, rough, metal = carve(P, N, kind)
    ob.data.vertices.foreach_set("co", (P + N * out[:, None]).astype(F).ravel()); ob.data.update()
    for title, value in (("dye", np.concatenate([color, np.ones((len(P), 1), F)], 1)), ("stuff", np.stack([rough * 0, rough, metal, rough * 0 + 1], 1))):
        ob.data.color_attributes.new(title, "FLOAT_COLOR", "POINT").data.foreach_set("color", value.astype(F).ravel())
    print("HIGH", name, len(P), flush=True); return ob, kinds
def low(ob, faces, name):
    """The light mesh that is sent to the players."""
    me = ob.data.copy(); me.name = name; new = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(new); only(new)
    m = new.modifiers.new("d", "DECIMATE"); m.ratio = min(1, faces / (len(me.polygons) * 2)); bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004, area_weight=.6); bpy.ops.uv.pack_islands(margin=.004)
    bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.shade_smooth()
    while new.data.color_attributes: new.data.color_attributes.remove(new.data.color_attributes[0])
    return new

def _nodes(ob, title):
    m = bpy.data.materials.new(title); m.use_nodes = True; ob.data.materials.clear(); ob.data.materials.append(m); return m.node_tree
def bake(hi, lo, size, name, cage=.03, folder="."):
    """Brings colour, normals and open sky + roughness + metal from the fine mesh to pictures of the light one."""
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = cage; sc.render.bake.max_ray_distance = cage * 2.5; sc.render.bake.margin = 8
    tree = _nodes(hi, name + "-hi"); tree.nodes.clear(); out = tree.nodes.new("ShaderNodeOutputMaterial"); glow = tree.nodes.new("ShaderNodeEmission"); at = tree.nodes.new("ShaderNodeVertexColor"); tree.links.new(at.outputs[0], glow.inputs[0]); tree.links.new(glow.outputs[0], out.inputs[0])
    to = _nodes(lo, name); shot = tree_img = to.nodes.new("ShaderNodeTexImage"); to.nodes.active = shot; made = {}
    for title, kind, layer, samples, data in (("dye", "EMIT", "dye", 4, False), ("stuff", "EMIT", "stuff", 4, True), ("normal", "NORMAL", None, 4, True), ("open", "AO", None, 96, True)):
        img = bpy.data.images.new(f"{name}-{title}", size, size, alpha=False, float_buffer=False, is_data=data); shot.image = img; sc.cycles.samples = samples
        if layer: at.layer_name = layer
        only(hi, lo); bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.5, margin=8); px = np.empty(size * size * 4, F); img.pixels.foreach_get(px); made[title] = (img, px.reshape(-1, 4)); print("MEAN", title, px.reshape(-1, 4).mean(0), flush=True)
        print("BAKED", name, title, flush=True)
    img, px = made["stuff"]; px[:, 0] = made["open"][1][:, 0]; img.pixels.foreach_set(px.ravel()); img.update()
    for k in ("dye", "normal", "stuff"): made[k][0].pack()
    return {k: made[k][0] for k in ("dye", "normal", "stuff")}
def material(lo, pictures, name):
    """What the page reads from the GLB: a usual metal and roughness material."""
    t = _nodes(lo, name); n = t.nodes; b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    def img(title):
        i = n.new("ShaderNodeTexImage"); i.image = pictures[title]; i.image.colorspace_settings.name = "sRGB" if title == "dye" else "Non-Color"; return i
    t.links.new(img("dye").outputs[0], b.inputs["Base Color"]); nm = n.new("ShaderNodeNormalMap"); t.links.new(img("normal").outputs[0], nm.inputs["Color"]); t.links.new(nm.outputs[0], b.inputs["Normal"])
    sep = n.new("ShaderNodeSeparateColor"); t.links.new(img("stuff").outputs[0], sep.inputs[0]); t.links.new(sep.outputs[1], b.inputs["Roughness"]); t.links.new(sep.outputs[2], b.inputs["Metallic"])
    g = bpy.data.node_groups.get("glTF Material Output")
    if not g: g = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree"); g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    o = n.new("ShaderNodeGroup"); o.node_tree = g; t.links.new(sep.outputs[0], o.inputs["Occlusion"])

def strands(name, locks, sides=5, segs=10, flat=.42):
    """Hair as real strands. Every lock is (root, way, length, radius, bend, curl). The colour of a point tells the page how near it is to the end (r), a number of its own (g) and how deep it lies (b)."""
    P, faces, dye, uvs = [], [], [], []
    for n, (at, way, long, r, bend, curl) in enumerate(locks):
        at, way, bend, curl = (np.array(x, float) for x in (at, way, bend, curl)); way /= np.linalg.norm(way); own = (n * .618) % 1; base = len(P); last = None
        path = [at + way * long * u + bend * long * u * u + curl * long * math.sin(u * 4.2) * u * .35 for u in np.linspace(0, 1, segs + 1)]
        for i, p in enumerate(path):
            u = i / segs; ahead = path[min(segs, i + 1)] - path[max(0, i - 1)]; ahead /= np.linalg.norm(ahead) + 1e-9
            side = np.cross(ahead, last if last is not None else (at + (1e-3, .7, .2))); side /= np.linalg.norm(side) + 1e-9; top = np.cross(side, ahead); last = top
            w = r * (.55 + 1.1 * math.sin(math.pi * min(1, u * .8 + .18))) * (1 - u ** 3) + .0008
            for k in range(sides):
                a = k / sides * math.tau; P.append(p + side * math.cos(a) * w + top * math.sin(a) * w * flat); dye.append((u, own, min(1, .25 + u * 1.3), 1)); uvs.append((k / sides, u))
            if i:
                for k in range(sides): a, b = base + (i - 1) * sides + k, base + (i - 1) * sides + (k + 1) % sides; faces.append((a, b, b + sides, a + sides))
    ob = mesh_of(name, np.array(P, F), faces); only(ob); bpy.ops.object.shade_smooth()
    ob.data.color_attributes.new("hair", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.array(dye, F).ravel()); m = bpy.data.materials.new(name); m.use_nodes = True
    # The exporter keeps colours only of a material that uses them.
    b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); v = m.node_tree.nodes.new("ShaderNodeVertexColor"); v.layer_name = "hair"; m.node_tree.links.new(v.outputs[0], b.inputs["Base Color"]); ob.data.materials.append(m)
    return ob

def rig(name, bones, parts):
    """`bones` is a list of (name, head, tail, parent). Each part is an object with a function that tells the weights of its points, by bone."""
    arm = bpy.data.armatures.new(name); ob = bpy.data.objects.new(name, arm); bpy.context.scene.collection.objects.link(ob); only(ob); bpy.ops.object.mode_set(mode="EDIT")
    for title, a, b, parent in bones:
        e = arm.edit_bones.new(title); e.head, e.tail = Vector(a), Vector(b); e.roll = 0
        if parent: e.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for part, weigh in parts:
        P = verts(part)
        for title, w in weigh(P).items():
            group = part.vertex_groups.new(name=title); w = np.round(np.broadcast_to(w, len(P)), 2)
            for value in np.unique(w):
                if value > 0: group.add(np.nonzero(w == value)[0].tolist(), float(value), "REPLACE")
        part.parent = ob; m = part.modifiers.new("a", "ARMATURE"); m.object = ob
    return ob

def write(path, obs, clips=False, quality=86):
    only(*obs)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=False, export_apply=False, export_animations=clips, export_image_format="WEBP", export_image_quality=quality, export_vertex_color="MATERIAL", export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_normal_quantization=9, export_draco_texcoord_quantization=12, export_skins=True, export_morph=False, export_tangents=False, export_animation_mode="ACTIONS")
    import os; print("WROTE", path, os.path.getsize(path) // 1024, "KB", flush=True)

def look(path, obs, at=(0, 0, 0), eye=(2, 1, 4), fov=36, size=(900, 800), lights=((-3, 4, 4, 260, (1, .93, .82)), (4, 2, -3, 420, (.6, .8, 1)), (0, -3, 3, 50, (1, .8, .6)))):
    """A quick picture of what was made."""
    sc = bpy.context.scene
    for ob in sc.objects: ob.hide_render = ob not in obs
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); cam.data.angle = math.radians(fov); cam.location = eye; z = (Vector(eye) - Vector(at)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x)
    from mathutils import Matrix; cam.matrix_world = Matrix.Translation(eye) @ Matrix((x, y, z)).transposed().to_4x4()
    for x0, y0, z0, e, c in lights:
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = 1.6; l.color = c; o = bpy.data.objects.new("l", l); sc.collection.objects.link(o); o.location = (x0, y0, z0); d = Vector(at) - Vector((x0, y0, z0)); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.world = sc.world or bpy.data.worlds.new("w"); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (.03, .035, .045, 1)
    sc.camera = cam; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.image_settings.file_format = "JPEG"; sc.render.filepath = path; sc.view_settings.view_transform = "AgX"; bpy.ops.render.render(write_still=True)
    for ob in [o for o in sc.objects if o.type == "LIGHT"] + [cam]: bpy.data.objects.remove(ob)
    print("LOOK", path, flush=True)
