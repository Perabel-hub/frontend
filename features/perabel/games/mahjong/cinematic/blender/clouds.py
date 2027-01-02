"""Puffs of cloud that can be lit from every side. Each one is rendered with a light from the right, left, top, bottom and back, and how much it hides.

blender --background --factory-startup --python clouds.py -- <folder>     writes cloud-a.png (right, left, top) and cloud-b.png (bottom, back, cover)
"""
import sys, os, math
import bpy, numpy as np
folder = sys.argv[sys.argv.index("--") + 1]; SIZE, COLS, ROWS = 256, 4, 2
sc = bpy.context.scene
for ob in list(sc.objects): bpy.data.objects.remove(ob)
sc.render.engine = "CYCLES"; p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "OPTIX"; p.get_devices()
for d in p.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = 128; sc.cycles.use_denoising = True; sc.cycles.volume_bounces = 6; sc.cycles.max_bounces = 8; sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.view_settings.view_transform = "Raw"; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_mode = "RGBA"
bpy.ops.mesh.primitive_cube_add(size=2.3); cube = bpy.context.object; m = bpy.data.materials.new("v"); m.use_nodes = True; cube.data.materials.append(m); t = m.node_tree; t.nodes.clear()
def node(kind, **k):
    n = t.nodes.new(kind)
    for a, b in k.items(): setattr(n, a, b)
    return n
def math_(op, a, b=None, clamp=False):
    n = node("ShaderNodeMath", operation=op, use_clamp=clamp)
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: t.links.new(x, n.inputs[i])
    return n.outputs[0]
co = node("ShaderNodeTexCoord").outputs["Object"]; move = node("ShaderNodeVectorMath", operation="ADD"); t.links.new(co, move.inputs[0])
big = node("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = 1.5; big.inputs["Detail"].default_value = 9; big.inputs["Roughness"].default_value = .56; t.links.new(move.outputs[0], big.inputs["Vector"])
puff = node("ShaderNodeTexVoronoi", feature="SMOOTH_F1"); puff.inputs["Scale"].default_value = 2.6; t.links.new(move.outputs[0], puff.inputs["Vector"])
far = node("ShaderNodeVectorMath", operation="LENGTH"); flat = node("ShaderNodeVectorMath", operation="MULTIPLY"); flat.inputs[1].default_value = (1, 1, 1.25); t.links.new(co, flat.inputs[0]); t.links.new(flat.outputs[0], far.inputs[0])
body = math_("SUBTRACT", math_("ADD", math_("MULTIPLY", big.outputs[0], 1.55), math_("MULTIPLY", puff.outputs["Distance"], -.55)), math_("MULTIPLY", far.outputs["Value"], .78)); density = math_("MULTIPLY", math_("MULTIPLY", math_("SUBTRACT", body, .02), 3.6, True), 6)
vol = node("ShaderNodeVolumePrincipled"); vol.inputs["Color"].default_value = (1, 1, 1, 1); vol.inputs["Anisotropy"].default_value = .25; t.links.new(density, vol.inputs["Density"]); out = node("ShaderNodeOutputMaterial"); t.links.new(vol.outputs[0], out.inputs["Volume"])
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); cam.data.type = "ORTHO"; cam.data.ortho_scale = 2.3; cam.location = (0, -5, 0); cam.rotation_euler = (math.pi / 2, 0, 0); sc.camera = cam
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sc.collection.objects.link(sun); sun.data.energy = 3.2; sun.data.angle = .35; sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
from mathutils import Vector
WAYS = [(1, -.35, 0), (-1, -.35, 0), (0, -.35, 1), (0, -.35, -1), (0, 1, 0)]
a, b = np.zeros((SIZE * ROWS, SIZE * COLS, 3), np.float32), np.zeros((SIZE * ROWS, SIZE * COLS, 3), np.float32)
for n in range(COLS * ROWS):
    move.inputs[1].default_value = (n * 7.3, n * 3.1, n * 5.7); made = []
    for way in WAYS:
        sun.rotation_euler = Vector(way).to_track_quat("Z", "Y").to_euler(); sc.render.filepath = f"{folder}/_c.exr"; bpy.ops.render.render(write_still=True); img = bpy.data.images.load(f"{folder}/_c.exr", check_existing=False); px = np.array(img.pixels[:], np.float32).reshape(SIZE, SIZE, 4); bpy.data.images.remove(img); made.append(px)
    cover = made[0][..., 3]; lit = [np.clip(px[..., :3].mean(-1) / np.maximum(cover, .02), 0, .36) / .36 for px in made]; r, c = divmod(n, COLS); s = (slice(r * SIZE, (r + 1) * SIZE), slice(c * SIZE, (c + 1) * SIZE))
    # Nothing touches the border of its field
    y, x = np.mgrid[-1:1:SIZE * 1j, -1:1:SIZE * 1j]; cover = cover * np.clip((1 - np.maximum(np.abs(x), np.abs(y))) * 9, 0, 1); a[s] = np.stack(lit[:3], -1); b[s] = np.stack([lit[3], lit[4], cover], -1)
    print("LOOK", n, float(cover.mean()), [round(float(l[cover > .5].mean()), 2) for l in lit], flush=True)
os.remove(f"{folder}/_c.exr")
for title, px in (("a", a), ("b", b)):
    img = bpy.data.images.new(title, SIZE * COLS, SIZE * ROWS, is_data=True); img.pixels.foreach_set(np.concatenate([px, np.ones(px.shape[:2] + (1,), np.float32)], -1).ravel()); img.filepath_raw = f"{folder}/cloud-{title}.png"; img.file_format = "PNG"; img.save()
