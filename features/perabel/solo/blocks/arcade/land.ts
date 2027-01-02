import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { put } from "@/features/perabel/games/table/stage/shapes";
import { beach, SAND, WATER } from "@/features/perabel/solo/blocks/arcade/ocean";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = THREE.MathUtils.smoothstep;
function hash(x: number, z: number) { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function noise2(x: number, z: number) { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, k), hash(i + 1, k), u), mix(hash(i, k + 1), hash(i + 1, k + 1), u), v); }
function fbm(x: number, z: number, many = 4) { let sum = 0, part = .5; for (let i = 0; i < many; i++) { sum += noise2(x, z) * part; [x, z] = [(x * .8 - z * .6) * 2.03 + 5.1, (x * .6 + z * .8) * 2.03 + 1.7]; part *= .5; } return sum; }
/** Sharp crests with worn valleys between them: each finer layer shows most where the one before is high. */
export function ridged(x: number, z: number, many = 5) { let sum = 0, part = .5, weight = 1; for (let i = 0; i < many; i++) { const crest = (1 - Math.abs(noise2(x, z) * 2 - 1)) ** 2 * weight; sum += crest * part; weight = Math.min(1, crest * 1.8); [x, z] = [(x * .8 - z * .6) * 2.07 + 3.3, (x * .6 + z * .8) * 2.07 + 8.9]; part *= .5; } return sum; }

/** The line where the land behind the beach meets the sea */
export const coastAt = (u: number) => u < 230 ? -20 - u * u * .003 : -178.7 - (u - 230) * .55;
/** The mountains to the right and to the left of the beach. A village lies on their lower slope. */
function hills(x: number, z: number) {
  const u = Math.abs(x);
  if (u < 150) return -60;
  const wx = u + (fbm(x * .011 + 40, z * .011) - .5) * 52, wz = z + (fbm(x * .011, z * .011 + 70) - .5) * 52, side = x < 0 ? 31 : 0;
  const shore = z - coastAt(u) + (fbm(x * .03 + 9, z * .03) - .5) * 46 * smooth(u, 215, 290), dry = smooth(shore, -14, 15);
  const foot = smooth(wx, 168, 300) * 17 + smooth(wx, 225, 345) * 21, peaks = smooth(wx, 318, 560) * (30 + 165 * ridged(wx * .0054 + side, wz * .0054 + side) ** 1.15);
  const worn = (fbm(x * .05, z * .05) - .45) * 7 * smooth(wx, 185, 260) + ridged(x * .024, z * .024) * 17 * smooth(wx, 330, 430);
  return mix(WATER - 22, SAND - 3 + foot + peaks + worn, dry);
}
function island(x: number, z: number) {
  const dx = x + 235, dz = z + 330, e = 1 - Math.hypot(dx / 158, dz / 80) + (fbm(x * .022, z * .022) - .47) * .5;
  return WATER - 20 + 19 * smooth(e, -.3, .1) + 6.5 * smooth(e, .05, .34) + smooth(e, .24, .8) * (8 + 46 * ridged(x * .017 + 4, z * .017) ** 1.1) + (fbm(x * .1, z * .1) - .5) * 2.4;
}
/** A broken rock in the sea, level where the lighthouse stands */
function cape(x: number, z: number) {
  const dx = x - 150, dz = z + 470, e = 1 - Math.hypot(dx / 104, dz / 52) + (fbm(x * .045, z * .045) - .47) * .62, crags = ridged(x * .05 + 2, z * .05);
  const wild = WATER - 24 + 25 * smooth(e, -.16, .05) + 18 * smooth(e, .03, .17) + 12 * smooth(e, .2, .42) + crags * 9 - 5;
  return mix(wild, WATER + 26, 1 - smooth(Math.hypot((dx + 12) / 1.9, dz - 2), 15, 24));
}
/** How high the land is at a place: the highest of everything that stands there. The open sea is deep. */
export const landAt = (x: number, z: number) => Math.max(Math.abs(x) > 150 ? hills(x, z) : -60, z < -230 && x < -40 && x > -430 ? island(x, z) : -60, z < -380 && Math.abs(x - 150) < 150 ? cape(x, z) : -60);

const LIGHT = new THREE.Vector3(-50, 90, 80).normalize();
/** A piece of land as a net, with the light that reaches each of its points: the sun behind other ridges, and the sky out of hollows. */
function net(x0: number, x1: number, z0: number, z1: number, step: number, high: (x: number, z: number) => number) {
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, h = new Float32Array(nx * nz), place = new Float32Array(nx * nz * 3), lit = new Float32Array(nx * nz * 2), sides: number[] = [];
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, z = z0 + k * step, at = k * nx + i; h[at] = high(x, z); place.set([x, h[at], z], at * 3); }
  const of = (i: number, k: number) => h[THREE.MathUtils.clamp(Math.round(k), 0, nz - 1) * nx + THREE.MathUtils.clamp(Math.round(i), 0, nx - 1)];
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const at = k * nx + i; let sun = 1, hollow = 0;
    for (let s = 1; s < 16; s++) { const far = s * 1.35; sun = Math.min(sun, 1 - (of(i + LIGHT.x * far, k + LIGHT.z * far) - h[at] - LIGHT.y * far * step) / (step * (.5 + far * .25))); }
    for (let a = 0; a < 8; a++) for (const r of [2, 5]) hollow += Math.max(0, of(i + Math.cos(a * .785) * r, k + Math.sin(a * .785) * r) - h[at]) / (r * step);
    lit.set([THREE.MathUtils.clamp(sun, 0, 1), Math.exp(-hollow / 16 * 1.5)], at * 2);
    if (i && k) { const a = at - nx - 1, b = at - nx, c = at - 1; if (Math.max(h[a], h[b], h[c], h[at]) > WATER - 9) sides.push(a, c, b, b, c, at); }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.BufferAttribute(place, 3)); made.setAttribute("lit", new THREE.BufferAttribute(lit, 2)); made.setIndex(sides); made.computeVertexNormals();
  return made;
}

/** What the land wears: pale rock in layers with cracks where it is steep, dark and wet at the sea, sand low down, and grass, dry grass and low scrub where it is level. All of it is worked out from the place in space, so nothing is stretched or repeats. */
function ground(detailed: boolean, far: boolean) {
  return patched(new THREE.MeshLambertMaterial({ color: 0xffffff }), `land ${detailed} ${far}`, {
    vertexHead: "attribute vec2 lit; varying vec2 vLit; varying vec3 vUpright;", move: "vLit = lit; vUpright = normalize(mat3(modelMatrix) * objectNormal);",
    head: /* glsl */ `varying vec2 vLit; varying vec3 vUpright; ${noise}
      float crestOf(float n) { return 1.0 - abs(n * 2.0 - 1.0); } float bumps, steep, dotSize;`,
    color: /* glsl */ `
      vec3 p = vPlace * ${far ? "0.24" : "1.0"}; dotSize = length(fwidth(vPlace)) * ${far ? "0.24" : "1.0"};
      float broad = noise3(p * 0.035), mid = noise3(p * 0.14 + 7.0), small = noise3(p * 0.55 + 3.0), fine = ${detailed ? "mix(0.5, noise3(p * 2.1), smoothstep(1.2, 0.3, dotSize))" : "0.5"}, above = vPlace.y - (${WATER.toFixed(1)});
      steep = smoothstep(0.2, 0.4, 0.94 - vUpright.y + (mid - 0.5) * 0.26 + (small - 0.5) * 0.14);
      // Rock: beds of different hardness that are bent a little, cracks across them, and stains of water and of rust
      vec3 b = vec3(p.x * 0.05, p.y * 0.3 + broad * 5.0 + mid * 1.6, p.z * 0.05); float layer = noise3(b) * 0.6 + noise3(b * vec3(3.0, 2.3, 3.0) + 5.0) * 0.4, chunk = noise3(p * vec3(0.24, 0.15, 0.24) + 31.0);
      float cracks = smoothstep(0.9, 1.0, crestOf(noise3(p * vec3(0.26, 0.07, 0.26) + 11.0))) * smoothstep(0.4, 0.6, mid) + smoothstep(0.9, 1.0, crestOf(noise3(p * vec3(0.8, 0.3, 0.8) + 17.0))) * smoothstep(0.5, 0.65, chunk) * 0.25;
      vec3 rock = mix(vec3(0.37, 0.29, 0.21), vec3(0.78, 0.66, 0.50), clamp(layer * 0.8 + chunk * 0.35 + (small - 0.5) * 0.35 + (fine - 0.5) * 0.25 - 0.1, 0.0, 1.0)); rock = mix(rock, vec3(0.62, 0.36, 0.20), smoothstep(0.5, 0.8, broad) * 0.45); rock *= (0.8 + 0.4 * smoothstep(0.35, 0.6, layer)) * (1.0 - 0.5 * min(1.0, cracks));
      rock = mix(rock, vec3(0.28, 0.34, 0.14), smoothstep(0.5, 0.72, mid * 0.7 + small * 0.3) * smoothstep(0.72, 0.3, 1.0 - vUpright.y) * 0.65);
      // Grass, drier on the crests, with dark scrub between which the ground is seen
      vec3 grass = mix(vec3(0.20, 0.34, 0.07), vec3(0.45, 0.52, 0.14), mid * 0.7 + fine * 0.4); grass = mix(grass, vec3(0.62, 0.53, 0.27), smoothstep(0.5, 0.78, broad + (small - 0.5) * 0.35) * 0.6);
      float scrub = smoothstep(0.5, 0.62, noise3(p * vec3(0.42, 0.2, 0.42) + 23.0) * 0.72 + fine * 0.3); grass = mix(grass, vec3(0.09, 0.21, 0.045) * (0.7 + 0.8 * fine), scrub * 0.8);
      vec3 tone = mix(grass, rock, steep);
      float low = smoothstep(4.6, 2.2, above + (small - 0.5) * 2.0 + (mid - 0.5) * 2.4) * (1.0 - steep); tone = mix(tone, vec3(0.80, 0.62, 0.40) * (0.9 + 0.2 * fine), low * ${far ? "0.0" : "1.0"});
      float wet = smoothstep(2.6, 0.5, above + (small - 0.5) * 1.6); tone *= 1.0 - 0.6 * wet; tone = mix(tone, vec3(0.13, 0.16, 0.07), wet * steep * smoothstep(1.3, 0.3, above) * 0.6);
      bumps = mix(small * 0.5 + fine * 0.22 + scrub * 0.8, layer * 2.6 + chunk * 2.0 - cracks * 0.8 + small * 0.9 + fine * 0.3, steep) * ${far ? "3.0" : "1.0"};
      diffuseColor.rgb = tone * mix(vec3(0.46, 0.55, 0.70), vec3(1.16, 1.08, 0.94), 0.15 + 0.75 * vLit.x) * (0.35 + 0.65 * vLit.y);`,
    normal: detailed ? /* glsl */ `{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 pull = sign(det) * (dFdx(bumps) * r1 + dFdy(bumps) * r2); normal = normalize(abs(det) * normal - pull * smoothstep(${far ? "40.0, 4.0" : "4.0, 0.4"}, dotSize) * 0.8); }` : "",
    // Air between makes what is far away pale and blue, most of all low down.
    air: `{ float away = length(cameraPosition - vPlace); float haze = 1.0 - exp(-max(0.0, away - 240.0) * ${far ? "0.00125" : "0.0009"} * mix(1.25, 0.75, smoothstep(0.0, 170.0, vPlace.y + 14.0))); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.46, 0.70, 0.88), haze * 0.9); }`,
  });
}

/** All land beyond the beach, and a picture of how high it is for the water around it. */
export function createLand(sea: THREE.Object3D, detailed: boolean) {
  const near = ground(detailed, false), step = detailed ? 3.4 : 7, still = (made: THREE.BufferGeometry, material: THREE.Material) => { put(sea, made, material).userData.moves = true; };
  for (const s of [-1, 1]) still(net(s > 0 ? 156 : -790, s > 0 ? 790 : -156, -500, 230, step, hills), near);
  still(net(-430, -40, -440, -220, detailed ? 2.2 : 5, island), near);
  still(net(30, 270, -540, -400, detailed ? 1.5 : 3.4, cape), near);
  // Ranges beyond the bay, to the left and to the right of the open horizon
  const range = net(-60, 60, 0, 42, detailed ? .5 : 1, () => 0), place = range.getAttribute("position") as THREE.BufferAttribute, across = detailed ? 241 : 121, deep = place.count / across;
  for (const s of [-1, 1]) {
    const made = range.clone(), at = made.getAttribute("position") as THREE.BufferAttribute, sides: number[] = [];
    for (let i = 0; i < at.count; i++) {
      const u = i % across / (across - 1), v = Math.floor(i / across) / (deep - 1), a = s * (.3 + u * 1.15), r = 900 + v * 400, x = Math.sin(a) * r, z = -Math.cos(a) * r, rise = smooth(u, .0, .3) * (1 - .25 * smooth(u, .7, 1));
      at.setXYZ(i, x, WATER - 10 + smooth(v, 0, .22) * rise * 26 + smooth(v, .08, .7) * rise * (40 + 250 * ridged(x * .0034 + s * 7 + fbm(x * .004, z * .004), z * .0034) ** 1.2), z);
    }
    for (let k = 1; k < deep; k++) for (let i = 1; i < across; i++) { const d = k * across + i, b = d - across; if (s > 0) sides.push(b - 1, b, d - 1, b, d, d - 1); else sides.push(b - 1, d - 1, b, b, d - 1, d); }
    made.setIndex(sides); made.computeVertexNormals();
    const n = made.getAttribute("normal"); if (n.getY(Math.floor(at.count / 2)) < 0) { for (let i = 0; i < sides.length; i += 3) [sides[i], sides[i + 1]] = [sides[i + 1], sides[i]]; made.setIndex(sides); made.computeVertexNormals(); }
    const lit = made.getAttribute("lit") as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) lit.setXY(i, 1, smooth(at.getY(i), -20, 120) * .4 + .6);
    still(made, ground(detailed, true));
  }
  // The water asks this picture how deep it is beside the land.
  const W = 512, D = 256, data = new Uint16Array(W * D);
  for (let k = 0; k < D; k++) for (let i = 0; i < W; i++) { const x = (i + .5) / W * 1400 - 700, z = (k + .5) / D * 700 - 560; data[k * W + i] = THREE.DataUtils.toHalfFloat(Math.max(landAt(x, z), -60)); }
  const map = new THREE.DataTexture(data, W, D, THREE.RedFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, dispose() { map.dispose(); } };
}
/** How level and how free the ground is, for whatever wants to grow there */
export function steepAt(x: number, z: number) { const h = landAt(x, z); return Math.hypot(landAt(x + 3, z) - h, landAt(x, z + 3) - h) / 3; }
/** The ground on which something stands, be it the beach or the land behind it */
export const standAt = (x: number, z: number) => Math.max(landAt(x, z), Math.abs(x) < 230 && z < 65 && z > -135 ? beach(x, z) : -60);
export const thick = (x: number, z: number) => fbm(x * .017 + 3, z * .017 + 9, 3);
