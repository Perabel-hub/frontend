import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { chance, clamp, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { noise3 } from "@/features/perabel/games/mahjong/cinematic/shaders/noise";

export type Coat = {
  /** The scales, their shade between them, the belly, and the rim of every scale. */ skin: string; shade: string; belly: string; rim: string;
  /** Hair at its root and at its end. */ hair: string; tip: string; eye: string; /** Skin from dull to polished, and how much of it is metal. */ rough?: number; metal?: number; /** Its own light, in the rims and along the back. */ glow?: string;
};
const LINKS = 72, AROUND = 24, ALONG = 300, EYES = "vec3(0.268, 0.345, 0.225)";
/** Turns the strands that Blender has made into hair: a dark root, a light end, every lock of its own tone, and it swings. */
export function hairOf(from: THREE.Material, { hair, tip }: Pick<Coat, "hair" | "tip">, sway: { value: THREE.Vector3 }, time: THREE.IUniform<number>, loose = 1, laid = 0) {
  const made = new THREE.MeshStandardMaterial({ roughness: 0.52, metalness: 0, side: THREE.DoubleSide, vertexColors: false }), root = { value: new THREE.Color(hair) }, end = { value: new THREE.Color(tip) }; made.name = from.name;
  made.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { hairRoot: root, hairEnd: end, sway, time });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 color; varying vec3 lock; uniform vec3 sway; uniform float time;`).replace("#include <begin_vertex>", `#include <begin_vertex>\nlock = color.rgb; float loose = color.r * color.r * ${loose.toFixed(2)}; LAID transformed += loose * (sway * (0.7 + 0.6 * color.g) + 0.09 * vec3(sin(time * 3.1 + color.g * 40.0 + position.z * 2.0), cos(time * 2.6 + color.g * 31.0 + position.z * 2.3), sin(time * 2.2 + color.g * 23.0)));`.replace("LAID", laid ? `float back = pow(color.r, 1.4) * ${laid.toFixed(2)}; transformed.z -= back * 1.1; transformed.xy *= 1.0 - 0.3 * back;` : ""));
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 lock; uniform vec3 hairRoot, hairEnd;").replace("#include <color_fragment>", "diffuseColor.rgb = mix(hairRoot, hairEnd, smoothstep(0.05, 0.95, lock.r + (lock.g - 0.5) * 0.35)) * (0.65 + 0.7 * lock.g) * (0.3 + 0.7 * lock.b);");
  };
  return made;
}
/** Scales that lie on each other like tiles of a roof. Returns their height, and where their edges are. `p` counts scales along and around. */
const scales = /* glsl */ `
vec3 scaleAt(vec2 p) { float best = -1.0, edge = 0.0, own = 0.0; for (int r = 1; r >= -1; r--) { float row = floor(p.x) + float(r), shift = mod(row, 2.0) * 0.5, c = floor(p.y + shift) + 0.5 - shift; vec2 d = vec2(p.x - row, (p.y - c) * 1.72); float far = length(vec2(d.x * 0.84, d.y)); if (far < 1.0 && d.x > -0.15) { float h = 1.0 - far * 0.35 - d.x * 0.36; best = h + (1.0 - smoothstep(0.1, 0.0, 1.0 - far)) * 0.1 - 0.1; edge = smoothstep(0.17, 0.03, 1.0 - far); own = fract(sin(row * 12.9 + c * 78.2) * 43758.5); if (r < 1 || true) return vec3(best, edge, own); } } return vec3(0.0, 1.0, 0.0); }
vec3 bumped(vec3 pos, vec3 n, float h, float much) { vec3 dx = dFdx(pos), dy = dFdy(pos), a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a); vec3 grad = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(det) * n - grad * much); }`;
const spine = /* glsl */ `uniform sampler2D links;
void linkAt(float u, out vec3 p, out vec3 ahead, out vec3 up, out float r) { float x = clamp(u, 0.0, 1.0) * ${(LINKS - 1).toFixed(1)}; int i = int(min(floor(x), ${(LINKS - 2).toFixed(1)})); float f = x - float(i); vec4 a = mix(texelFetch(links, ivec2(i, 0), 0), texelFetch(links, ivec2(i + 1, 0), 0), f); p = a.xyz; r = a.w; ahead = normalize(mix(texelFetch(links, ivec2(i, 1), 0).xyz, texelFetch(links, ivec2(i + 1, 1), 0).xyz, f)); up = normalize(mix(texelFetch(links, ivec2(i, 2), 0).xyz, texelFetch(links, ivec2(i + 1, 2), 0).xyz, f)); up = normalize(up - ahead * dot(up, ahead)); }`;
/** How thick the body is, from the neck to the tail. */
const girth = (u: number) => (0.74 + 0.26 * smooth(clamp(u / 0.22))) * (1 - 0.9 * smooth(clamp((u - 0.42) / 0.58)) * clamp(0.35 + u * 0.65));
export type Way = (s: number, to: THREE.Vector3) => void;
type Move = { /** The path that the whole body follows, and how far the neck has come on it. */ way: Way; at: number; /** From 0 to 1. */ jaw?: number; /** Turns the head away from the path: up and aside. */ nod?: number; turn?: number; roll?: number; /** How strongly the body winds. */ wind?: number; glow?: number; /** The head looks there as far as `gaze` says. */ look?: THREE.Vector3; gaze?: number };

/** A dragon with a sculpted head and feet, and a body that follows any way through space. Hair, whiskers and legs come after its movement. */
export function createDragon(set: Stage, stock: Stock, coat: Coat, { size = 1, long = 15, stout = 1, bare = false }: { /** Of the head, whose length is about 2.5. */ size?: number; long?: number; stout?: number; /** A snake: another head, no hair, no feet. */ bare?: boolean } = {}) {
  const { time } = set, group = new THREE.Group(), R = 0.44 * size * stout, length = long * size, dye = (name: string) => ({ value: new THREE.Color(name) }), colors = { skinTone: dye(coat.skin), shadeTone: dye(coat.shade), bellyTone: dye(coat.belly), rimTone: dye(coat.rim), eyeTone: dye(coat.eye), glowTone: dye(coat.glow ?? "#000"), glowing: { value: 0 }, polish: { value: new THREE.Vector2(coat.rough ?? 0.42, coat.metal ?? 0.25) } };
  const data = new Float32Array(LINKS * 3 * 4), links = new THREE.DataTexture(data, LINKS, 3, THREE.RGBAFormat, THREE.FloatType); set.scene.add(group);
  const common = { links: { value: links }, time, ...colors }, sheen = `totalEmissiveRadiance += glowTone * glowing * (rimmed * 0.55 + 0.22 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0));`;
  // --- Body
  const body = new THREE.BufferGeometry(), spots: number[] = [], index: number[] = []; let along = 0;
  for (let i = 0; i <= ALONG; i++) { const u = i / ALONG; if (i) along += length / ALONG / (girth(u) * R); for (let k = 0; k <= AROUND; k++) { spots.push(u, k / AROUND, along); if (i < ALONG && k < AROUND) { const a = i * (AROUND + 1) + k, b = a + AROUND + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } } }
  body.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); body.setIndex(index);
  const place = `float turnBy = position.y * 6.2832, across = sin(turnBy), high = cos(turnBy), thick = 1.0; vec3 mid, ahead, up; float r; linkAt(position.x, mid, ahead, up, r); vec3 side = cross(up, ahead); thick += 0.13 * smoothstep(0.8, 1.0, high) - 0.07 * smoothstep(0.5, 1.0, -high); vec3 outward = normalize(side * across + up * high);`;
  const skin = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
  skin.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, common);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${spine}\nvarying vec3 body;`).replace("#include <beginnormal_vertex>", `${place} vec3 objectNormal = outward;`).replace("#include <begin_vertex>", "vec3 transformed = mid + outward * r * thick; body = position;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${noise3}${scales}\nvarying vec3 body; uniform vec3 skinTone, shadeTone, bellyTone, rimTone, glowTone; uniform vec2 polish; uniform float glowing; float rimmed = 0.0, height = 0.0, dull = 0.0;`)
      .replace("#include <map_fragment>", `float around = body.y, low = smoothstep(0.33, 0.355, 0.5 - abs(around - 0.5)); vec2 grid = vec2(body.z * 2.05, around * 22.0); vec3 one = scaleAt(grid); float fine = cxNoise(vec3(grid * 3.0, 1.0));
        float plate = fract(body.z * 1.25), groove = smoothstep(0.0, 0.1, plate) * (1.0 - smoothstep(0.9, 1.0, plate)), ridge = 1.0 - smoothstep(0.02, 0.075, 0.5 - abs(around - 0.5));
        rimmed = one.y * (1.0 - low); height = mix(one.x, groove * 0.75 + 0.1 * sin(around * 120.0) * 0.2, low); float lone = mix(0.72, 1.22, one.z), cloudy = cxFbm(vec3(body.z * 0.35, around * 5.0, 3.0));
        vec3 dressed = mix(shadeTone, skinTone, smoothstep(0.3, 0.95, one.x)) * lone * mix(0.7, 1.2, cloudy); dressed = mix(dressed, shadeTone, ridge * 0.65); dressed = mix(dressed, rimTone, rimmed * 0.8); dressed = mix(dressed, bellyTone * (0.35 + 0.65 * groove) * (0.85 + 0.25 * fine), low); diffuseColor.rgb = dressed; dull = fine;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(polish.x + 0.18 * dull - 0.12 * rimmed + 0.1 * low, 0.08, 1.0);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = mix(polish.y, 0.85, rimmed * 0.7) * (1.0 - low * 0.8);")
      .replace("#include <normal_fragment_maps>", `float away = smoothstep(0.9, 0.25, fwidth(grid.y)); normal = bumped(-vViewPosition, normal, height, ${(R * 0.17).toFixed(4)} * away);`).replace("#include <emissivemap_fragment>", sheen);
  };
  const shadowed = (head: string, move: string) => { const made = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); made.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, common); shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${spine}${head}`).replace("#include <begin_vertex>", move); }; return made; };
  const trunk = new THREE.Mesh(body, skin); trunk.customDepthMaterial = shadowed("", `${place} vec3 transformed = mid + outward * r * thick;`); trunk.frustumCulled = false; trunk.castShadow = trunk.receiveShadow = true; group.add(trunk);
  // --- Hair along the back and at the tail: every lock lies over the body and runs with it
  const strands: number[] = [], own: number[] = [], hairs: number[] = [], STEPS = 7, backs = Math.round(190 * Math.max(0.5, set.tier.specks)), tails = 90;
  for (let n = 0; n < backs + tails; n++) {
    const tail = n >= backs, j = tail ? n - backs : n, u = tail ? 0.93 + 0.07 * chance(j, 1) : 0.02 + 0.93 * (j + chance(n, 1)) / backs, first = strands.length / 3, a = tail ? chance(j, 2) * 6.28 : (chance(n, 2) - 0.5) * 0.42, tall = tail ? 1.7 + 1.9 * chance(j, 3) : (1.05 - 0.55 * u) * (0.8 + 0.7 * chance(n, 3));
    for (let i = 0; i <= STEPS; i++) for (let k = 0; k < 4; k++) { strands.push(u, i / STEPS, k / 4 * 6.2832); own.push(a, tall, chance(n, 4), tail ? 1 : 0); if (i < STEPS) { const p = first + i * 4 + k, q = first + i * 4 + (k + 1) % 4; hairs.push(p, q, p + 4, p + 4, q, q + 4); } }
  }
  const fur = new THREE.BufferGeometry(); fur.setAttribute("position", new THREE.Float32BufferAttribute(strands, 3)); fur.setAttribute("own", new THREE.Float32BufferAttribute(own, 4)); fur.setIndex(hairs);
  const comb = `float w = position.y, tail = own.w; vec3 mid, ahead, up; float r; float back = own.y * ${(R * 1.5).toFixed(3)} * w; linkAt(position.x + back * 0.86 / ${length.toFixed(2)}, mid, ahead, up, r); float over = max(0.0, position.x + back * 0.86 / ${length.toFixed(2)} - 1.0) * ${length.toFixed(2)}; vec3 side = cross(up, ahead), root, d1, d2; float r0; linkAt(position.x, root, d1, d2, r0);
    float waveBy = sin(time * 3.2 + own.z * 9.0 - position.x * 34.0 - w * 2.6) * w * w * ${(R * 0.34).toFixed(4)}; vec3 outward = normalize(side * sin(own.x) + up * cos(own.x)); float lift = mix(r * 0.95 + ${(R * 0.62).toFixed(3)} * own.y * sin(w * 2.3) * (1.0 - 0.25 * w), r * 0.7 + ${(R * 0.75).toFixed(3)} * sin(w * 2.6) * (0.3 + own.z), tail);
    vec3 spot = mid - ahead * over + outward * lift + side * waveBy + up * waveBy * tail * 0.8; float fat = ${(R * 0.115).toFixed(4)} * (0.7 + 0.8 * own.z) * (0.5 + 1.3 * sin(min(1.0, w * 0.85 + 0.16) * 3.1416)) * (1.0 - w * w * w) + 0.0006; vec3 round = side * cos(position.z) + outward * sin(position.z) * 0.5;`;
  const mane = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), hairy = { hairRoot: dye(coat.hair), hairEnd: dye(coat.tip) };
  mane.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, common, hairy);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${spine}\nattribute vec4 own; varying vec3 lock; uniform float time;`).replace("#include <beginnormal_vertex>", `${comb} vec3 objectNormal = normalize(round + 0.4 * outward);`).replace("#include <begin_vertex>", "vec3 transformed = spot + round * fat; lock = vec3(w, own.z, 1.0);");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 lock; uniform vec3 hairRoot, hairEnd, glowTone; uniform float glowing;").replace("#include <color_fragment>", "diffuseColor.rgb = mix(hairRoot, hairEnd, smoothstep(0.1, 1.0, lock.x + (lock.y - 0.5) * 0.4)) * (0.6 + 0.7 * lock.y) * (0.45 + 0.55 * smoothstep(0.0, 0.35, lock.x));").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += glowTone * glowing * lock.x * 0.5;");
  };
  const hair = new THREE.Mesh(fur, mane); hair.customDepthMaterial = shadowed("\nattribute vec4 own; uniform float time;", `${comb} vec3 transformed = spot + round * fat;`); hair.frustumCulled = false; hair.castShadow = true; group.add(hair);
  // --- Head and feet from Blender. Their picture keeps in its channel for metal which parts are skin.
  const sway = { value: v3() }, sculpted = (from: THREE.MeshStandardMaterial, eyes: boolean) => {
    const made = from.clone(); made.side = THREE.DoubleSide;
    made.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, common);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 rest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nrest = position;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 rest; uniform vec3 skinTone, shadeTone, bellyTone, rimTone, eyeTone, glowTone; uniform vec2 polish; uniform float glowing; float rimmed = 0.0, seeing = 0.0;")
        .replace("#include <metalnessmap_fragment>", `float skinned = texture2D(metalnessMap, vMetalnessMapUv).b, metalnessFactor = polish.y * skinned; { float worn = dot(diffuseColor.rgb, vec3(0.333)), under = smoothstep(-0.05, -0.4, rest.y) * smoothstep(0.3, -0.5, normalize(vNormal).y) * ${eyes ? "1.0" : "0.0"}; vec3 tint = mix(shadeTone * 0.8, mix(skinTone, bellyTone, under), smoothstep(0.1, 0.72, worn)); rimmed = skinned * smoothstep(0.62, 0.9, worn) * 0.55; diffuseColor.rgb = mix(diffuseColor.rgb, mix(tint, rimTone, rimmed * 0.5), skinned); roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor + polish.x - 0.45, 0.1, 1.0), skinned); }
        ${eyes ? `{ vec3 to = vec3(abs(rest.x), rest.yz) - ${EYES}; float far = length(to); if (far < 0.108 && skinned < 0.5) { seeing = 1.0; vec2 p = vec2(to.z - to.x * 0.1 + 0.01, to.y) / 0.098; float q = length(p), iris = smoothstep(0.78, 0.66, q), slit = smoothstep(0.05, 0.11, abs(p.x) + q * q * 0.1); diffuseColor.rgb = mix(vec3(0.16, 0.05, 0.02), eyeTone * (0.25 + 0.75 * smoothstep(0.1, 0.6, q)), iris) * slit; totalEmissiveRadiance += eyeTone * iris * slit * (0.5 + glowing * 3.5) * (1.1 - q * 0.6); roughnessFactor = 0.05; metalnessFactor = 0.0; } }` : ""}`)
        .replace("#include <emissivemap_fragment>", sheen.replace("rimmed * 0.9", "rimmed * 0.5"));
    };
    return made;
  };
  hair.visible = !bare; const root = clone(stock[bare ? "snake" : "dragon-head"]!.scene), jaw = root.getObjectByName("jaw") as THREE.Bone, home = jaw.quaternion.clone();
  root.traverse((one) => { const mesh = one as THREE.Mesh; if (!mesh.isMesh) return; const from = mesh.material as THREE.MeshStandardMaterial; mesh.material = from.name === "mane" ? hairOf(from, coat, sway, time, 1, 0.9) : sculpted(from, !bare); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; }); group.add(root);
  const LEGS: [number, number][] = bare ? [] : [[0.17, 1], [0.185, -1], [0.56, 1], [0.575, -1]], legs = LEGS.map(() => { const made = new THREE.Group(), leg = stock["dragon-foot"]!.scene.clone(); leg.traverse((one) => { const mesh = one as THREE.Mesh; if (!mesh.isMesh) return; const from = mesh.material as THREE.MeshStandardMaterial; mesh.material = from.name === "tuft" ? hairOf(from, coat, { value: v3() }, time, 0.6) : sculpted(from, false); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; }); made.add(leg); group.add(made); return made; });
  // --- Whiskers
  const HAIRS = 20, feel = new THREE.BufferGeometry(), points = new THREE.BufferAttribute(new Float32Array((HAIRS + 1) * 5 * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage), faces: number[] = []; feel.setAttribute("position", points); feel.setAttribute("normal", new THREE.BufferAttribute(points.array, 3)); for (let s = 0; s < 2; s++) for (let i = 0; i < HAIRS; i++) for (let k = 0; k < 5; k++) { const a = (s * (HAIRS + 1) + i) * 5 + k, b = (s * (HAIRS + 1) + i) * 5 + (k + 1) % 5; faces.push(a, b, a + 5, a + 5, b, b + 5); } feel.setIndex(faces);
  const normals = new THREE.BufferAttribute(new Float32Array(points.array.length), 3).setUsage(THREE.DynamicDrawUsage); feel.setAttribute("normal", normals); const whiskers = new THREE.Mesh(feel, new THREE.MeshStandardMaterial({ color: coat.tip, roughness: 0.4 })); whiskers.frustumCulled = false; whiskers.castShadow = true; whiskers.visible = !bare; group.add(whiskers);
  const p = Array.from({ length: LINKS }, () => v3()), ups = Array.from({ length: LINKS }, () => v3()), tangent = v3(), sideways = v3(), basis = new THREE.Matrix4(), q = new THREE.Quaternion(), twist = new THREE.Quaternion(), X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1), now = v3(), was = v3(), spot = v3(), aimed = new THREE.Quaternion();
  const mouth = v3(), heading = v3();
  function bodyAt(move: Move, s: number, u: number, t: number, to: THREE.Vector3) { move.way(s, to); const much = (move.wind ?? 0.5) * R * smooth(clamp(u * 4)) * (0.6 + u); to.x += Math.sin(s * 0.9 / size + t * 1.9) * much; to.y += Math.cos(s * 0.74 / size + t * 1.6 + 1) * much * 0.8; }
  return {
    group, colors, head: root, mouth, heading, length,
    /** Puts the whole animal where it is at this moment. */
    draw(t: number, move: Move) {
      const { jaw: open = 0, nod = 0, turn = 0, roll = 0, glow = 0, gaze = 0 } = move, step = length / (LINKS - 1); colors.glowing.value = glow;
      for (let i = 0; i < LINKS; i++) bodyAt(move, move.at - i * step, i / (LINKS - 1), t, p[i]);
      for (let i = 0; i < LINKS; i++) {
        tangent.subVectors(p[Math.max(0, i - 1)], p[Math.min(LINKS - 1, i + 1)]).normalize();
        // The back stays above as well as the way allows, without a sudden turn where it runs straight up or down.
        const up = ups[i]; if (!i) up.copy(Y).addScaledVector(Z, 0.02); else up.copy(ups[i - 1]).lerp(Y, 0.1); up.addScaledVector(tangent, -up.dot(tangent)); if (up.lengthSq() < 1e-4) up.set(0, 0, 1).addScaledVector(tangent, -tangent.z); up.normalize();
        const o = i * 4, one = LINKS * 4; data[o] = p[i].x; data[o + 1] = p[i].y; data[o + 2] = p[i].z; data[o + 3] = girth(i / (LINKS - 1)) * R; data[one + o] = tangent.x; data[one + o + 1] = tangent.y; data[one + o + 2] = tangent.z; data[one * 2 + o] = up.x; data[one * 2 + o + 1] = up.y; data[one * 2 + o + 2] = up.z;
      }
      links.needsUpdate = true;
      const face = (i: number, to: THREE.Quaternion) => { tangent.fromArray(data, LINKS * 4 + i * 4); sideways.crossVectors(ups[i], tangent); return to.setFromRotationMatrix(basis.makeBasis(sideways, ups[i], tangent)); };
      face(1, q); if (move.look && gaze) { spot.subVectors(move.look, p[0]).normalize(); sideways.crossVectors(Y, spot).normalize(); const up = now.crossVectors(spot, sideways); aimed.setFromRotationMatrix(basis.makeBasis(sideways, up, spot)); q.slerp(aimed, gaze); }
      q.multiply(twist.setFromAxisAngle(X, -nod)).multiply(twist.setFromAxisAngle(Y, turn)).multiply(twist.setFromAxisAngle(Z, roll)); root.quaternion.copy(q); root.scale.setScalar(size); root.position.copy(p[0]).addScaledVector(heading.copy(Z).applyQuaternion(q), (bare ? 0.75 : 1.32) * size).addScaledVector(now.copy(Y).applyQuaternion(q), bare ? 0 : -0.06 * size);
      jaw.quaternion.copy(home).multiply(twist.setFromAxisAngle(X, open * 0.42 - 0.3)); mouth.set(0, -0.1, 0.9).multiplyScalar(size).applyQuaternion(q).add(root.position);
      bodyAt(move, move.at - 0.01, 0, t, now); bodyAt(move, move.at - 0.01 - step * 2, 0, t, was); sway.value.subVectors(was, now).multiplyScalar(0.28 / (step * 2)).applyQuaternion(twist.copy(q).invert());
      legs.forEach((leg, n) => {
        const [u, s] = LEGS[n], i = Math.round(u * (LINKS - 1)), r = data[i * 4 + 3], big = size * stout * (n < 2 ? 0.98 : 0.92); face(i, q); leg.quaternion.copy(q).multiply(twist.setFromAxisAngle(Z, s * 0.62)).multiply(twist.setFromAxisAngle(X, 0.55 + Math.sin(t * 1.9 + n * 2.1) * 0.28 + (n > 1 ? 0.35 : 0)));
        sideways.crossVectors(ups[i], tangent); leg.scale.setScalar(big); leg.position.copy(p[i]).addScaledVector(sideways, s * r * 0.62).addScaledVector(ups[i], -r * 0.35);
      });
      root.updateMatrixWorld(true);
      for (let s = 0; s < 2; s++) for (let i = 0; i <= HAIRS; i++) {
        const u = i / HAIRS, side = s ? 1 : -1, at = (e: number, to: THREE.Vector3) => to.set(side * (0.17 + 1.25 * Math.sin(e * 1.9)), 0.2 + 0.42 * Math.sin(e * 5 + 0.3) + 0.12 * Math.sin(t * 2.4 - e * 5 + s), 1.06 + 0.35 * e - 3.1 * e * e + 0.1 * Math.sin(t * 2 - e * 6 + s * 2)).addScaledVector(sway.value, e * e * 1.6).applyMatrix4(root.matrixWorld);
        at(u, now); at(u + 0.02, was); tangent.subVectors(was, now).normalize(); sideways.crossVectors(tangent, Y).normalize(); spot.crossVectors(sideways, tangent); const fat = size * 0.021 * (1 - u * 0.93);
        for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832, c = Math.cos(a), d = Math.sin(a), o = ((s * (HAIRS + 1) + i) * 5 + k); normals.setXYZ(o, sideways.x * c + spot.x * d, sideways.y * c + spot.y * d, sideways.z * c + spot.z * d); points.setXYZ(o, now.x + normals.getX(o) * fat, now.y + normals.getY(o) * fat, now.z + normals.getZ(o) * fat); }
      }
      points.needsUpdate = normals.needsUpdate = true;
    },
  };
}
export type Dragon = ReturnType<typeof createDragon>;
