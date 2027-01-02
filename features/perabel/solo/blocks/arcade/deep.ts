import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weldApart } from "@/features/perabel/games/table/stage/weld";
import { abyss } from "@/features/perabel/solo/blocks/arcade/abyss";
import { body, dent, fin, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { furnish } from "@/features/perabel/solo/blocks/arcade/reef";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const BED = -13.6;
const WATER = 0x0d5f7e;
/** Bright nets that the waves far above throw on everything that lies below. */
const net = /* glsl */ `
float lace(vec2 p, float t) { return 1.0 - abs(noise3(vec3(p, t)) * 2.0 - 1.0); }
float netAt(vec3 here, float t) { vec2 p = here.xz + here.y * vec2(0.3, 0.2); p += vec2(noise3(vec3(p * 0.12, t * 0.3)), noise3(vec3(p * 0.12 + 7.0, t * 0.3))) * 3.0; return pow(lace(p * 0.24, t * 0.5), 7.0) * 1.3 + pow(lace(p * 0.5 + 4.0, t * 0.7), 9.0) * 0.8; }`;

/** The floor of a warm sea: a reef, weed that sways, shoals of fish, jellyfish, and the ribs of an old ship. */
export function createDeep(scene: THREE.Scene, detailed: boolean) {
  const stuff = createStuff(detailed), deep = group(scene, [0, 0, 0]), time = { value: 0 }, random = seeded(27);
  const high = (x: number, z: number) => BED + (Math.sin(x * .09 + 1) * Math.sin(z * .07) * 1.8 + Math.sin(x * .21 + z * .16) * .5) * Math.min(1, Math.max(0, Math.hypot(x, z) - 14) / 24) + Math.max(0, -z - 45) * .05;
  // Sand with ripples
  const ground = new THREE.PlaneGeometry(320, 240, 120, 90).rotateX(-Math.PI / 2).translate(0, 0, -50), lie = ground.getAttribute("position");
  for (let i = 0; i < lie.count; i++) lie.setY(i, high(lie.getX(i), lie.getZ(i)));
  ground.computeVertexNormals();
  const ripples = picture(512, 512, c => {
    c.fillStyle = "#e3d2a4"; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (const [off, color] of [[0, "#b7a47999"], [12, "#fff3cf99"]] as const) { c.strokeStyle = color; c.lineWidth = 8; c.beginPath(); for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + off + Math.sin(x / 512 * Math.PI * 6 + y) * 6); c.stroke(); }
    for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? "#ffffff30" : "#8a744a30"; c.fillRect(random() * 512, random() * 512, 2, 2); }
  });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  ripples.repeat.set(20, 15);
  put(deep, ground, stuff("sand", 0xffffff, .95, { map: ripples }, { fine: .45, depth: .7 })).userData.moves = true;
  const rock = stuff("rock", 0x8a9896, .95, {}, { fine: .8 }), corals = [0xff6f7d, 0xff9a4d, 0xb565ff, 0xffd25c, 0xff5fae, 0x5fd6c0].map(color => stuff("plaster", color, .75, {}, { fine: 3, depth: 1.4, scatter: color }));
  const pale = corals.map(each => { const made = each.clone() as THREE.MeshStandardMaterial; made.color.lerp(new THREE.Color(0xffffff), .55); return made; });
  const boulder = (at: Place3, size: number, wide = 1.4, fine = 14) => {
    const made = dent(lump(size, fine), spot => { const [x, y, z] = [spot.x / size, spot.y / size, spot.z / size]; return 1 + .2 * Math.sin(x * 3 + at[0]) * Math.sin(y * 4 + 1) + .1 * Math.sin(z * 6 + x * 4 + at[0]) + .045 * Math.sin(x * 13 + at[0]) * Math.sin(y * 11) * Math.sin(z * 12) - .05 * Math.abs(Math.sin(y * 7 + x * 2)); }).scale(wide, .8, 1);
    put(deep, made, rock, at);
  };
  /** Three kinds of coral: branches, heads with furrows, and tubes. */
  const coral = (kind: number, at: Place3, size: number, made: THREE.Material, far = false) => {
    const root = group(deep, at, random() * 6), tip = pale[corals.indexOf(made)];
    if (kind === 0) {
      const grow = (from: THREE.Vector3, way: THREE.Vector3, long: number, left: number) => {
        const to = from.clone().addScaledVector(way, long);
        put(root, stem([[from.x, from.y, from.z], [(from.x + to.x) / 2 + .1 * long, (from.y + to.y) / 2, (from.z + to.z) / 2], [to.x, to.y, to.z]], (t, a) => long * (.15 - t * .045) * (1 + .09 * Math.sin(a * 5 + t * 14)), far ? 5 : 14, far ? 7 : 12), made);
        if (!left) { put(root, dent(lump(long * .17, far ? 2 : 3), at => 1 + .12 * Math.sin(at.x * 40 / long) * Math.sin(at.y * 37 / long)), tip, [to.x, to.y, to.z]); return; }
        for (let i = 0; i < 3; i++) grow(to, way.clone().add(new THREE.Vector3(Math.cos(i * 2.1 + left) * .7, .3, Math.sin(i * 2.1 + left) * .7)).normalize(), long * .72, left - 1);
      };
      grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), size * .42, detailed ? 2 : 1);
    } else if (kind === 1) {
      // Winding furrows, like a brain
      const head = dent(new THREE.SphereGeometry(size * .62, far ? 30 : size > 2.6 ? 84 : 48, far ? 18 : size > 2.6 ? 56 : 32), at => { const [x, y, z] = [at.x / size, at.y / size, at.z / size]; const bend = Math.sin(x * 7 + Math.sin(z * 6) * 1.6) + Math.sin(y * 8 + Math.sin(x * 5) * 1.8) + Math.sin(z * 7 + Math.sin(y * 7) * 1.4); return 1 + .05 * Math.sin(x * 3 + 1) + .035 * Math.tanh(Math.sin(bend * 5.5) * 2.2); }).scale(1, .76, 1);
      put(root, head, made, [0, size * .2, 0]);
    } else for (let i = 0; i < 7; i++) {
      const tall = size * (.5 + random() * .7), r = size * .13, tubeOf = lathe([[r * .7, 0], [r * .95, tall * .3], [r, tall * .6], [r * 1.12, tall * .92], [r * 1.32, tall], [r * 1.2, tall * 1.02], [r * .95, tall * .95], [r * .6, tall * .5], [0, tall * .4]], far ? 14 : 27);
      put(root, dent(tubeOf, at => 1 + .05 * Math.sin(Math.atan2(at.z, at.x) * 9 + at.y * 2 / size)), made, [Math.cos(i * 2.4) * size * .3, 0, Math.sin(i * 2.4) * size * .3], { x: (random() - .5) * .3, z: (random() - .5) * .3 });
    }
  };
  for (const [x, z, size] of [[-25, -16, 5], [-33, -10, 6.5], [28, -18, 6], [36, -9, 5], [-14, -44, 6], [17, -50, 7.5], [-52, -44, 12], [56, -50, 13]]) {
    boulder([x, high(x, z) + size * .2, z], size);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = size * (i % 2 ? 1.15 : .55), cx = x + Math.cos(a) * r * 1.3, cz = z + Math.sin(a) * r; coral(i % 3, [cx, i % 2 ? high(cx, cz) : high(x, z) + size * .85, cz], size * (.42 + random() * .3), corals[Math.floor(random() * 6)]); }
  }
  for (const [kind, x, z, size, tone] of [[1, -17, -4, 3, 3], [2, 17.5, -5, 3.4, 2], [0, -20.5, 0, 3.6, 0], [0, 21, 1, 3.4, 4]]) coral(kind, [x, high(x, z), z], size, corals[tone]);
  // Ribs of a ship, a mast, a jar and a chest of gold
  const old = stuff("wood", 0x86694a, .95, { side: THREE.DoubleSide }, { depth: 2.2 }), brass = stuff("metal", 0xe0ac4d, .35, { metalness: .9, emissive: 0x3a2404 }), clay = stuff("stone", 0xb0714c, .9, {}, { depth: 1.4 }), ship = group(deep, [-6, BED + 1, -66], .75);
  for (let i = 0; i < 9; i++) { const wide = 13 - Math.abs(i - 4) * 1.6, tall = 20 - i % 3 * 5; for (const s of [-1, 1]) put(ship, tube([[(i - 4) * 7, 0, 0], [(i - 4) * 7, 3, s * wide * .8], [(i - 4) * 7, tall, s * wide]], .8), old); }
  // What is left of the planks on its far side
  for (let k = 0; k < 7; k++) { const from = -31 + (k * 5) % 9, long = 60 - (k * 7) % 5 * 5 - k * 2, up = 3.4 + k * 2.1; put(ship, dent(new THREE.BoxGeometry(long, 1.85, .5, 24, 1, 1), at => 1 + .03 * Math.sin(at.x * .9 + k)), old, [from + long / 2, up, -9.6 - Math.min(3, k * .55)], { x: -.1 }); }
  put(ship, box(66, 1.6, 2), old, [0, 0, 0]);
  put(ship, rod(1, 42, .7, 14), old, [8, 17, 0], { z: -.42 });
  put(ship, rod(.5, 22, .4, 12), old, [13, 28, 0], { x: 1.2 });
  const chest = group(deep, [13.5, BED, -9], -.5);
  shade(chest, 0, .15, 0, 10, 8, .6);
  put(chest, box(5, 2.6, 3.4), old, [0, 1.2, 0]);
  const lid = group(chest, [0, 2.5, -1.7]);
  lid.rotation.x = -1.15;
  put(lid, new THREE.CylinderGeometry(1.7, 1.7, 5, 30, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), old, [0, 0, 1.7]);
  for (const x of [-2, 0, 2]) put(lid, new THREE.CylinderGeometry(1.78, 1.78, .4, 30, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), brass, [x, 0, 1.7]);
  put(chest, slab(1, .3, 1.1, .1, .05), brass, [0, 2.4, 1.8]);
  for (const x of [-2, 2]) put(chest, box(.4, 2.7, 3.5), brass, [x, 1.2, 0]);
  for (let i = 0; i < 46; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 4.2, 2.5 + random() * .7, (random() - .5) * 2.6], { x: random() * 1.2, z: random() * 1.2 });
  for (let i = 0; i < 7; i++) put(chest, rod(.36, .1, .36, 14), brass, [(random() - .5) * 7, .1, 2.4 + random() * 2]);
  put(deep, lathe([[0, 0], [.8, 0], [1.9, 1.8], [2, 3.2], [1, 4.8], [.7, 5.6], [1, 6]], 28), clay, [-13.5, BED + 1.2, -10], { z: 1.25, y: .5 });

  // Weed: blades that bend more the higher they are
  const sway = (material: THREE.Material, strength: number) => {
    const key = `sway ${strength}`;
    material.userData.own = true;
    material.onBeforeCompile = shader => {
      shader.uniforms.time = time;
      shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `vec3 transformed = position; vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float lean = position.y * position.y * ${strength.toFixed(4)}; transformed.x += (sin(time * 0.9 + root.x * 0.3 - position.y * 0.5) + 0.4) * lean; transformed.z += cos(time * 0.7 + root.z * 0.4 - position.y * 0.6) * lean * 0.6;`);
    };
    material.customProgramCacheKey = () => key;
    return material;
  };
  const veins = picture(64, 256, c => { const across = c.createLinearGradient(0, 0, 64, 0); across.addColorStop(0, "#a8b48c"); across.addColorStop(.42, "#ffffff"); across.addColorStop(.5, "#c9d49a"); across.addColorStop(.58, "#ffffff"); across.addColorStop(1, "#a8b48c"); c.fillStyle = across; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? "#2f401a22" : "#fff8d833"; c.fillRect(random() * 64, random() * 256, 1 + random() * 2, 4 + random() * 22); } });
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), at = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  for (const [color, many, long, wide, strength] of [[0x2c9a5e, 170, 7, .55, .014], [0x9a8a2e, 80, 15, .9, .006], [0x54c088, 240, 2.6, .28, .03]] as const) {
    const blade = new THREE.PlaneGeometry(1, long, 4, 22).translate(0, long / 2, 0), p = blade.getAttribute("position");
    // A rib in the middle, edges that ripple, and a point at the top
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / long, u = p.getX(i) * 2, half = wide / 2 * Math.min(1, .35 + t * 2.4) * Math.sqrt(Math.max(0, 1 - t ** 3)); p.setX(i, u * half + Math.sin(t * 9) * wide * .22); p.setZ(i, Math.abs(u) * half * .4 + Math.sin(t * 34 + u * 1.5) * wide * .16 * Math.abs(u)); }
    blade.computeVertexNormals();
    const weed = new THREE.InstancedMesh(blade, sway(new THREE.MeshStandardMaterial({ color, roughness: .55, side: THREE.DoubleSide, map: veins, emissive: color, emissiveIntensity: .12 }), strength), many);
    for (let i = 0; i < many; i++) {
      const patch = i % 9, x = (patch % 2 ? 1 : -1) * (15 + patch * 5.4) + (random() - .5) * 8, z = (patch < 3 ? -4 : -14 - patch * 5) + (random() - .5) * 9;
      weed.setMatrixAt(i, matrix.compose(at.set(x, high(x, z) - .1, z), turn.setFromAxisAngle(axis, random() * 6), size.setScalar(.6 + random() * .7)));
    }
    weed.frustumCulled = false;
    weed.userData.moves = true;
    deep.add(weed);
  }
  // Fish. One drawing for each kind; their tails beat in the shader.
  const flesh = body([[1.32, -.03, 0, 0, 0], [1.24, -.02, .09, .08, .06], [1, 0, .27, .25, .15], [.62, .02, .46, .43, .23], [.15, .03, .58, .55, .26], [-.35, .03, .52, .5, .21], [-.8, .02, .31, .31, .12], [-1.08, .01, .17, .18, .06], [-1.2, 0, .15, .16, .03], [-1.24, 0, 0, 0, 0]], 20, 12);
  const web = (rows: Parameters<typeof fin>[0]) => { const made = fin(rows, 3, 6), uv = made.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, .97, uv.getX(i)); return made; };
  const fish = join([flesh, web([[-1.12, .1, 0, -1.3, -.02, 0, .08], [-1.32, .42, 0, -1.7, .26, 0, .05], [-1.6, .72, 0, -1.86, .7, 0, .02]]), web([[-1.12, -.1, 0, -1.3, .02, 0, .08], [-1.32, -.42, 0, -1.7, -.26, 0, .05], [-1.6, -.72, 0, -1.86, -.7, 0, .02]]),
    web([[.5, .46, 0, -.75, .3, 0, .07], [.22, .78, 0, -.82, .56, 0, .04], [-.1, .92, 0, -.9, .74, 0, .02]]), web([[-.05, -.5, 0, -.72, -.3, 0, .06], [-.3, -.76, 0, -.86, -.56, 0, .02]]),
    ...[-1, 1].map(s => web([[.42, -.08, s * .2, .3, -.24, s * .2, .05], [.2, -.1, s * .44, 0, -.34, s * .42, .03], [-.02, -.14, s * .6, -.12, -.3, s * .56, .01]]))]);
  /** Along x from the nose to the tail; from below, around the back, to below again. */
  const coat = (color: number, stripe: string, kind: number) => picture(512, 256, c => {
    const tone = new THREE.Color(color), css = (light: number) => `#${tone.clone().multiplyScalar(light).getHexString()}`, round = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, light] of [[0, 1], [.25, 1.25], [.5, 1], [.75, .62], [1, 1]] as const) round.addColorStop(at, css(light));
    c.fillStyle = round; c.fillRect(0, 0, 512, 256);
    c.fillStyle = stripe;
    if (kind === 1) { c.beginPath(); c.moveTo(60, 128); c.quadraticCurveTo(280, 84, 480, 116); c.lineTo(480, 140); c.quadraticCurveTo(280, 160, 60, 128); c.fill(); for (const y of [0, 236]) c.fillRect(120, y, 330, 20); }
    else for (const [x, w] of kind === 0 ? [[118, 34], [260, 42], [420, 24]] : kind === 2 ? [[92, 26], [196, 34], [310, 34], [410, 24]] : [[300, 14]]) { c.fillStyle = kind === 0 ? "#1a1410" : stripe; c.beginPath(); c.ellipse(x + w / 2, 128, w / 2 + (kind === 0 ? 7 : 0), 190, 0, 0, 7); c.fill(); c.fillStyle = stripe; c.beginPath(); c.ellipse(x + w / 2, 128, w / 2, 190, 0, 0, 7); c.fill(); }
    // Scales, the cover of the gills, and an eye on each side
    c.lineWidth = 1.4;
    for (let x = 100, k = 0; x < 470; x += 9, k++) for (let y = k % 2 * 6; y < 256; y += 12) { c.strokeStyle = (x + y) % 5 ? "#ffffff2e" : "#0000002a"; c.beginPath(); c.arc(x, y, 6, -1.4, 1.4); c.stroke(); }
    for (const y of [0, 128, 256]) {
      c.strokeStyle = "#00000055"; c.lineWidth = 3; c.beginPath(); c.arc(70, y, 38, -.9, .9); c.stroke();
      for (const [r, ink] of [[13, "#f6f0dc"], [9, "#0c0d12"], [3, "#ffffff"]] as const) { c.fillStyle = ink; c.beginPath(); c.ellipse(r === 3 ? 60 : 56, y - 14 * (y === 128 ? 1 : -1) - (r === 3 ? 3 : 0), r * .8, r, 0, 0, 7); c.fill(); }
    }
    c.fillStyle = css(.8); c.fillRect(478, 0, 34, 256);
    c.strokeStyle = "#ffffff55"; for (let y = 0; y < 256; y += 10) { c.beginPath(); c.moveTo(478, y); c.lineTo(512, y); c.stroke(); }
  });
  const shoals = ([[0xff5a12, "#fff", 22, .8, [-30, -1, -26], 11], [0x3fb4ff, "#ffe45c", 40, .55, [30, 7, -34], 15], [0xffb02a, "#1f2a4a", 14, 1.15, [4, 15, -42], 24], [0xb9d6e6, "#fff", 60, .5, [-24, 16, -60], 26]] as const).map(([color, stripe, count, scale, middle, wide], i) => {
    const map = coat(color, stripe, i), skin = new THREE.MeshStandardMaterial({ roughness: .32, metalness: .15, side: THREE.DoubleSide, map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3 });
    skin.userData.own = true;
    skin.onBeforeCompile = shader => { shader.uniforms.time = time; shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position; transformed.z += sin(time * 9.0 + position.x * 2.2 + instanceMatrix[3].x) * 0.14 * smoothstep(0.9, -1.6, position.x);"); };
    skin.customProgramCacheKey = () => "fish";
    const mesh = new THREE.InstancedMesh(fish, skin, count);
    mesh.frustumCulled = false;
    mesh.userData.moves = true;
    deep.add(mesh);
    return { mesh, scale, middle, wide, pace: (.13 + i * .03) * (i % 2 ? -1 : 1), own: Array.from({ length: count }, () => [random() * .9, (random() - .5) * 5, (random() - .5) * 6, random() * 6] as const) };
  });
  // Jellyfish: a bell that beats, and threads behind it
  const glass = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: .2, transparent: true, opacity: .5, emissive: color, emissiveIntensity: .7, side: THREE.DoubleSide, depthWrite: false });
  const jellies = ([[-23, 9, -20, 1.9, 0xff8fd2], [26, 12, -24, 1.6, 0x9ab0ff], [-36, 17, -44, 3, 0x7ff0e2], [40, 1, -40, 2.4, 0xffc0a0]] as const).map(([x, y, z, big, color], i) => {
    const jelly = group(deep, [x, y, z]), clear = glass(color), bell = put(jelly, dent(lathe([[0, 1], [.3, .97], [.62, .82], [.86, .52], [.98, .2], [1, .04], [.93, .02], [.86, .18], [.7, .46], [.4, .7], [0, .78]], 64), at => 1 + (at.y < .3 ? .035 : .012) * Math.cos(Math.atan2(at.z, at.x) * 16)), clear);
    // Four rings inside the bell, frilled arms in the middle and fine threads around them
    for (let k = 0; k < 4; k++) put(jelly, new THREE.TorusGeometry(.17, .05, 8, 24).rotateX(Math.PI / 2), clear, [Math.cos(k * 1.57) * .28, .72, Math.sin(k * 1.57) * .28]);
    for (let k = 0; k < 5; k++) { const a = k * 1.257; put(jelly, stem([[Math.cos(a) * .18, .6, Math.sin(a) * .18], [Math.cos(a + .4) * .26, -.4, Math.sin(a + .4) * .26], [Math.cos(a + 1) * .2, -1.4, Math.sin(a + 1) * .24], [Math.cos(a + 1.6) * .34, -2.4, Math.sin(a + 1.6) * .3]], (t, b) => (.02 + .15 * (1 - t) * Math.abs(Math.cos(b))) * (1 + .35 * Math.sin(t * 60)), 70, 8), clear); }
    for (let k = 0; k < 18; k++) { const a = k * .349, long = 2.4 + k * 7 % 5 * .4; put(jelly, stem([[Math.cos(a) * .92, .06, Math.sin(a) * .92], [Math.cos(a + .1) * .8, -long * .33, Math.sin(a + .1) * .84], [Math.cos(a + .35) * .92, -long * .66, Math.sin(a + .35) * .84], [Math.cos(a + .2) * .7, -long, Math.sin(a + .2) * .7]], t => .016 * (1.2 - t), 18, 5), clear); }
    jelly.scale.setScalar(big);
    jelly.userData.moves = true;
    return { jelly, bell, y, i };
  });
  const { swim } = furnish({ deep, stuff, random, high, sway, detailed, rock, corals });
  const around = abyss({ deep, detailed, stuff, random, high, sway, rock, corals, boulder, coral });
  // Bubbles rise in threads
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xe8ffff, roughness: .05, transparent: true, opacity: .42, clearcoat: 1, depthWrite: false }), 70);
  bubbles.frustumCulled = false;
  bubbles.userData.moves = true;
  deep.add(bubbles);
  // Light nets on the sand, and the bright skin of the water far above
  const lit = ground.clone().translate(0, .06, 0);
  const nets = put(deep, lit, new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: "varying vec3 here; void main() { vec4 p = modelMatrix * vec4(position, 1.0); here = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform float time; varying vec3 here; ${noise} ${net} void main() { gl_FragColor = vec4(vec3(0.6, 1.0, 0.92) * netAt(here, time) * 0.12 * smoothstep(90.0, 10.0, length(here.xz)), 1.0); }` }));
  nets.userData.moves = nets.userData.unlit = true;
  const water = put(deep, new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ uniforms: { time }, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec3 way; ${noise} ${net} void main() {
      vec3 w = normalize(way); float up = w.y;
      vec3 color = mix(vec3(0.004, 0.06, 0.12), vec3(0.03, 0.3, 0.4), smoothstep(-0.12, 0.3, up)); color = mix(color, vec3(0.25, 0.8, 0.85), smoothstep(0.25, 0.85, up));
      if (up > 0.12) { vec2 p = w.xz / up * 16.0; color += vec3(0.5, 0.9, 0.85) * netAt(vec3(p.x, 0.0, p.y), time) * smoothstep(0.12, 0.6, up) * 0.7; }
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  water.userData.moves = true;
  weldApart(deep);
  deep.traverse(object => { object.castShadow = false; });

  scene.add(new THREE.HemisphereLight(0x9af0f2, 0x2a5a66, 1.25));
  const above = new THREE.DirectionalLight(0xc8fff4, 1.5);
  above.position.set(-14, 60, 18);
  scene.add(above);
  scene.fog = new THREE.Fog(WATER, 60, 320);
  scene.background = new THREE.Color(WATER);
  function step(seconds: number) {
    time.value = seconds;
    for (const { mesh, scale, middle, wide, pace, own } of shoals) {
      own.forEach(([late, dy, dr, phase], i) => {
        const a = seconds * pace + late * 1.6 + phase * .12, r = wide + dr, way = Math.sign(pace);
        at.set(middle[0] + Math.cos(a) * r, middle[1] + dy + Math.sin(seconds * .7 + phase) * .8, middle[2] + Math.sin(a) * r * .45);
        turn.setFromAxisAngle(axis, Math.atan2(-Math.cos(a) * .45 * way, -Math.sin(a) * way));
        mesh.setMatrixAt(i, matrix.compose(at, turn, size.setScalar(scale * (.8 + phase * .06))));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const { jelly, bell, y, i } of jellies) {
      const beat = Math.sin(seconds * 1.5 + i * 2);
      bell.scale.set(1 + beat * .1, 1 - beat * .16, 1 + beat * .1);
      jelly.position.y = y + Math.sin(seconds * .24 + i) * 3 + beat * .15;
      jelly.rotation.z = Math.sin(seconds * .3 + i * 2) * .16;
    }
    swim(seconds);
    around.swim(seconds);
    turn.identity();
    for (let i = 0; i < 70; i++) {
      const line = i % 5, rise = (seconds * (.1 + line * .012) + i / 14) % 1, x = [-21, 24, 13.5, -34, 34][line], z = [-12, -13, -9, -28, -30][line];
      bubbles.setMatrixAt(i, matrix.compose(at.set(x + Math.sin(seconds * 2 + i * 1.7) * .5 + Math.sin(i * 9) * .4, BED + rise * 40, z + Math.cos(seconds * 1.7 + i) * .5), turn, size.setScalar((.08 + i % 4 * .06) * (1 + rise))));
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  step(4.2);
  return {
    step, flows: true,
    air: {
      // Shafts of light sink slanting through the water.
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec2 at = here.xz + here.y * vec2(0.34, 0.16);
          float shaft = smoothstep(0.5, 0.78, noise3(vec3(at * 0.11, time * 0.12)) * 0.65 + noise3(vec3(at * 0.33 + 5.0, time * 0.2)) * 0.35);
          return vec3(0.4, 0.95, 0.88) * (0.05 + shaft) * smoothstep(-15.0, 26.0, here.y) * smoothstep(2.0, -14.0, here.z);
        }`,
      uniforms: {},
    },
  };
}
