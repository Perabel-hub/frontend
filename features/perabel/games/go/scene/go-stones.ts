import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { upright } from "@/features/perabel/games/table/stage/models";
import type { PieceSet } from "@/features/perabel/games/board/scene/scene-pieces";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** One stone as it is seen in this picture. */
export type Stone = {
  cell: number; code: "b" | "w";
  /** How high it is over its crossing, in units of the table. */
  y: number; scale: number;
  /** How much of it is seen; less than all of it is drawn as clear glass. */
  alpha: number;
  /** How far its colour has gone, as of a stone that is thought to be dead, and the warm light on its rim. */
  grey: number; rim: number;
};
/** Numbers between 0 and 1 that a place keeps for ever, so that a stone looks the same after joining again. */
const luckOf = (i: number, k: number) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

const given = "varying vec3 vStone; varying vec4 vLuck, vShow;";
const hash = /* glsl */ `
float sHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float sNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(sHash(i), sHash(i + e.yxx), u.x), mix(sHash(i + e.xyx), sHash(i + e.yyx), u.x), u.y), mix(mix(sHash(i + e.xxy), sHash(i + e.yxy), u.x), mix(sHash(i + e.xyy), sHash(i + e.yyy), u.x), u.y), u.z); }
float stoneRough, stoneEdge;`;
/** Dressed slate: charcoal rather than black, with the finest specks and a faint lay of the stone that runs another way on each. */
const slate = /* glsl */ `
float turnBy = vLuck.x * 6.2832; vec2 q = mat2(cos(turnBy), -sin(turnBy), sin(turnBy), cos(turnBy)) * vStone.xz;
float speck = sNoise(vStone * 52.0 + vLuck.xyz * 40.0), lay = sNoise(vec3(q * vec2(2.2, 9.0), vLuck.z * 20.0)), cloud = sNoise(vStone * 2.7 + vLuck.zxy * 17.0);
vec3 body = mix(vec3(0.0052, 0.0057, 0.0066), vec3(0.0098, 0.0106, 0.0122), cloud * 0.5 + 0.3 * lay + 0.2 * vLuck.y);
body = mix(body, vec3(0.0200, 0.0222, 0.0258), smoothstep(0.5, 1.0, stoneEdge) * 0.55);
body *= 0.84 + 0.32 * speck;
stoneRough = 0.64 + 0.08 * (vLuck.y - 0.5) + 0.12 * (speck - 0.5) + 0.05 * lay;`;
/** Clam shell: ivory with fine growth lines that bend a little, turned another way on each stone. */
const shell = /* glsl */ `
float turnBy = vLuck.x * 6.2832; vec2 q = mat2(cos(turnBy), -sin(turnBy), sin(turnBy), cos(turnBy)) * vStone.xz;
float cloud = sNoise(vStone * 2.1 + vLuck.zxy * 17.0), row = q.y + (0.1 + 0.3 * vLuck.w) * q.x * q.x + 0.05 * (cloud - 0.5);
float lines = 0.5 + 0.5 * sin(row * (26.0 + 16.0 * vLuck.z) * (1.0 + 0.35 * row) + 2.2 * sNoise(vec3(q * 2.6, vLuck.y * 9.0)));
float strong = (0.3 + 0.7 * vLuck.y) * smoothstep(1.0, 0.5, stoneEdge);
vec3 body = mix(vec3(0.66, 0.625, 0.545), vec3(0.735, 0.705, 0.635), 0.6 * cloud + 0.4 * vLuck.w);
body *= 1.0 - 0.1 * strong * smoothstep(0.3, 0.95, lines);
body = mix(body, vec3(0.45, 0.405, 0.335), smoothstep(-0.1, 0.95, dot(vStone.xz, vec2(0.74, 0.62))) * 0.78);
stoneRough = 0.38 + 0.07 * (lines - 0.5) * strong + 0.06 * (vLuck.z - 0.5);`;
const skin = (white: boolean) => /* glsl */ `
stoneEdge = length(vStone.xz);
${white ? shell : slate}
body = mix(body, vec3(dot(body, vec3(0.3, 0.55, 0.15))) * ${white ? "vec3(0.50, 0.47, 0.42)" : "vec3(3.4, 3.2, 3.0)"}, vShow.y * 0.75);
diffuseColor.rgb = body;`;
const shine = (white: boolean) => /* glsl */ `
{
  vec3 seen = normalize(vViewPosition); float facing = 1.0 - saturate(dot(normal, seen)), low = smoothstep(0.55, 1.0, stoneEdge), live = 1.0 - vShow.y * 0.8;
  // The wood throws some of its warm light up at the edge.
  totalEmissiveRadiance += vec3(0.60, 0.37, 0.15) * low * ${white ? "0.075" : "0.026"} * live;
  ${white ? `// Light that has gone through the thin edge, and a trace of mother of pearl
  totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * smoothstep(0.72, 0.98, stoneEdge) * 0.045 * smoothstep(0.6, -0.8, dot(vStone.xz, vec2(0.78, 0.62))) * live;
  totalEmissiveRadiance += (0.5 + 0.5 * cos(6.2832 * (facing * 1.3 + vLuck.x + vec3(0.0, 0.33, 0.67)))) * facing * facing * 0.02 * live;`
    : `// A broad dull sheen at the upper left: slate is never polished
  totalEmissiveRadiance += vec3(0.030, 0.032, 0.035) * smoothstep(0.95, 0.0, length(vStone.xz - vec2(-0.32, -0.38))) * (0.75 + 0.5 * vLuck.z) * live;`}
  float ring = smoothstep(0.55, 1.0, stoneEdge);
  totalEmissiveRadiance += ${white ? "vec3(0.40, 0.25, 0.10)" : "vec3(0.16, 0.095, 0.035)"} * ring * vShow.x;
}`;

/** The shape of a stone: a lens with a round edge, flatter on top than a ball. */
function lens(radius: number, lift: number, steps: number, sides: number) {
  return new THREE.LatheGeometry(Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps - 0.5) * Math.PI;
    return new THREE.Vector2(Math.max(0, Math.cos(a)) ** 0.84 * radius, Math.sign(a) * Math.abs(Math.sin(a)) ** 1.14 * lift);
  }), sides);
}

/** Slate and shell, and the stones on the board. All of one colour are drawn in a single call, and those that are half gone in another. */
export function createStones(stage: Stage, cell: number, total: number) {
  const { scene, compact, own } = stage, radius = cell * 0.48, lift = radius * 0.42;
  // A full board of 361 stones gets simpler ones, which are also smaller on the screen.
  const [steps, sides] = compact ? total > 200 ? [8, 22] : [12, 30] : total > 200 ? [14, 36] : [20, 52];
  function material(white: boolean, clear: boolean) {
    const made = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: white ? 0.22 : 0, clearcoatRoughness: 0.38 }), white ? "shell" : "stone", { depth: 0.35, ...(white ? { scatter: 0xff9c6a } : {}) });
    if (clear) { made.transparent = true; made.depthWrite = false; made.opacity = 0.999; }
    made.userData.first = made.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.vertexShader = `attribute vec4 luck, show;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\nvStone = position / vec3(${radius.toFixed(5)}, ${lift.toFixed(5)}, ${radius.toFixed(5)}); vLuck = luck; vShow = show;`);
      shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${hash}\nvoid main() {`)
        .replace("#include <map_fragment>", `${skin(white)}${clear ? "\ndiffuseColor.a *= vShow.w;" : ""}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = stoneRough + 0.2 * vShow.y;")
        .replace("#include <emissivemap_fragment>", shine(white));
    };
    made.customProgramCacheKey = () => `go stone ${white} ${clear} ${cell}`;
    return made;
  }
  const solid = { b: material(false, false), w: material(true, false) }, clear = { b: material(false, true), w: material(true, true) };
  own([...Object.values(solid), ...Object.values(clear)]);
  const shape = lens(radius, lift, steps, sides), parts = { b: [{ geometry: shape, material: solid.b }], w: [{ geometry: shape, material: solid.w }] };
  /** What the bowls and the layout ask for. */
  const pieces: PieceSet = { codes: ["b", "w"], parts: (code) => parts[code as "b" | "w"], lift, rest: () => upright, height: () => lift * 2, reach: radius };

  const pile = (made: THREE.Material, seen: boolean) => {
    // Shares its points with all others; only what sets the stones apart is its own.
    const geometry = new THREE.BufferGeometry().copy(shape), part = () => new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4).setUsage(THREE.DynamicDrawUsage), luck = part(), show = part();
    geometry.setAttribute("luck", luck);
    geometry.setAttribute("show", show);
    const mesh = new THREE.InstancedMesh(geometry, made, total);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    // Their shade on the wood is worked out by the board. From a shadow map it would hang over the edge like a row of scales.
    mesh.receiveShadow = seen;
    mesh.userData.moves = true;
    if (!seen) mesh.renderOrder = 2;
    scene.add(mesh);
    return { mesh, luck, show };
  };
  const piles = { b: pile(solid.b, true), w: pile(solid.w, true) }, glass = { b: pile(clear.b, false), w: pile(clear.w, false) }, each = [piles.b, piles.w, glass.b, glass.w];
  return {
    pieces, lift, radius,
    begin() { for (const { mesh } of each) mesh.count = 0; },
    /** Puts one stone into this picture, at this place of the table. */
    draw({ cell: i, code, y, scale, alpha, grey, rim }: Stone, x: number, z: number) {
      if (alpha <= 0.004) return;
      const { mesh, luck, show } = (alpha < 0.995 ? glass : piles)[code], k = mesh.count;
      if (k >= total) return;
      mesh.count++;
      const m = mesh.instanceMatrix.array, at = k * 16;
      m.fill(0, at, at + 16);
      m[at] = m[at + 5] = m[at + 10] = scale; m[at + 12] = x; m[at + 13] = lift + y; m[at + 14] = z; m[at + 15] = 1;
      luck.setXYZW(k, luckOf(i, 1), luckOf(i, 2), luckOf(i, 3), luckOf(i, 4));
      show.setXYZW(k, rim, grey, 0, alpha);
    },
    end() {
      for (const { mesh, luck, show } of each) {
        mesh.visible = mesh.count > 0;
        mesh.boundingSphere = null;
        if (mesh.count) mesh.instanceMatrix.needsUpdate = luck.needsUpdate = show.needsUpdate = true;
      }
    },
  };
}
export type Stones = ReturnType<typeof createStones>;
