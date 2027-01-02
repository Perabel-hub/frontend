import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { type Sky } from "@/features/perabel/games/table/stage/effects/sky";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";
import { weldApart } from "@/features/perabel/games/table/stage/weld";
import { cabin } from "@/features/perabel/solo/blocks/arcade/cabin";
import { dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { bough } from "@/features/perabel/solo/blocks/arcade/props";
import { livingRoom } from "@/features/perabel/solo/blocks/arcade/living-room";
import { openView } from "@/features/perabel/solo/blocks/arcade/panorama";
import { createStuff } from "@/features/perabel/solo/blocks/arcade/stuff";

export const HEARTH = -13.8;
const BACK = -40, SIDE = 84, HIGH = 46, FRONT = 60;
const evening: Sky = { high: 0x1c2f63, low: 0xb58fb4, hill: 0x33456b, ground: 0xb7c6e2, sun: { color: 0xffc9a0, strength: 8, at: [.5, .1, -.8], size: .03 }, clouds: .5, stars: true, strength: .8 };

/** A house of logs in the mountains: a fire that burns, a tree with lights, and snow that falls behind a wide window. */
export function createLodge(scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer) {
  const stuff = createStuff(detailed), house = group(scene, [0, 0, 0]), random = seeded(29), time = { value: 0 }, sky = openView(renderer, "lodge", evening);
  scene.background = sky.texture;
  const log = stuff("wood", 0x8a5a36, .8, {}, { depth: 2.2, fine: .6 }), post = stuff("wood", 0x5f3b22, .75, {}, { depth: 2, upright: true }), stone = [0x8c8781, 0x77736f, 0x9d968c].map(color => stuff("rock", color, .9, {}, { fine: 1.1, depth: 1.2 })), brass = stuff("metal", 0xd8a24c, .3, { metalness: .9 }), iron = stuff("metal", 0x2c2b2e, .6, { metalness: .6 }), green = stuff("cloth", 0x2f6d4c, .9, {}, { depth: 1.8 }), red = stuff("cloth", 0xb3262d, .9, {}, { depth: 1.8 }), snow = stuff("snow", 0xeef4ff, .9, {}, { fine: .5, scatter: 0x9fc4ff }), needle = [0x2c6b3f, 0x3c7f45, 0x235a38].map(color => stuff("plain", color, .7, { side: THREE.DoubleSide }, { depth: .3 })), white = stuff("plain", 0xeef4ff, .8, { side: THREE.DoubleSide }), rind = stuff("bark", 0x7a573d, .95, {}, { fine: 1.1 }), wool = stuff("cloth", 0xeadfcb, .98, {}, { fine: .7, depth: 2.6 });
  const length = FRONT - BACK, middle = (FRONT + BACK) / 2, floor = planks(["#8d5f3a", "#7d5231", "#996842", "#865a37"], "#3b2413", 12, 2, 1);
  floor.repeat.set(2.8, 1.8);
  put(house, new THREE.PlaneGeometry(SIDE * 2, length).rotateX(-Math.PI / 2), stuff("wood", 0xffffff, .5, { map: floor }, { mirror: .3, depth: 1 }), [0, HEARTH, middle]).userData.moves = true;
  // Walls of logs. The window takes the middle of the back wall.
  const L = -30, R = 16, SILL = -5, HEAD = 24;
  for (let y = HEARTH + 1.6, i = 0; y < HIGH + HEARTH; y += 3.1, i++) {
    const long = (from: number, to: number, z: number) => put(house, rod(1.7, to - from, 1.7, 16), log, [(from + to) / 2, y, z], { z: Math.PI / 2 });
    if (y > SILL && y < HEAD) { long(-SIDE, L, BACK); long(R, SIDE, BACK); } else long(-SIDE, SIDE, BACK);
    for (const side of [-1, 1]) put(house, rod(1.7, length, 1.7, 14), log, [side * SIDE, y, middle], { x: Math.PI / 2 });
  }
  put(house, new THREE.PlaneGeometry(SIDE * 2, HIGH), log, [0, HEARTH + HIGH / 2, FRONT], { y: Math.PI });
  put(house, new THREE.PlaneGeometry(SIDE * 2, length), stuff("wood", 0x6b4429, .85), [0, HEARTH + HIGH, middle], { x: Math.PI / 2 });
  for (let i = 0; i < 5; i++) put(house, rod(1.5, SIDE * 2, 1.5, 14), post, [0, HEARTH + HIGH - 2, BACK + 10 + i * 20], { z: Math.PI / 2 });
  for (const x of [L, (L + R) / 2, R]) put(house, box(1.6, HEAD - SILL + 2, 3.4), post, [x, (HEAD + SILL) / 2, BACK + .4]);
  for (const y of [SILL, (HEAD + SILL) / 2 + 3, HEAD]) put(house, box(R - L + 3, y === SILL ? 1.8 : 1.4, y === SILL ? 6 : 3), post, [(L + R) / 2, y, BACK + 1]);
  for (let i = 0; i < 9; i++) put(house, new THREE.SphereGeometry(1, 16, 10).scale(3 + i % 3, .7 + i % 2 * .3, 1.2), snow, [L + 3 + i * 5, SILL + 1, BACK - 1.6]);
  const frost = put(house, new THREE.PlaneGeometry(R - L, HEAD - SILL), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(512, 320, c => {
    for (const [x, y] of [[0, 0], [512, 0], [0, 320], [512, 320], [256, 320], [256, 0]]) for (let i = 0; i < 40; i++) { const a = Math.atan2(160 - y, 256 - x) + (random() - .5) * 2.6, r = 30 + random() * 80; c.strokeStyle = `rgba(230,242,255,${.1 + random() * .25})`; c.lineWidth = 1 + random() * 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * r * .5 + 6, y + Math.sin(a) * r * .5, x + Math.cos(a + .2) * r, y + Math.sin(a + .2) * r); c.stroke(); }
  }) }), [(L + R) / 2, (HEAD + SILL) / 2, BACK - .6]);
  frost.userData.moves = frost.userData.unlit = true;
  // Mountains and firs outside in the snow
  put(house, new THREE.PlaneGeometry(700, 360).rotateX(-Math.PI / 2), snow, [0, HEARTH - 6, BACK - 182]);
  const peak = stuff("stone", 0xffffff, .95, { vertexColors: true }, { fine: .1, depth: 1.4 });
  for (const [x, z, w, h] of [[-110, -250, 130, 84], [20, -290, 170, 112], [150, -260, 130, 76]]) {
    const made = new THREE.ConeGeometry(w * .72, h, 90, 40), at = made.getAttribute("position"), tint = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), rough = Math.sin(a * 7 + x) * .13 + Math.sin(a * 17 + py * .09) * .07 + Math.sin(a * 31 - py * .2) * .035, k = 1 + rough; at.setXYZ(i, px * k, py * (1 - .06 * Math.sin(a * 5)), pz * k); const bare = Math.sin(a * 23 + py * .31) + rough * 7 > .75 ? 1 : 0; tint.set(bare ? [.27, .3, .4] : [.84, .9, 1], i * 3); }
    made.setAttribute("color", new THREE.BufferAttribute(tint, 3)); made.computeVertexNormals();
    put(house, made, peak, [x, HEARTH + h / 2 - 10, z]).userData.moves = true;
  }
  const full = [0, 1, 2, 3].map(i => bough(1, { twigs: detailed ? 6 : 4, needles: detailed ? 26 : 16, seed: i + 1, length: .11 + i * .03 })), sparse = [0, 1].map(i => bough(1, { twigs: 4, needles: 11, seed: i + 9, length: .2, thick: .02 }));
  const fir = (x: number, y: number, z: number, size: number, white_: boolean) => {
    const tree = group(house, [x, y, z], x), shapes = white_ ? sparse : full;
    put(tree, stem([[0, 0, 0], [size * .008, size * .5, 0], [0, size * 1.08, 0]], t => size * (.036 * (1 - t) + .004), 24, 12), rind);
    // Boughs in a spiral, long ones below that hang and short ones on top that rise
    const many = white_ ? 64 : 132;
    for (let i = 0; i < many; i++) {
      const t = i / many, up = 1 - (1 - t) ** 1.25, long = size * (.4 * (1 - up) + .045);
      put(tree, shapes[Math.min(shapes.length - 1, Math.floor(up * shapes.length))], white_ && i % 3 === 0 ? white : needle[i % 3], [0, size * (.15 + up * .9), 0], { y: i * 2.4, x: .22 - up * .75 }).scale.setScalar(long);
    }
    return tree;
  };
  for (const [x, z, s] of [[-38, -66, 26], [-24, -92, 32], [2, -104, 30], [18, -74, 25], [34, -96, 34], [-60, -100, 36]]) fir(x, HEARTH - 6, z, s, true);

  // The fire at the right
  const hearth = group(house, [34, HEARTH, -28], -.42);
  for (let y = 0; y < 13; y++) for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 3 + (y % 2) * .7, high = y * 2.5 + 1.2;
    if (high < 13 && Math.abs(x) < 6.6) continue;
    // Field stones: no two alike, with rounded corners
    put(hearth, dent(lump(1, 8), at => { const w = Math.max(Math.abs(at.x), Math.abs(at.y), Math.abs(at.z)); return (.62 + .38 / w) * (1 + .05 * Math.sin(at.x * 5 + i * 3) * Math.sin(at.y * 4 + y * 2) + .03 * Math.sin(at.z * 11 + i)); }).scale(1.74 + random() * .14, 1.44, 3.5), stone[(i * 5 + y * 3) % 3], [x + (random() - .5) * .2, high, (random() - .5) * .5]);
  }
  put(hearth, box(26, 1.8, 10), post, [0, 16.4, .6]);
  put(hearth, slab(26, 11, 1.1, .5, .3), stone[1], [0, .9, 2]);
  const mortar = stuff("plaster", 0x6b625a, 1);
  put(hearth, box(24, 32, 4), mortar, [0, 27.5, -.6]);
  for (const s of [-1, 1]) put(hearth, box(5, 13, 4), mortar, [s * 9.6, 6, -.6]);
  put(hearth, box(14, 13, .5), iron, [0, 6.6, -2.8]);
  for (const [x, r, y] of [[-1.6, .3, 1.8], [1.8, -.35, 1.9], [0, .06, 3.2]]) put(hearth, stem([[0, -4, 0], [.2, 0, .1], [0, 4, 0]], (t, a) => .92 * (1 + .06 * Math.sin(a * 4 + t * 5)), 14, 16), rind, [x * .3, y, .6], { z: Math.PI / 2, y: r });
  const flames = [0, 1, 2].map(i => {
    const flame = put(hearth, new THREE.PlaneGeometry(11, 10.5).translate(0, 5.2, 0), new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float time; varying vec2 at; ${noise} void main() {
        vec2 p = vec2((at.x - 0.5) * 2.0, at.y); float t = time * 1.5 + ${(i * 7.3).toFixed(1)};
        p.x += (noise3(vec3(p.x * 2.0, p.y * 3.0 - t, t * 0.3)) - 0.5) * 0.7 * p.y;
        float tongue = fbm3(vec3(p.x * 3.2, p.y * 2.2 - t * 1.1, t * 0.4)), body = 1.0 - smoothstep(0.1, 0.95, abs(p.x)); float heat = body * (1.25 - p.y * 1.3) + (tongue - 0.5) * 1.5 - 0.12;
        vec3 color = mix(vec3(1.4, 0.18, 0.02), vec3(2.0, 0.85, 0.14), smoothstep(0.15, 0.5, heat)); color = mix(color, vec3(2.6, 2.0, 0.9), smoothstep(0.55, 0.95, heat));
        gl_FragColor = vec4(color * 0.6 * smoothstep(0.05, 0.35, heat) * ${(1 - i * .24).toFixed(2)}, 1.0); }` }), [(i - 1) * .7, 1.8, .4 + i * .5], { y: (i - 1) * .12 });
    flame.userData.moves = flame.userData.unlit = true;
    return flame;
  });
  const embers = stuff("stone", 0x3a1408, .9, { emissive: 0xff4a12, emissiveIntensity: 1.5 });
  for (let i = 0; i < 22; i++) put(hearth, new THREE.IcosahedronGeometry(.3 + random() * .35, 0), embers, [(random() - .5) * 9, 1.1, (random() - .3) * 3]);
  // Stockings, a clock and candles on the mantel
  for (let i = 0; i < 4; i++) {
    const sock = group(hearth, [-8.4 + i * 5.6, 15.4, 6]), made = i % 2 ? green : red;
    put(sock, stem([[0, .1, 0], [0, -1.6, 0], [.02, -2.9, 0], [.35, -3.75, 0], [1.1, -4.1, 0], [1.75, -4.1, 0]], (t, a) => (.86 + .12 * Math.sin(t * 5)) * (t > .86 ? Math.sqrt(Math.max(0, 1 - ((t - .86) / .14) ** 2)) : 1) * (1 + .03 * Math.sin(a * 18)), 46, 40).scale(1, 1, .72), made);
    put(sock, dent(new THREE.TorusGeometry(.62, .42, 14, 40).rotateX(Math.PI / 2).scale(1, 1.25, .8), at => 1 + .03 * Math.sin(at.x * 14) * Math.sin(at.y * 13)), wool, [0, 0, 0]);
    put(sock, dent(lump(.34, 4), at => 1 + .08 * Math.sin(at.x * 30) * Math.sin(at.z * 27)), wool, [1.95, -4.05, 0]);
  }
  put(hearth, lathe([[0, 0], [2.4, 0], [2, .7], [0, .7]], 28), brass, [0, 17.3, 4.2]); put(hearth, new THREE.CylinderGeometry(2.2, 2.2, 1.4, 36).rotateX(Math.PI / 2), brass, [0, 20, 4.2]); put(hearth, new THREE.CircleGeometry(1.85, 32), wool, [0, 20, 4.92]);
  for (const [long, wide, turn] of [[1.5, .12, -.5], [1, .18, -2.3]]) put(hearth, box(wide, long, .06).translate(0, long / 2, 0), iron, [0, 20, 5], { z: turn });
  for (let i = 0; i < 12; i++) put(hearth, box(.09, i % 3 ? .18 : .32, .05).translate(0, 1.58, 0), iron, [0, 20, 4.97], { z: i * Math.PI / 6 });
  for (const [x, h] of [[-8, 3.4], [-6.2, 2.2], [7, 3], [9, 4]]) { put(hearth, rod(.6, h, .6, 18), wool, [x, 17.3 + h / 2, 4.4]); const tip = put(hearth, new THREE.SphereGeometry(.26, 12, 10).scale(1, 2, 1), stuff("glaze", 0xffd080, .4, { emissive: 0xffa53a, emissiveIntensity: 2.8 }), [x, 17.9 + h, 4.4]); tip.castShadow = false; }
  // The tree at the left, with presents
  const tree = fir(-33, HEARTH, -20, 27, false), tones = [0xff5a4a, 0xffd05a, 0x5ab8ff, 0xf4f0e6];
  shade(tree, 0, .08, 0, 24, 24, .7);
  for (let i = 0; i < 74; i++) {
    const t = i / 74, a = i * 2.4, r = 27 * (.36 * (1 - t) + .025), y = 27 * (.13 + t * .88), tone = tones[i % 4];
    if (i % 2) put(tree, rod(.16, .3, .16, 10), brass, [Math.cos(a) * r, y + .72 - t * .2, Math.sin(a) * r]);
    if (i % 2) put(tree, new THREE.SphereGeometry(.72 - t * .2, 20, 14), stuff("glaze", tone, .12, { metalness: .65 }), [Math.cos(a) * r, y, Math.sin(a) * r]);
    else put(tree, new THREE.SphereGeometry(.26, 12, 10), stuff("glaze", 0xffd890, .3, { emissive: 0xffb04a, emissiveIntensity: 2.6 }), [Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .8 : 2, a = i * Math.PI / 5 + Math.PI / 2; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
  put(tree, new THREE.ExtrudeGeometry(star, { depth: .3, bevelSize: .15, bevelThickness: .2, bevelSegments: 2 }), stuff("metal", 0xffcf5a, .25, { metalness: .8, emissive: 0xffa020, emissiveIntensity: .7 }), [0, 30.6, 0], { y: 33 });
  for (const [x, z, w, h, tone, band] of [[-24, -9, 6, 4, 0xb3262d, 0xf2d9a0], [-30.5, -6.5, 5, 5.6, 0x2f6d4c, 0xe8c25a], [-19.5, -13, 4, 3, 0xe9e0cf, 0xb3262d]]) {
    const gift = group(house, [x, HEARTH, z], x * .3), ribbon = stuff("cloth", band, .5);
    shade(gift, 0, .06, 0, w * 1.8, w * 1.8, .6);
    put(gift, slab(w, w, h, .15, .06), stuff("paper", tone, .6), [0, h, 0]);
    put(gift, box(w + .1, h + .06, .8), ribbon, [0, h / 2, 0]); put(gift, box(.8, h + .06, w + .1), ribbon, [0, h / 2, 0]);
    // A bow of soft loops, and two ends that curl
    for (const s of [-1, 1]) for (const k of [0, 1]) put(gift, stem([[0, h + .1, 0], [s * 1.1, h + 1.2 - k * .3, k * .7 - .2], [s * 1.9, h + .75, k * 1.1 - .4], [s * 1, h + .2, k * .6 - .2], [0, h + .1, 0]], (t, a) => .1 + .2 * Math.abs(Math.cos(a)), 30, 10), ribbon);
    put(gift, lump(.36, 3), ribbon, [0, h + .3, 0]);
    for (const s of [-1, 1]) put(gift, stem([[0, h + .1, 0], [s * .8, h + .16, 1.1], [s * 1.2, h + .5, 1.8], [s * 1.5, h + .1, 2.2]], (t, a) => .04 + .2 * Math.abs(Math.cos(a)), 24, 8), ribbon);
  }
  const rings = picture(128, 128, c => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#a9793f"; for (let r = 5; r < 62; r += 5 + random() * 3) { c.lineWidth = 1 + random() * 1.6; c.beginPath(); c.ellipse(64 + random() * 2, 64, r, r * .94, .3, 0, 7); c.stroke(); } });
  // A woollen rug, a cup of cocoa, and firewood
  put(house, lathe([[24, 0], [24, .1], [23.6, .4], [22.6, .5], [0, .5]], 96).scale(1.3, 1, .7), wool, [0, HEARTH, 2]);
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; put(house, rod(.1, 1.5, .16, 5), wool, [Math.cos(a) * 24.6 * 1.3, HEARTH + .14, 2 + Math.sin(a) * 24.6 * .7], { z: Math.PI / 2, y: -a }); }
  const ring = put(house, new THREE.RingGeometry(20, 22, 96).rotateX(-Math.PI / 2).scale(1.3, 1, .7), red, [0, HEARTH + .54, 2]);
  ring.castShadow = false;
  for (let i = 0; i < 9; i++) put(house, stem([[0, -3.5, 0], [.1, 0, .05], [0, 3.5, 0]], (t, a) => .98 * (1 + .05 * Math.sin(a * 3 + i)), 10, 16), rind, [18.6 + (i % 3) * 2.1 + (i > 5 ? 1 : 0), HEARTH + 1 + Math.floor(i / 3) * 1.8, -24], { x: Math.PI / 2 });
  for (let i = 0; i < 9; i++) put(house, new THREE.CylinderGeometry(.94, .94, .1, 24).rotateX(Math.PI / 2), stuff("wood", 0xd8b483, .8, { map: rings }), [18.6 + (i % 3) * 2.1 + (i > 5 ? 1 : 0), HEARTH + 1 + Math.floor(i / 3) * 1.8, -20.5]);
  put(house, tube([[-46, 27, -38], [-30, 22, -37], [-8, 25.4, -37], [10, 22, -37], [26, 26, -37]], .1), iron);
  livingRoom({ house, stuff, random, detailed, floor: HEARTH, back: BACK, brass, iron, wool, red, green, post });
  cabin({ house, stuff, random, floor: HEARTH, back: BACK, side: SIDE, brass, iron, wool, red, green, post, rind, stone });
  weldApart(house);
  house.traverse(object => { object.castShadow = false; });
  // Snow outside: thousands of flakes in a box that is always full
  const flakes = new THREE.BufferGeometry(), many = detailed ? 1500 : 500;
  flakes.setAttribute("position", new THREE.BufferAttribute(new Float32Array(Array.from({ length: many * 3 }, () => random())), 3));
  const fall = new THREE.Points(flakes, new THREE.ShaderMaterial({ uniforms: { time, tall: { value: 900 } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float time, tall; void main() { vec3 p = position; p.y = fract(p.y - time * (0.045 + p.x * 0.03)); p.x = fract(p.x + time * 0.008); vec3 at = vec3((p.x - 0.5) * 130.0 + sin(time * 0.8 + position.z * 40.0) * 0.9, p.y * 60.0 - 22.0, -44.0 - position.z * 70.0); vec4 seen = viewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * seen; gl_PointSize = clamp(tall * (0.3 + 0.35 * fract(position.x * 37.0)) / -seen.z, 1.0, 16.0); }`,
    fragmentShader: "void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.9, 0.95, 1.05), smoothstep(0.5, 0.15, r) * 0.85); }" }));
  fall.frustumCulled = false;
  scene.add(fall);

  scene.add(new THREE.HemisphereLight(0xd6dcff, 0x7a4a2c, .8));
  const fire = new THREE.PointLight(0xff8a3a, 1100, 90, 1.7), tinsel = new THREE.PointLight(0xffc070, 260, 40, 1.7), dusk = new THREE.DirectionalLight(0x9fb8ff, 1.1), lamp = new THREE.PointLight(0xffd3a0, 520, 80, 1.7);
  fire.position.set(29, HEARTH + 7, -17); tinsel.position.set(-27, 2, -10); dusk.position.set(-8, 34, -80); lamp.position.set(0, 26, -14);
  scene.add(fire, tinsel, dusk, lamp);
  scene.fog = new THREE.Fog(0x8d9cc6, 160, 1100);
  return {
    step(seconds: number) {
      time.value = seconds;
      const flare = Math.sin(seconds * 9.1) * .5 + Math.sin(seconds * 14.7 + 1) * .3 + Math.sin(seconds * 23.3) * .2;
      fire.intensity = 1080 + flare * 170;
      fire.position.x = 29 + flare * .3;
      flames.forEach((flame, i) => { flame.scale.y = 1 + flare * .06 * (i - 1); });
    },
    air: {
      light: `uniform float time;
        vec3 lightAt(vec3 here) {
          vec3 a = here - vec3(29.0, -7.0, -18.0); float dust = 0.6 + 0.8 * noise3(here * 0.15 + vec3(0.0, time * 0.1, 0.0));
          float glass = smoothstep(-38.0, -10.0, here.z) * smoothstep(4.0, -8.0, here.z) * smoothstep(26.0, 8.0, abs(here.x + 7.0));
          return (vec3(1.0, 0.5, 0.18) * 90.0 / (120.0 + dot(a, a)) + vec3(0.4, 0.55, 1.0) * glass * 0.1) * dust * smoothstep(4.0, -4.0, here.z);
        }`,
      uniforms: {},
    },
    dispose() { sky.dispose(); },
  };
}
