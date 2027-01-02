import * as THREE from "three";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

const { smoothstep: smooth, clamp } = THREE.MathUtils;
/** Heights are counted from the boards of the hall: the garden lies three units lower, and its pond a little deeper. */
export const GARDEN = -3, WATER = -5, WALL = -194, GATE = 78, FALL = { x: -77, z: -141, top: 19 } as const;
/** The pond is made of round basins that run into each other: a large one under the waterfall at the left, and a smaller one under the bridge. */
const basins = [[-80, -113, 31], [-42, -120, 23], [-8, -111, 17], [61, -112, 19], [66, -138, 19], [118, -138, 25], [148, -128, 17]] as const;
const bend = (x: number, z: number) => Math.sin(x * .13 + z * .05) * 1.7 + Math.sin(z * .17 - x * .07) * 1.5 + Math.sin(x * .37 + z * .29) * .5;
/** How far a spot is from the shore; below 0 it lies in the water. */
export function shoreAt(x: number, z: number) {
  let sum = 0;
  for (const [bx, bz, r] of basins) sum += Math.exp(-(Math.hypot(x - bx, (z - bz) * 1.12) - r) * .22);
  return -Math.log(sum + 1e-9) / .22 + bend(x, z);
}
/** The way from the steps of the hall over the bridge to the gate, and one to the pavilion */
const ways = [[[38, -62], [36, -84], [31, -104], [38, -110]], [[87, -110], [92, -124], [90, -150], [80, -176], [GATE, -196], [84, -226], [100, -256], [96, -292]], [[-30, -62], [-34, -80], [-52, -78], [-98, -72], [-132, -88]]] as const;
export function wayAt(x: number, z: number) {
  let best = 99;
  for (const way of ways) for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return best;
}
export function groundAt(x: number, z: number) {
  const shore = shoreAt(x, z), wave = Math.sin(x * .045 + 1) * Math.sin(z * .06) * 1.3 + Math.sin(x * .11 + z * .09) * .5, free = smooth(-z, 66, 92);
  // Mounds of moss, the rocks from which the water falls, and the slope behind the wall
  let y = GARDEN + (wave + 1) * free;
  for (const [mx, mz, r, h] of [[-112, -128, 20, 5], [26, -138, 15, 3.4], [104, -98, 16, 4], [-30, -152, 22, 4], [36, -165, 20, 4], [172, -98, 24, 5], [-170, -140, 30, 6]]) y += h * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / (r * r));
  const cliff = Math.hypot((x - FALL.x + 3) / 24, (z - FALL.z + 20) / 17); y += 21 * smooth(1.15 - cliff, 0, .62);
  y += smooth(-z, 196, 330) * (13 + 6 * Math.sin(x * .013 + 1.7) + 4 * Math.sin(x * .031)) + smooth(Math.abs(x), 190, 330) * 22 * smooth(-z, 90, 200);
  const path = wayAt(x, z); y = THREE.MathUtils.lerp(y, y - .5, 1 - smooth(path, 2, 6));
  if (shore > 12) return y;
  const bank = THREE.MathUtils.lerp(WATER + .5, y, smooth(shore, 0, 11)), bed = WATER - .4 - 4.4 * smooth(-shore, 0, 13) + Math.sin(x * .5) * Math.sin(z * .6) * .3;
  return shore < 0 ? THREE.MathUtils.lerp(WATER + .5, bed, smooth(-shore, 0, 2.6)) : bank;
}
const WIDE = 340, NEAR = -60, FAR = -336, W = 256, D = 128;
/** The heights once more as a table, for whatever falls or swims there, and as a picture for the water. */
export function createHeights() {
  const data = new Float32Array(W * D), half = new Uint16Array(W * D);
  for (let k = 0; k < D; k++) for (let i = 0; i < W; i++) { const y = groundAt((i + .5) / W * 2 * WIDE - WIDE, NEAR + (k + .5) / D * (FAR - NEAR)); data[k * W + i] = y; half[k * W + i] = THREE.DataUtils.toHalfFloat(y); }
  const map = new THREE.DataTexture(half, W, D, THREE.RedFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return {
    map, /** x, z -> uv for shaders */ place: `vec2((p.x + ${WIDE.toFixed(1)}) / ${(2 * WIDE).toFixed(1)}, (p.z - (${NEAR.toFixed(1)})) / ${(FAR - NEAR).toFixed(1)})`,
    at(x: number, z: number) { const u = clamp((x + WIDE) / (2 * WIDE) * W - .5, 0, W - 1.001), v = clamp((z - NEAR) / (FAR - NEAR) * D - .5, 0, D - 1.001), i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k, a = k * W + i; return (data[a] * (1 - f) + data[a + 1] * f) * (1 - g) + (data[a + W] * (1 - f) + data[a + W + 1] * f) * g; },
    dispose() { map.dispose(); },
  };
}
export type Heights = ReturnType<typeof createHeights>;

/** Moss on the mounds, gravel before the hall, trodden earth on the ways, wet sand and pebbles at the water, and the bed of the pond with nets of light on it. */
export function createGround(parent: THREE.Object3D, outdoors: Outdoors, detailed: boolean, base: number) {
  const nx = detailed ? 260 : 120, nz = detailed ? 130 : 62, place = new Float32Array((nx + 1) * (nz + 1) * 3), lie = new Float32Array((nx + 1) * (nz + 1) * 2), index: number[] = [];
  for (let k = 0, at = 0; k <= nz; k++) for (let i = 0; i <= nx; i++, at++) {
    // The net is finest before the hall, around the pond.
    const u = i / nx * 2 - 1, x = WIDE * (u * .45 + u ** 3 * .55), t = k / nz, z = NEAR + (FAR - NEAR) * (t * .72 + t * t * .28);
    place.set([x, groundAt(x, z), z], at * 3); lie.set([shoreAt(x, z), wayAt(x, z)], at * 2);
    if (i < nx && k < nz) index.push(at, at + 1, at + nx + 1, at + 1, at + nx + 2, at + nx + 1);
  }
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.BufferAttribute(place, 3)); made.setAttribute("lie", new THREE.BufferAttribute(lie, 2)); made.setIndex(index); made.computeVertexNormals();
  const look = outdoors.paint("garden ground", {
    clear: true, vertexHead: "attribute vec2 lie; varying vec2 vLie;", move: "vLie = lie;",
    head: /* glsl */ `varying vec2 vLie;
      vec3 cellsAt(vec2 q) { vec2 i = floor(q), f = fract(q); float best = 9.0, next = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = hash22(i + o), d = o + h * 0.8 + 0.1 - f; float r = dot(d, d); if (r < best) { next = best; best = r; id = hash12(i + o + 7.0); } else if (r < next) next = r; } return vec3(sqrt(best), sqrt(next) - sqrt(best), id); }
      float netAt(vec2 q) { vec3 c = cellsAt(q); return 1.0 - smoothstep(0.0, 0.16, c.y); }`,
    look: /* glsl */ `
      float shore = vLie.x + (noise3(p * 0.35) - 0.5) * 2.4, path = vLie.y + (noise3(p * 0.4 + 5.0) - 0.5) * 2.2, broad = noise3(p * 0.05), mid = noise3(p * 0.21 + 3.0), small = noise3(p * 0.9), fine = ${detailed ? "noise3(p * 3.1)" : "0.5"}, over = p.y - (${(base + WATER).toFixed(1)});
      // Moss: cushions of several greens, rusty where the sun has dried them
      vec3 moss = mix(vec3(0.10, 0.17, 0.03), vec3(0.34, 0.41, 0.09), mid * 0.55 + small * 0.45); moss = mix(moss, vec3(0.43, 0.33, 0.10), smoothstep(0.55, 0.8, broad + (small - 0.5) * 0.4) * 0.6); moss *= 0.7 + 0.6 * fine;
      vec3 pebbles = cellsAt(p.xz * 1.15), grit = cellsAt(p.xz * 2.7 + 3.0); float seen = smoothstep(0.55, 0.16, dotSize);
      vec3 gravel = mix(vec3(0.36, 0.33, 0.29), vec3(0.72, 0.67, 0.59), pebbles.z) * mix(0.84, 0.36 + 0.75 * smoothstep(0.0, 0.3, pebbles.y), seen) * (0.85 + 0.3 * grit.z);
      // Lines that a rake has drawn around the stones
      float court = smoothstep(-96.0, -74.0, p.z) * smoothstep(4.0, 8.0, shore) , rake = sin(p.z * 2.1 + sin(p.x * 0.07) * 2.6); gravel *= 1.0 + rake * 0.13 * court * seen;
      vec3 earth = mix(vec3(0.27, 0.20, 0.13), vec3(0.46, 0.37, 0.26), mid * 0.5 + small * 0.5) * (0.8 + 0.4 * fine);
      float open = smoothstep(0.30, 0.55, court + (mid - 0.5) * 0.5); tone = mix(moss, gravel, open); bumps = mix(small * 0.5 + fine * 0.22 + mid * 0.6, smoothstep(0.0, 0.34, pebbles.y) * 0.28 + rake * 0.12 * court, open);
      float trod = smoothstep(4.6, 2.6, path) * smoothstep(1.0, 3.0, shore); tone = mix(tone, earth, trod * 0.9); bumps = mix(bumps, fine * 0.12 + small * 0.2, trod);
      // Leaves that have been lying there for some days, brown ones under red ones
      vec3 fallen = cellsAt(p.xz * 0.62 + vec2(small, mid) * 0.6); float pile = smoothstep(0.46, 0.7, noise3(p * 0.045 + 21.0) + 0.2 * mid) * (1.0 - trod * 0.4); float leaf = step(fallen.z, 0.72 * pile) * smoothstep(0.36, 0.28, fallen.x * (1.0 + 0.5 * sin(atan(fract(p.x * 0.62) - 0.5, fract(p.z * 0.62) - 0.5) * 5.0 + fallen.z * 30.0)));
      tone = mix(tone, mix(vec3(0.48, 0.10, 0.03), vec3(0.72, 0.30, 0.06), fract(fallen.z * 17.0)) * (0.7 + 0.5 * small), leaf * step(0.4, shore)); bumps += leaf * 0.12;
      // The shore: round stones, then wet sand; below the water everything turns green with the depth
      float edge = smoothstep(3.4, 0.8, shore); vec3 stones = cellsAt(p.xz * 0.72 + 9.0); vec3 round_ = mix(vec3(0.24, 0.24, 0.23), vec3(0.56, 0.53, 0.48), stones.z) * (0.35 + 0.8 * smoothstep(0.0, 0.3, stones.y)); tone = mix(tone, round_, edge); bumps = mix(bumps, smoothstep(0.0, 0.4, stones.y) * 0.6, edge);
      wet = smoothstep(0.95, 0.25, over + (small - 0.5) * 0.5) * (1.0 - smoothstep(0.1, -0.3, over)); rough = 0.86;
      if (over < 0.1) { float deep = max(0.0, -over); vec2 q = p.xz * 0.34 + vec2(noise3(vec3(p.xz * 0.3, time * 0.22)), noise3(vec3(p.zx * 0.3, 9.0 + time * 0.2))) * 1.3; float net = netAt(q + time * 0.05); tone = mix(tone, vec3(0.34, 0.29, 0.17) * (0.6 + 0.8 * stones.z), 0.4); glow += tone * sunTone * net * net * exp(-deep * 0.4) * smoothstep(0.0, 0.7, deep) * 0.5; }`,
  });
  const mesh = new THREE.Mesh(made, look); mesh.userData.moves = true; parent.add(mesh);
  return mesh;
}
