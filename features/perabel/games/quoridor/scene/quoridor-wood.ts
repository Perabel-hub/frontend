import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { coats, GOLD } from "@/features/perabel/games/quoridor/quoridor-config";
import { reaches } from "@/features/perabel/games/quoridor/quoridor-state";
import { BLOCK, INNER, OUTER, FRAME, RIM, THICK, type QuoridorLayout } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { leaf } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/**
 * Two woods, each in one picture that is painted once: its colour, and in the fourth part how high its grain stands.
 * Walnut is dark with a lively figure, maple is pale and quiet. The grain runs from left to right.
 */
const plank = (walnut: boolean) => /* glsl */ `
varying vec2 vUv; ${noise}
float n2(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), u.x), u.y); }
float fbm2(vec2 p) { float sum = 0.0, part = 0.5; for (int i = 0; i < 5; i++) { sum += n2(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; part *= 0.5; } return sum; }
vec3 tone(int hex) { return pow(vec3(float(hex >> 16 & 255), float(hex >> 8 & 255), float(hex & 255)) / 255.0, vec3(2.2)); }
void main() {
  vec2 p = vUv * 10.0;
  float sway = fbm2(p * vec2(0.22, 0.6) + 7.0) - 0.48, slow = fbm2(p * vec2(0.13, 0.4) + 31.0) - 0.48;
  float across = p.y + sway * ${walnut ? "1.7" : "0.9"} + slow * ${walnut ? "2.2" : "1.0"};
  float ring = across * ${walnut ? "2.3" : "2.9"} + 1.3 * n2(vec2(across * 0.6, 3.0)), year = floor(ring), turn = fract(ring), luck = hash12(vec2(year, 5.0));
  float late = smoothstep(0.2, 0.85, turn) * (1.0 - smoothstep(0.9, 1.0, turn)) * (0.35 + 0.65 * luck);
  float fibre = n2(vec2(p.x * 1.6 + luck * 7.0, (p.y + sway * 0.5) * 72.0)) * 0.6 + n2(vec2(p.x * 3.1, p.y * 150.0)) * 0.4;
  float pore = smoothstep(0.68, 0.92, n2(vec2(p.x * 4.6 + 13.0, (p.y + sway * 0.4) * 92.0))) * (0.35 + 0.65 * (1.0 - turn));
  float cloud = fbm2(p * vec2(0.35, 0.7) + 51.0), flame = n2(vec2(p.x * 2.2 + fbm2(p * 0.8) * 2.0, p.y * 0.5)), fleck = smoothstep(0.78, 0.95, n2(p * vec2(9.0, 30.0) + 3.0));
${walnut ? /* glsl */ `
  vec3 c = mix(tone(0x5A3520), tone(0x7D4E2E), smoothstep(0.25, 0.72, cloud));
  c = mix(c, tone(0x351C10), late * 0.72); c = mix(c, tone(0x93613A), 0.26 * smoothstep(0.5, 0.95, flame) * (1.0 - late));
  c *= 0.9 + 0.2 * fibre; c = mix(c, tone(0x24120A), pore * 0.55);
  float high = 0.5 + 0.18 * (fibre - 0.5) - 0.16 * late - 0.36 * pore;` : /* glsl */ `
  vec3 c = mix(tone(0xCFA56C), tone(0xE0BE88), smoothstep(0.25, 0.72, cloud));
  c = mix(c, tone(0xAE7F48), late * 0.46); c = mix(c, tone(0xEBCFA0), 0.24 * smoothstep(0.5, 0.95, flame) * (1.0 - late));
  c *= 0.945 + 0.11 * fibre; c = mix(c, tone(0x9A6C3B), pore * 0.26 + fleck * 0.14);
  float high = 0.5 + 0.13 * (fibre - 0.5) - 0.12 * late - 0.22 * pore;`}
  gl_FragColor = vec4(c, high);
}`;
/** Shared by everything of wood: one look into a picture, from above, from the side or at the sawn end. */
export const grain = /* glsl */ `
/** p lies along, up and across the grain; n tells which face this is. */
vec2 grainUv(vec3 p, vec3 n, vec2 shift) { vec3 a = abs(n); return (a.y > max(a.x, a.z) ? p.xz : a.z > a.x ? vec2(p.x, p.y + 1.7) : vec2(p.y * 0.35, p.z + p.y * 0.2)) * 0.1 + shift; }
/** Oil sinks into what lies deep in the grain and darkens it. */
vec4 wood(sampler2D map, vec2 uv) { vec4 c = texture2D(map, uv); return vec4(c.rgb * (0.1 + 1.25 * c.a), c.a); }
/** How the height of the grain bends the light, in the two directions of the picture. */
vec2 slope(sampler2D map, vec2 uv, float here) { const float e = 1.0 / 1400.0; return vec2(here - texture2D(map, uv + vec2(e, 0.0)).a, here - texture2D(map, uv + vec2(0.0, e)).a); }`;

/** What the lights that run over the whole table need to know. Every finish reads the same ones. */
export function createLights() {
  return { /** A band of light from the back left to the front right. */ sweep: { value: -2 }, sweepPower: { value: 0 }, /** A glint that goes round the brass once, as an angle. */ round: { value: 0 }, roundPower: { value: 0 }, brassGlow: { value: 0 } };
}
export type Lights = ReturnType<typeof createLights>;
export const lightPars = "uniform float sweep, sweepPower, round_, roundPower, brassGlow;";
const lit = /* glsl */ `
float passing(vec3 at) { return sweepPower * exp(-pow((dot(at.xz, vec2(0.078, 0.062)) - sweep) * 5.0, 2.0)); }
float circling(vec3 at) { float way = atan(at.z, at.x), off = mod(way - round_ + 9.42478, 6.28318) - 3.14159; return roundPower * (exp(-off * off * 26.0) + 0.35 * exp(-max(-off, 0.0) * 3.0) * step(off, 0.0)); }`;

export type Finish = {
  /** Further names handed from corner to pixel, what is done for each corner, and the code for the colour, the gloss, and the light. */
  given?: string; corner?: string; pars?: string; colour: string; rough?: string; metal?: string; bend?: string; light?: string; glow?: string; uniforms?: Record<string, THREE.IUniform>;
};
/** Puts the code of a finish of its own into a material of the engine, in a way that the rest of the table can add to. */
export function finishOf<M extends THREE.MeshStandardMaterial>(material: M, key: string, { given = "", corner = "", pars = "", colour, rough, metal, bend, light, glow, uniforms = {} }: Finish): M {
  const shared = `varying vec3 vAt, vUp, vPlace, vEx, vEy, vEz; ${given}`;
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    const names = shared.replace(/attribute [^;]*;/g, "");
    shader.vertexShader = `${shared}\n${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      mat3 own_ = mat3(instanceMatrix); vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;
      #else
      mat3 own_ = mat3(1.0); vPlace = position;
      #endif
      vAt = position; vUp = normal; vEx = normalize(normalMatrix * own_ * vec3(1.0, 0.0, 0.0)); vEy = normalize(normalMatrix * own_ * vec3(0.0, 1.0, 0.0)); vEz = normalize(normalMatrix * own_ * vec3(0.0, 0.0, 1.0));
      ${corner}`);
    let fragment = `${names}\n${shader.fragmentShader}`.replace("void main() {", `${noise}\n${grain}\n${pars}\nvoid main() {`).replace("#include <map_fragment>", `{ ${colour} }`);
    if (rough) fragment = fragment.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n{ ${rough} }`);
    if (metal) fragment = fragment.replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n{ ${metal} }`);
    if (bend) fragment = fragment.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{ ${bend} }`);
    if (light) fragment = fragment.replace("#include <emissivemap_fragment>", `{ ${light} }`);
    if (glow) fragment = fragment.replace("#include <dithering_fragment>", `#include <dithering_fragment>\n#ifdef OPAQUE\n{ ${glow} }\n#endif`);
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = () => `quoridor ${key}`;
  return material;
}
/** The lamps of the table are warm and strong; this keeps the woods as they were mixed. */
export const LAMP = "vec3(0.86, 0.80, 0.76)";

/** The frame round the cells: a profile that is led round a square, so its corners are mitred inside and round outside. */
function frame(compact: boolean) {
  const flat = [0, 1] as const, w = FRAME;
  const rows: [out: number, high: number, no: number, ny: number][] = [
    [0, -BLOCK, -1, 0], [0, RIM - 0.045, -1, 0], [0.013, RIM - 0.016, -0.72, 0.7], [0.045, RIM, ...flat], [w - 0.17, RIM, ...flat], [w - 0.1, RIM - 0.014, 0.36, 0.93], [w - 0.035, RIM - 0.06, 0.78, 0.62], [w, RIM - 0.15, 1, 0.05], [w, -THICK + 0.14, 1, 0], [w - 0.02, -THICK + 0.05, 0.86, -0.5], [w - 0.06, -THICK, 0.3, -0.95],
  ];
  const bends = compact ? 5 : 9, path: [x: number, z: number, nx: number, nz: number][] = [];
  for (let side = 0; side < 4; side++) for (let i = 0; i <= bends; i++) {
    // The inner corner, and round it a quarter of a circle whose radius is the way outwards
    const angle = Math.PI / 2 * side + Math.PI / 2 * i / bends, turn = Math.PI / 2 * side + Math.PI / 4, cx = Math.sign(Math.cos(turn)) * INNER, cz = Math.sign(Math.sin(turn)) * INNER;
    path.push([cx, cz, Math.cos(angle), Math.sin(angle)]);
  }
  const place: number[] = [], normal: number[] = [], index: number[] = [], n = path.length, m = rows.length;
  for (const [cx, cz, nx, nz] of path) for (const [out, high, no, ny] of rows) { place.push(cx + nx * out, high, cz + nz * out); normal.push(nx * no, ny, nz * no); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = (i + 1) % n * m + j; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(place, 3)); made.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)); made.setIndex(index);
  return made;
}
const bare = (shape: THREE.BufferGeometry) => { const made = shape.index ? shape.toNonIndexed() : shape; for (const name of Object.keys(made.attributes)) if (name !== "position" && name !== "normal") made.deleteAttribute(name); return made; };
const join = (shapes: THREE.BufferGeometry[]) => { const bared = shapes.map(bare), made = mergeGeometries(bared); for (const shape of [...shapes, ...bared]) shape.dispose(); return made; };
/** A thin band along the edge of a rectangle with round corners, lying flat. */
function band(w: number, d: number, wide: number, corner: number, bends = 6) {
  const shape = new THREE.Shape(), hole = new THREE.Path(), trace = (path: THREE.Path, a: number, b: number, r: number) => { path.moveTo(-a + r, -b); path.lineTo(a - r, -b); path.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); path.lineTo(a, b - r); path.absarc(a - r, b - r, r, 0, Math.PI / 2, false); path.lineTo(-a + r, b); path.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); path.lineTo(-a, -b + r); path.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false); };
  trace(shape, w / 2, d / 2, corner); trace(hole, w / 2 - wide, d / 2 - wide, Math.max(0.005, corner - wide)); shape.holes.push(hole);
  return new THREE.ShapeGeometry(shape, bends).rotateX(-Math.PI / 2);
}

/** Everything that stays where it is: blocks, frame, rails, brass and the sides to be reached. */
export function createBoard({ bake, compact, graphics, own }: Stage, parent: THREE.Object3D, layout: QuoridorLayout, lights: Lights) {
  const { size, cell, rails, at, total } = layout, wide = compact && !graphics.colorGrade ? 1024 : 2048, fine = graphics.textures;
  const walnut = bake(plank(true), wide, true), maple = bake(plank(false), wide, true);
  const shared = { ...{ sweep: lights.sweep, sweepPower: lights.sweepPower, round_: lights.round, roundPower: lights.roundPower, brassGlow: lights.brassGlow }, walnut: { value: walnut.texture }, maple: { value: maple.texture } };
  const meshes: THREE.Mesh[] = [], materials: THREE.Material[] = [], random = (i: number, k = 1) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
  function put<M extends THREE.Mesh>(mesh: M, shadow = true) { mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh); meshes.push(mesh); materials.push(mesh.material as THREE.Material); return mesh; }

  // The dark wood: the frame, the floor of the grooves and the rails of the players
  const dark = finishOf(madeOf(new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: fine ? 0.35 : 0, clearcoatRoughness: 0.3 }), "plain", { depth: 0, mirror: 0.07 }), "walnut", {
    uniforms: shared, pars: `uniform sampler2D walnut; ${lightPars} ${lit} float high_; vec2 uv_; bool cross_;`,
    colour: /* glsl */ `
      float out_ = max(abs(vAt.x), abs(vAt.z)); bool rail = abs(vAt.z) > ${(OUTER + 0.04).toFixed(3)}, floor_ = vAt.y < ${(-BLOCK + 0.004).toFixed(3)} && out_ < ${INNER.toFixed(3)} && vUp.y > 0.9;
      // The grain follows each beam of the frame, and two beams meet in a mitre.
      cross_ = !rail && abs(vAt.x) > abs(vAt.z); vec3 p = cross_ ? vAt.zyx : vAt, n = cross_ ? vUp.zyx : vUp;
      vec2 shift = rail ? vec2(0.37, 0.21 + step(0.0, vAt.z) * 0.4 + step(0.0, vAt.x) * 0.13) : cross_ ? vec2(0.61, 0.3 * sign(vAt.x)) : vec2(0.13, 0.17 * sign(vAt.z));
      uv_ = grainUv(p, n, shift); vec4 timber = wood(walnut, uv_); high_ = timber.a; vec3 c = timber.rgb * 0.92;
      if (!rail && out_ > ${INNER.toFixed(3)} && vUp.y > 0.5) { float mitre = abs(abs(vAt.x) - abs(vAt.z)) * 0.7071, w = fwidth(mitre) + 1e-4; c *= 1.0 - 0.7 * (1.0 - smoothstep(0.005, 0.008 + w, mitre)); }
      // Edges that hands have polished are a little paler; the foot of everything is dark.
      float bevel = smoothstep(0.99, 0.75, vUp.y) * smoothstep(0.1, 0.5, vUp.y); c *= 1.0 + 0.45 * bevel;
      c *= mix(0.35, 1.0, smoothstep(${(-THICK).toFixed(3)}, ${(-THICK + 0.3).toFixed(3)}, vAt.y));
      if (floor_) c *= 0.16; else if (out_ < ${(INNER + 0.01).toFixed(3)} && abs(vUp.y) < 0.5) c *= mix(0.2, 0.9, smoothstep(${(-BLOCK).toFixed(3)}, 0.03, vAt.y));
      diffuseColor.rgb = c * ${LAMP};`,
    rough: "roughnessFactor = clamp(0.5 - 0.3 * (high_ - 0.42) + 0.12 * noise3(vAt * 1.7), 0.25, 0.9);",
    bend: "vec2 s = slope(walnut, uv_, high_) * 1.3; normal = normalize(normal - (cross_ ? vEz : vEx) * s.x + (abs(vUp.y) > 0.5 ? (cross_ ? vEx : vEz) : vEy) * s.y * (abs(vUp.y) > 0.5 ? -1.0 : 1.0));",
    light: "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * passing(vAt) * 1.5;",
  });
  const floor = leaf(INNER * 2, INNER * 2, 0.01).translate(0, -BLOCK, 0), rail = rails.map(({ x, z, w, d, top }) => new RoundedBoxGeometry(w, THICK + top, d, compact ? 2 : 4, 0.07).translate(x, (top - THICK) / 2, z));
  put(new THREE.Mesh(join([frame(compact), floor, ...rail]), dark));

  // The slots of the rails, cut so deep that no light reaches their floor
  const { long, thin } = layout.wall, cuts = rails.flatMap(({ slots, top, scale }) => slots.map(({ x, z }) => leaf(long * scale + 0.05, thin * scale + 0.035, 0.03).translate(x, top + 0.0035, z)));
  if (cuts.length) put(new THREE.Mesh(join(cuts), madeOf(new THREE.MeshStandardMaterial({ color: 0x0d0603, roughness: 0.95, envMapIntensity: 0.2 }), "plain", { depth: 0 })), false);

  const brass = finishOf(madeOf(new THREE.MeshStandardMaterial({ color: 0xc79a4b, roughness: 0.3, metalness: 0.88 }), "plain", { depth: 0 }), "brass", {
    uniforms: shared, pars: `${lightPars} ${lit} float worn_;`, colour: "worn_ = noise3(vec3(vAt.xz * 3.0, 1.0)); diffuseColor.rgb *= 0.86 + 0.22 * worn_;", rough: "roughnessFactor = 0.24 + 0.2 * worn_;",
    light: "float l_ = passing(vAt) * 1.3 + (abs(vAt.z) < 5.02 ? circling(vAt) * 1.5 + brassGlow : 0.0); totalEmissiveRadiance += vec3(1.0, 0.74, 0.36) * l_;",
    glow: "gl_FragColor.a += min(0.5, 0.25 * (passing(vAt) + (abs(vAt.z) < 5.02 ? circling(vAt) + brassGlow : 0.0)));",
  });
  const lines = [band(OUTER * 2 - 0.24, OUTER * 2 - 0.24, 0.026, 0.34).translate(0, RIM + 0.0035, 0), band(INNER * 2 + 0.11, INNER * 2 + 0.11, 0.014, 0.03).translate(0, RIM + 0.0035, 0)];
  for (const { x, z, w, d, top, rack, slots } of rails) { lines.push(band(w - 0.11, d - 0.11, 0.016, 0.06).translate(x, top + 0.0035, z)); if (slots.length) lines.push(band(rack.w + 0.04, d - 0.17, 0.01, 0.05).translate(rack.x, top + 0.0037, z)); }
  put(new THREE.Mesh(join(lines), brass), false);

  // The blocks: each is another piece of the plank, cut lengthwise or across, a touch lighter or darker than the next
  const block = new RoundedBoxGeometry(cell, BLOCK + 0.02, cell, compact ? 2 : 3, Math.min(0.038, cell * 0.05)).translate(0, -(BLOCK + 0.02) / 2, 0), cells = size * size;
  const luck = new Float32Array(cells * 4), goal = new Float32Array(cells * 4), tint = new THREE.Color();
  for (let i = 0; i < cells; i++) {
    const owners = layout.goals.flatMap((to, seat) => (reaches(i, to, size) ? [seat] : [])), across = (i % size + Math.floor(i / size)) % 2;
    luck.set([random(i), random(i, 2), random(i, 3) - 0.5, across], i * 4);
    // A corner that two players want belongs to neither.
    if (owners.length === 1) goal.set([...tint.set(coats[owners[0] % coats.length]).toArray(), 1], i * 4);
  }
  block.setAttribute("aLuck", new THREE.InstancedBufferAttribute(luck, 4)); block.setAttribute("aGoal", new THREE.InstancedBufferAttribute(goal, 4));
  const pale = finishOf(madeOf(new THREE.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: fine ? 0.22 : 0, clearcoatRoughness: 0.34 }), "plain", { depth: 0, mirror: 0.06 }), "maple", {
    uniforms: { ...shared, half_: { value: cell / 2 } }, given: "attribute vec4 aLuck, aGoal; varying vec4 vLuck, vGoal;", corner: "vLuck = aLuck; vGoal = aGoal;",
    pars: `uniform sampler2D maple; uniform float half_; ${lightPars} ${lit} float high_; vec2 uv_; bool cross_;`,
    colour: /* glsl */ `
      cross_ = vLuck.w > 0.5; vec3 p = cross_ ? vec3(vAt.z, vAt.y, vAt.x) : vAt, n = cross_ ? vUp.zyx : vUp;
      uv_ = grainUv(p, n, vLuck.xy * 3.0); vec4 timber = wood(maple, uv_); high_ = timber.a;
      vec3 c = timber.rgb * vec3(0.74, 0.66, 0.56) * (1.0 + 0.075 * vLuck.z) * mix(vec3(1.0), vec3(0.965, 0.945, 0.915), vLuck.w);
      // A goal takes on a breath of its player's colour.
      c = mix(c, c * (0.45 + 1.15 * vGoal.rgb), vGoal.a * 0.5);
      vec2 q = half_ - abs(vAt.xz); float edge = min(q.x, q.y), bevel = smoothstep(0.995, 0.8, vUp.y) * smoothstep(0.1, 0.5, vUp.y);
      c *= 1.0 - 0.14 * exp(-max(edge - 0.03, 0.0) * 22.0); c *= 1.0 + 0.22 * bevel;
      // No lamp reaches far down into the grooves.
      c *= mix(0.1, 1.0, smoothstep(${(-BLOCK).toFixed(3)}, -0.02, vAt.y)); if (vUp.y < 0.5) c *= 0.62;
      diffuseColor.rgb = c * ${LAMP};`,
    rough: "roughnessFactor = clamp(0.5 - 0.35 * (high_ - 0.45) + 0.1 * (noise3(vPlace * 1.3) - 0.5), 0.3, 0.9);",
    bend: "if (vUp.y > 0.5) { vec2 s = slope(maple, uv_, high_) * 1.1; normal = normalize(normal - (cross_ ? vEz : vEx) * s.x - (cross_ ? vEx : vEz) * s.y); }",
    light: "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.7) * passing(vPlace) * 0.7;",
  });
  const blocks = put(new THREE.InstancedMesh(block, pale, cells)), matrix = new THREE.Matrix4();
  for (let i = 0; i < cells; i++) { const { x, z } = at(i); blocks.setMatrixAt(i, matrix.makeTranslation(x, 0, z)); }
  blocks.userData.moves = true;

  // The side each player has to reach: an inlay of their colour between two lines of brass
  const reach = { near: layout.goals.map(() => 0), flow: layout.goals.map(() => -1), power: layout.goals.map(() => 0) }, strip = leaf(1, 1, 0.001), many = layout.goals.length;
  const show = new THREE.InstancedBufferAttribute(new Float32Array(many * 3), 3).setUsage(THREE.DynamicDrawUsage), colour = new THREE.InstancedBufferAttribute(new Float32Array(layout.goals.flatMap((_, seat) => tint.set(coats[seat % coats.length]).toArray())), 3);
  strip.setAttribute("aShow", show); strip.setAttribute("aTone", colour);
  const LONG = INNER * 2 - 0.16, WIDE = 0.17;
  const enamel = finishOf(madeOf(new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0 }), "plain", { depth: 0 }), "goal", {
    uniforms: shared, given: "attribute vec3 aShow, aTone; varying vec3 vShow, vTone; varying vec2 vOn;", corner: `vShow = aShow; vTone = aTone; vOn = position.xz * vec2(${LONG.toFixed(3)}, ${WIDE});`, pars: `${lightPars} ${lit} float metal_, sign_;`,
    colour: /* glsl */ `
      float w = fwidth(vOn.y) + 1e-4, edge = ${(WIDE / 2).toFixed(3)} - abs(vOn.y), end_ = ${(LONG / 2).toFixed(3)} - abs(vOn.x);
      metal_ = 1.0 - smoothstep(0.016, 0.016 + w, min(edge, end_));
      // Small arrows of brass that point off the board, to where this colour wants to go
      float x = mod(vOn.x + 0.5, 1.0) - 0.5, arrow = abs(vOn.y + 0.016 - abs(x) * 0.62) ; sign_ = (1.0 - smoothstep(0.010, 0.010 + w, arrow)) * step(abs(x), 0.062); metal_ = max(metal_, sign_);
      diffuseColor.rgb = mix(vTone * (0.82 + 0.3 * noise3(vec3(vOn * vec2(2.0, 30.0), vTone.r * 9.0))), vec3(0.58, 0.36, 0.11), metal_) * ${LAMP};`,
    rough: "roughnessFactor = mix(0.34 - 0.1 * vShow.x, 0.27, metal_);", metal: "metalnessFactor = metal_ * 0.85;",
    light: /* glsl */ `
      float off = vOn.x / ${(LONG / 2).toFixed(3)} - vShow.y, run = exp(-off * off * 22.0) * vShow.z;
      totalEmissiveRadiance += mix(vTone, vec3(1.0, 0.76, 0.4), 0.25 + 0.6 * metal_) * (0.1 + 0.55 * vShow.x + 1.9 * run + passing(vPlace) * 0.9) + vec3(1.0, 0.74, 0.36) * metal_ * circling(vPlace);`,
    glow: "gl_FragColor.a += min(0.4, 0.3 * vShow.z * exp(-pow(vOn.x / 4.3 - vShow.y, 2.0) * 22.0));",
  });
  const sides = put(new THREE.InstancedMesh(strip, enamel, many), false), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  layout.goals.forEach((to, seat) => { const { x, z } = layout.side(to), far = INNER + 0.155; sides.setMatrixAt(seat, matrix.compose(new THREE.Vector3(x * far, RIM + 0.004, z * far), turn.setFromAxisAngle(up, Math.atan2(-x, -z)), new THREE.Vector3(LONG, 1, WIDE))); });
  sides.userData.moves = true;
  own(materials);
  return {
    walnut: walnut.texture, maple: maple.texture, shared, reach, brass: GOLD, total,
    /** Writes down how the goals look in this picture. */
    draw() { for (let i = 0; i < many; i++) show.setXYZ(i, reach.near[i], reach.flow[i], reach.power[i]); show.needsUpdate = true; },
    dispose() { walnut.dispose(); maple.dispose(); for (const mesh of meshes) if (mesh instanceof THREE.InstancedMesh) mesh.dispose(); },
  };
}
export type Board = ReturnType<typeof createBoard>;
