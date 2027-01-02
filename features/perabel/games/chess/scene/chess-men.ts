import * as THREE from "three";
import { feet, heights, kinds, loadCarvings, readCarvings, shapeOf, type Kind } from "@/features/perabel/games/chess/scene/chess-shapes";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** One chessman as it is seen in this picture. */
export type Man = {
  code: string;
  at: THREE.Vector3; turn: THREE.Quaternion; scale: number;
  /** A number of its own, from which its grain follows. */
  luck: number;
  /** Light at its outline, and how red instead of gold it is. */
  rim: number; red: number;
  /** Where a band of light is on its way up (0 is none). */
  sweep: number;
  /** How much of it has crumbled away. With `melt` it goes from the foot to the top and its edge glows. */
  gone: number; melt: number;
  /** How bright it is, and how much of it is seen at all. */
  bright: number; seen: number;
};
export const upright = new THREE.Quaternion();
/** The horse is seen from the side and turns its head a little to the player, so that muzzle, eye and mane are told apart. */
const facing = (code: string) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), code.toLowerCase() === "n" ? -Math.PI * 0.84 : 0);
export const kindOf = (code: string) => code.toLowerCase() as Kind;
export const isWhite = (code: string) => code !== code.toLowerCase();

const given = "varying vec3 vMan, vGrain; varying vec2 vMade; varying vec4 vShow, vMore;";
const noise = /* glsl */ `
float mHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float mNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(mHash(i), mHash(i + e.yxx), u.x), mix(mHash(i + e.xyx), mHash(i + e.yyx), u.x), u.y), mix(mix(mHash(i + e.xxy), mHash(i + e.yxy), u.x), mix(mHash(i + e.xyy), mHash(i + e.yyy), u.x), u.y), u.z); }
float manRough, manEdge, manMetal;`;
/** Wood that was cut along the trunk and then turned: its rings cross the body as long, slowly bending stripes. */
const skin = (white: boolean) => /* glsl */ `
manMetal = smoothstep(0.35, 0.65, vMade.x); manEdge = 0.0;
if (vShow.z > 0.0) {
  float crumb = mNoise(vMan * 9.0 + vGrain * 3.0) * 0.62 + mNoise(vMan * 27.0) * 0.38;
  float line = mix(crumb, vMan.y * 0.62 + crumb * 0.34, vMore.y), left = line - vShow.z * mix(1.05, 1.32, vMore.y);
  if (left < 0.0) discard;
  manEdge = smoothstep(0.075, 0.0, left);
}
float bend = mNoise(vGrain * vec3(2.4, 0.7, 2.4)), ring = (length(vGrain.xz + vec2(0.9, 0.35)) + bend * 0.11) * 15.0, turn = fract(ring);
float late = smoothstep(0.15, 0.85, turn) * (1.0 - smoothstep(0.88, 1.0, turn)), fibre = mNoise(vGrain * vec3(88.0, 5.0, 88.0)), pore = smoothstep(0.74, 0.95, mNoise(vGrain * vec3(70.0, 8.0, 70.0) + 7.0));
float cloud = mNoise(vGrain * vec3(1.7, 1.1, 1.7) + 11.0);
${white
    ? "vec3 timber = mix(vec3(0.585, 0.438, 0.262), vec3(0.655, 0.512, 0.325), cloud); timber = mix(timber, vec3(0.47, 0.315, 0.158), late * 0.42); timber *= 0.94 + 0.12 * fibre; timber = mix(timber, vec3(0.34, 0.2, 0.095), pore * 0.2);\nmanRough = 0.37 + 0.1 * (fibre - 0.5) + 0.06 * late;"
    : "vec3 timber = mix(vec3(0.0300, 0.0165, 0.0112), vec3(0.0455, 0.0245, 0.0155), cloud); timber = mix(timber, vec3(0.0135, 0.0078, 0.0062), late * 0.6); timber *= 0.86 + 0.3 * fibre; timber = mix(timber, vec3(0.0085, 0.005, 0.004), pore * 0.5);\nmanRough = 0.33 + 0.12 * (fibre - 0.5) + 0.05 * late;"}
// Hands and polish leave more wax on what stands out and less in the grooves
float deep = 1.0 - smoothstep(0.25, 0.92, vMade.y);
timber *= 1.0 - ${white ? "0.62" : "0.55"} * deep; ${white ? "timber = mix(timber, timber * vec3(0.95, 0.72, 0.5), deep * 0.7);" : ""}
manRough = clamp(manRough + 0.22 * deep, 0.2, 0.9);
vec3 brass = mix(vec3(0.60, 0.40, 0.155), vec3(0.70, 0.49, 0.215), cloud) * (1.0 - 0.5 * deep);
timber = mix(timber, brass, manMetal); manRough = mix(manRough, 0.3, manMetal);
diffuseColor.rgb = timber;`;
const shine = (white: boolean) => /* glsl */ `
{
  vec3 seen = normalize(vViewPosition); float rim = 1.0 - saturate(dot(normal, seen)), side = rim * rim * rim;
  // A little light round the outline, so that ${white ? "pale wood stands off the maple" : "dark wood never sinks into a dark square"}
  totalEmissiveRadiance += ${white ? "vec3(0.20, 0.115, 0.045) * side * 0.35" : "vec3(0.30, 0.185, 0.115) * side * 0.5 * smoothstep(0.15, 0.7, vMade.y) + vec3(0.0052, 0.0034, 0.0024)"};
  vec3 warm = mix(vec3(1.15, 0.64, 0.20), vec3(1.05, 0.085, 0.06), vMore.x);
  totalEmissiveRadiance += warm * vShow.x * (0.1 + 1.25 * rim * rim) * ${white ? "0.55" : "0.6"};
  float band = exp(-pow((vMan.y + 0.16 * vMan.x - (vShow.y * 2.1 - 0.3)) * 7.0, 2.0)) * step(0.001, vShow.y) * step(vShow.y, 0.999);
  totalEmissiveRadiance += vec3(1.0, 0.78, 0.45) * band * (${white ? "0.30" : "0.24"} + 0.9 * manMetal);
  totalEmissiveRadiance += vec3(1.5, 0.72, 0.18) * manEdge * (0.35 + 0.95 * vMore.y);
}`;

/** All chessmen of the table, drawn in one call for each kind and colour. */
export function createMen({ scene, graphics, own, compact, wait, invalidate }: Stage, cell: number) {
  const rough = compact || !graphics.textures, codes = kinds.flatMap((kind) => [kind.toUpperCase(), kind]);
  const shapes = Object.fromEntries(kinds.map((kind) => [kind, shapeOf(kind, null, rough)])) as Record<Kind, THREE.BufferGeometry>;
  function material(white: boolean, clear: boolean) {
    const made = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, clearcoat: graphics.textures ? white ? 0.22 : 0.34 : 0, clearcoatRoughness: 0.36, envMapIntensity: white ? 0.9 : 1.25 }), "plain", { depth: 0, ...(white ? { scatter: 0xc8683a } : {}) });
    if (clear) { made.transparent = true; made.opacity = 0.999; }
    made.userData.first = made.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.vertexShader = `attribute vec2 made; attribute vec4 luck, show, more;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMan = position; vMade = made; vShow = show; vMore = more; { float c = cos(luck.x * 6.2832), s = sin(luck.x * 6.2832); vGrain = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) + (luck.yzw - 0.5) * vec3(0.5, 9.0, 0.5); }");
      shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${noise}\nvoid main() {`)
        .replace("#include <map_fragment>", `${skin(white)}\ndiffuseColor.rgb *= vShow.w;${clear ? " diffuseColor.a *= vMore.z;" : ""}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = manRough;")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = manMetal * 0.92;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${shine(white)}`)
        // Only what really shines says so to the last pass, which lets it glow.
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>${clear ? "" : "\ngl_FragColor.a += 0.3 * vShow.x * (1.0 - vMore.x) + 0.55 * manEdge * vMore.y;"}`);
    };
    made.customProgramCacheKey = () => `chessman ${white} ${clear}`;
    return made;
  }
  const finishes = { solid: [material(true, false), material(false, false)], clear: [material(true, true), material(false, true)] };
  own([...finishes.solid, ...finishes.clear]);

  const pile = (code: string, count: number, clear: boolean) => {
    const geometry = new THREE.BufferGeometry(), part = () => new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage), luck = part(), show = part(), more = part();
    const mesh = new THREE.InstancedMesh(geometry, finishes[clear ? "clear" : "solid"][isWhite(code) ? 0 : 1], count);
    mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = !clear; mesh.receiveShadow = true; mesh.userData.moves = true;
    if (clear) mesh.renderOrder = 5;
    scene.add(mesh);
    function dress() { const { attributes, index } = shapes[kindOf(code)]; for (const name of ["position", "normal", "made"]) geometry.setAttribute(name, attributes[name]); geometry.setIndex(index); geometry.setAttribute("luck", luck); geometry.setAttribute("show", show); geometry.setAttribute("more", more); }
    dress();
    return { code, mesh, luck, show, more, count, dress };
  };
  // Pawns can become anything, so there is room for many of each.
  const piles = codes.map((code) => pile(code, 18, false)), ghosts = codes.map((code) => pile(code, 4, true));
  const matrix = new THREE.Matrix4(), size = new THREE.Vector3(), way = new THREE.Quaternion(), face = Object.fromEntries(codes.map((code) => [code, facing(code)]));
  function fill({ mesh, luck, show, more, count, code }: ReturnType<typeof pile>, men: Man[]) {
    mesh.count = Math.min(men.length, count);
    for (let i = 0; i < mesh.count; i++) {
      const man = men[i], l = (k: number) => { const n = Math.sin(man.luck * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
      mesh.setMatrixAt(i, matrix.compose(man.at, way.multiplyQuaternions(man.turn, face[code]), size.setScalar(man.scale * cell)));
      luck.setXYZW(i, l(1), l(2), l(3), l(4)); show.setXYZW(i, man.rim, man.sweep, man.gone, man.bright); more.setXYZW(i, man.red, man.melt, man.seen, 0);
    }
    if (!mesh.count) return;
    mesh.instanceMatrix.needsUpdate = luck.needsUpdate = show.needsUpdate = more.needsUpdate = true;
    mesh.boundingSphere = null;
  }
  let gone = false;
  const ready = wait();
  loadCarvings().then((file) => {
    if (gone) return;
    const carvings = readCarvings(file, rough);
    for (const kind of kinds) if (carvings[kind]) { const before = shapes[kind]; shapes[kind] = shapeOf(kind, carvings, rough); before.dispose(); }
    for (const each of [...piles, ...ghosts]) each.dress();
  }, () => { /* The turned stand-ins stay. */ }).finally(() => { ready(); invalidate(); });
  return {
    lay(men: Man[]) {
      for (const each of piles) fill(each, men.filter(({ code, seen }) => code === each.code && seen >= 1));
      for (const each of ghosts) fill(each, men.filter(({ code, seen }) => code === each.code && seen < 1 && seen > 0.004));
    },
    height: (code: string) => heights[kindOf(code)] * cell, foot: (code: string) => feet[kindOf(code)] * cell,
    dispose() { gone = true; for (const shape of Object.values(shapes)) shape.dispose(); },
  };
}
export type Men = ReturnType<typeof createMen>;
