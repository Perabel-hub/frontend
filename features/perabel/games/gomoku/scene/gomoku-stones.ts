import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { upright } from "@/features/perabel/games/table/stage/models";
import type { PieceSet } from "@/features/perabel/games/board/scene/scene-pieces";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** One stone as it is seen in this picture. */
export type Stone = {
  cell: number; code: string;
  /** How high it is over its crossing, in units of the table, and how it is moved sideways. */
  y: number; x: number; z: number; scale: number;
  /** Gold at its rim, where a band of light is on its way over it (0 is none), how much of it has crumbled away, and how bright it is. */
  rim: number; sweep: number; gone: number; bright: number;
};
/** Numbers between 0 and 1 that a place keeps for ever, so that a stone looks the same after joining again. */
export const luckOf = (i: number, k: number) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

const given = "varying vec3 vStone; varying vec4 vLuck, vShow;";
const hash = /* glsl */ `
float sHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float sNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(sHash(i), sHash(i + e.yxx), u.x), mix(sHash(i + e.xyx), sHash(i + e.yyx), u.x), u.y), mix(mix(sHash(i + e.xxy), sHash(i + e.yxy), u.x), mix(sHash(i + e.xyy), sHash(i + e.yyy), u.x), u.y), u.z); }
float stoneRough, stoneEdge;`;
/** Slate: a deep middle, a softer rim and the finest specks. */
const slate = /* glsl */ `
float speck = sNoise(vStone * 46.0 + vLuck.xyz * 40.0), cloud = sNoise(vStone * 3.1 + vLuck.zxy * 17.0);
vec3 body = mix(vec3(0.0036, 0.0041, 0.0052), vec3(0.0072, 0.0082, 0.0106), cloud * 0.7 + 0.3 * vLuck.x);
body = mix(body, vec3(0.0180, 0.0212, 0.0275), smoothstep(0.55, 1.0, stoneEdge) * 0.5);
body *= 0.86 + 0.28 * speck;
stoneRough = 0.47 + 0.09 * (vLuck.y - 0.5) + 0.12 * (speck - 0.5) + 0.06 * cloud;`;
/** Clam shell: growth lines that curve a little, turned another way on each stone, and a warm shade at the lower side. */
const shell = /* glsl */ `
float turnBy = vLuck.x * 6.2832; vec2 q = mat2(cos(turnBy), -sin(turnBy), sin(turnBy), cos(turnBy)) * vStone.xz;
float cloud = sNoise(vStone * 2.3 + vLuck.zxy * 17.0), row = q.y + (0.18 + 0.22 * vLuck.w) * q.x * q.x + 0.07 * (cloud - 0.5);
float lines = 0.5 + 0.5 * sin(row * (30.0 + 20.0 * vLuck.z) + 3.0 * sNoise(vec3(q * 3.0, vLuck.y * 9.0)));
float strong = (0.25 + 0.75 * vLuck.y) * smoothstep(1.02, 0.55, stoneEdge);
vec3 body = mix(vec3(0.72, 0.685, 0.60), vec3(0.79, 0.76, 0.69), 0.55 * cloud + 0.45 * vLuck.w);
body *= 1.0 - 0.13 * strong * smoothstep(0.35, 0.95, lines);
body = mix(body, vec3(0.47, 0.425, 0.36), smoothstep(-0.15, 0.95, dot(vStone.xz, vec2(0.74, 0.62))) * 0.62);
stoneRough = 0.36 + 0.06 * (lines - 0.5) * strong + 0.06 * (vLuck.z - 0.5);`;

const skin = (white: boolean) => /* glsl */ `
stoneEdge = length(vStone.xz);
${white ? shell : slate}
if (vShow.z > 0.0) { float crumb = sNoise(vStone * 7.0 + vLuck.xyz * 9.0) * 0.7 + sNoise(vStone * 19.0) * 0.3; if (crumb < vShow.z * 1.05) discard; }
${white ? "body = mix(body, vec3(0.66, 0.30, 0.05), smoothstep(0.66, 0.97, stoneEdge) * min(0.85, vShow.x * 1.5));" : ""}
diffuseColor.rgb = body;`;
const shine = (white: boolean) => /* glsl */ `
{
  vec3 seen = normalize(vViewPosition); float rim = 1.0 - saturate(dot(normal, seen)), low = smoothstep(0.55, 1.0, stoneEdge);
  // The wood throws some of its warm light up at the edge.
  totalEmissiveRadiance += vec3(0.62, 0.36, 0.15) * low * ${white ? "0.085" : "0.030"};
  ${white ? "// Light that has gone through the thin edge, and mother of pearl\n  totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * smoothstep(0.72, 0.98, stoneEdge) * 0.05 * smoothstep(0.6, -0.8, dot(vStone.xz, vec2(0.78, 0.62)));\n  totalEmissiveRadiance += (0.5 + 0.5 * cos(6.2832 * (rim * 1.3 + vLuck.x + vec3(0.0, 0.33, 0.67)))) * rim * rim * 0.035;"
    : "// A broad soft sheen at the upper left, as on dressed slate\n  totalEmissiveRadiance += vec3(0.034, 0.037, 0.042) * smoothstep(0.85, 0.05, length(vStone.xz - vec2(-0.34, -0.40))) * (0.75 + 0.5 * vLuck.z);"}
  float ring = smoothstep(0.74, 0.97, stoneEdge);
  totalEmissiveRadiance += ${white ? "vec3(1.05, 0.56, 0.16)" : "vec3(1.20, 0.52, 0.10)"} * ring * ring * vShow.x;
  float band = exp(-pow((dot(vStone.xz, vec2(0.78, 0.62)) - (vShow.y * 2.8 - 1.4)) * 4.2, 2.0)) * step(0.001, vShow.y) * step(vShow.y, 0.999);
  totalEmissiveRadiance += vec3(1.0, ${white ? "0.80, 0.52" : "0.60, 0.24"}) * band * (${white ? "0.16 + 0.3" : "0.055 + 0.26"} * min(1.0, vShow.x * 2.0));
}`;

/** The shape of a stone: a lens with a round edge, flatter on top than a ball. */
function lens(radius: number, lift: number, compact: boolean) {
  const steps = compact ? 14 : 22, points = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps - 0.5) * Math.PI;
    return new THREE.Vector2(Math.max(0, Math.cos(a)) ** 0.86 * radius, Math.sign(a) * Math.abs(Math.sin(a)) ** 1.12 * lift);
  });
  return new THREE.LatheGeometry(points, compact ? 36 : 56);
}

/** Slate and shell, and the stones that stand on the board. Those of one colour are drawn in a single call. */
export function createStones(stage: Stage, cell: number, total: number) {
  const { scene, compact, own } = stage, radius = cell * 0.475, lift = radius * 0.43;
  function material(white: boolean, ghost = false) {
    const made = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: white ? 0.28 : 0.12, clearcoatRoughness: white ? 0.34 : 0.5 }), white ? "shell" : "stone", { depth: 0.35, ...(white ? { scatter: 0xff9c6a } : {}) });
    if (ghost) { made.transparent = true; made.depthWrite = false; made.opacity = 0.999; }
    made.userData.first = made.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.vertexShader = `attribute vec4 luck, show;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\nvStone = position / vec3(${radius.toFixed(5)}, ${lift.toFixed(5)}, ${radius.toFixed(5)}); vLuck = luck; vShow = show;`);
      shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${hash}\nvoid main() {`)
        .replace("#include <map_fragment>", `${skin(white)}\n${ghost ? "diffuseColor.a *= vShow.w;" : "diffuseColor.rgb *= vShow.w;"}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = stoneRough;")
        .replace("#include <emissivemap_fragment>", ghost ? "#include <emissivemap_fragment>" : shine(white))
        // What shines says so to the last pass, which lets only that glow.
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>${ghost ? "" : "\ngl_FragColor.a += 0.5 * vShow.x * smoothstep(0.7, 0.95, stoneEdge);"}`);
    };
    made.customProgramCacheKey = () => `gomoku stone ${white} ${ghost} ${cell}`;
    return made;
  }
  const finishes = { b: material(false), w: material(true) }, clear = { b: material(false, true), w: material(true, true) };
  own([...Object.values(finishes), ...Object.values(clear)]);
  const blank = lens(radius, lift, compact), parts = { b: [{ geometry: blank, material: finishes.b }], w: [{ geometry: blank, material: finishes.w }] };
  /** What the bowls and the layout ask for. */
  const pieces: PieceSet = { codes: ["b", "w"], parts: code => parts[code as "b" | "w"], lift, rest: () => upright, height: () => lift * 2, reach: radius };

  const pile = (made: THREE.Material, count: number, ghost: boolean) => {
    const geometry = lens(radius, lift, compact), luck = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), show = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("luck", luck);
    geometry.setAttribute("show", show);
    const mesh = new THREE.InstancedMesh(geometry, made, count);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = !ghost;
    mesh.userData.moves = true;
    if (ghost) mesh.renderOrder = 2;
    scene.add(mesh);
    return { mesh, luck, show };
  };
  const piles = { b: pile(finishes.b, total, false), w: pile(finishes.w, total, false) }, ghosts = { b: pile(clear.b, 6, true), w: pile(clear.w, 6, true) };
  const place = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3();
  function lay({ mesh, luck, show }: ReturnType<typeof pile>, stones: Stone[], point: (i: number, y: number) => THREE.Vector3, alpha: (stone: Stone) => number) {
    mesh.count = Math.min(stones.length, luck.count);
    for (let k = 0; k < mesh.count; k++) {
      const stone = stones[k], { cell: i } = stone;
      at.copy(point(i, lift + stone.y));
      at.x += stone.x; at.z += stone.z;
      mesh.setMatrixAt(k, place.compose(at, turn.setFromAxisAngle(up, 0), size.setScalar(stone.scale)));
      luck.setXYZW(k, luckOf(i, 1), luckOf(i, 2), luckOf(i, 3), luckOf(i, 4));
      show.setXYZW(k, stone.rim, stone.sweep, stone.gone, alpha(stone));
    }
    mesh.instanceMatrix.needsUpdate = luck.needsUpdate = show.needsUpdate = true;
    mesh.boundingSphere = null;
  }
  return {
    pieces, lift, radius,
    lay(stones: Stone[], point: (i: number, y: number) => THREE.Vector3) {
      for (const code of ["b", "w"] as const) lay(piles[code], stones.filter(stone => stone.code === code), point, stone => stone.bright);
    },
    /** Stones that are only being thought of. `bright` is how much of them is seen. */
    dream(stones: Stone[], point: (i: number, y: number) => THREE.Vector3) {
      for (const code of ["b", "w"] as const) lay(ghosts[code], stones.filter(stone => stone.code === code), point, stone => stone.bright);
    },
  };
}
export type Stones = ReturnType<typeof createStones>;
