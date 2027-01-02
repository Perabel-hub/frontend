import * as THREE from "three";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

export const MODELS = ["dragon", "claw", "phoenix", "warrior", "sword", "tiger", "tortoise", "windgod"] as const;
export type Model = "dragon" | "claw" | "phoenix";
export type Shapes = Partial<Record<Model, THREE.BufferGeometry>>;
const loaded = new Map<Model, Promise<THREE.BufferGeometry>>();
/** Fetches a creature that was modelled for this game with `models/bake.py`. It is kept for the whole visit. */
export function loadModel(name: Model) {
  let wait = loaded.get(name);
  if (!wait) {
    loaded.set(name, wait = fetch(`/mahjong/${name}.bin`).then((answer) => { if (!answer.ok) throw new Error(name); return answer.arrayBuffer(); }).then((data) => {
      const view = new DataView(data), count = view.getUint32(0, true), sides = view.getUint32(4, true), size = view.getFloat32(8, true), shape = new THREE.BufferGeometry();
      const place = new Int16Array(data, 12, count * 4), at = new Float32Array(count * 3), stuff = new Float32Array(count * 2), bytes = new Uint8Array(data, 12 + count * 8, count * 4), way = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) { at[i * 3 + k] = place[i * 4 + k] / 32767 * size; way[i * 3 + k] = (bytes[i * 4 + k] << 24 >> 24) / 127; } stuff[i * 2] = place[i * 4 + 3]; stuff[i * 2 + 1] = bytes[i * 4 + 3] / 255; }
      shape.setAttribute("position", new THREE.BufferAttribute(at, 3)); shape.setAttribute("normal", new THREE.BufferAttribute(way, 3)); shape.setAttribute("stuff", new THREE.BufferAttribute(stuff, 2));
      shape.setIndex(new THREE.BufferAttribute(new Uint16Array(data.slice(12 + count * 12, 12 + count * 12 + sides * 2)), 1));
      return shape;
    }));
    wait.catch(() => loaded.delete(name));
  }
  return wait;
}

/** Skin, horn, hair, eyes, mouth, metal and cloth, and the light from behind. */
export type Skin = { skin: string; horn?: string; hair?: string; eyes?: string; mouth?: string; metal?: string; cloth?: string; rim: string; /** Light from the front. */ key?: string; /** How fine its scales are; 0 for none. */ scales?: number; stripes?: boolean; /** What it fades into. */ air?: string };
const beastVertex = /* glsl */ `
attribute vec2 stuff; varying vec3 facing, seen, here; varying vec2 kind; uniform float time, sway;
void main() {
  kind = stuff; here = position; vec3 p = position;
  // Hair and feathers move in the wind, most at their ends.
  float soft = (abs(stuff.x - 2.0) < 0.5 || abs(stuff.x - 6.0) < 0.5) ? 1.0 : 0.0; float far = max(0.0, length(position) - 0.55);
  p += soft * sway * far * vec3(sin(time * 3.1 + position.z * 4.0 + position.y * 3.0), 0.7 * sin(time * 3.7 + position.x * 5.0), 0.4 * sin(time * 2.7 + position.y * 4.0)) * 0.11;
  #ifdef USE_INSTANCING
  mat4 m = modelViewMatrix * instanceMatrix;
  #else
  mat4 m = modelViewMatrix;
  #endif
  vec4 at = m * vec4(p, 1.0); seen = -at.xyz; facing = normalize(mat3(m) * normal); gl_Position = projectionMatrix * at;
}`;
const shade = /* glsl */ `
uniform vec3 tones[7], rim, key, air; uniform vec3 keyWay, rimWay; uniform float scales, shown, fog, glow, flash, time, heat; uniform bool stripes;
vec3 litBy(vec3 base, vec3 n, vec3 v, float open, float shiny, float metal) {
  float front = max(0.0, dot(n, keyWay)), wrap = max(0.0, dot(n, keyWay) * 0.6 + 0.4), back = pow(1.0 - max(0.0, dot(n, v)), 2.6), side = max(0.0, dot(n, rimWay)) * 0.8 + 0.2;
  float gleam = pow(max(0.0, dot(n, normalize(keyWay + v))), mix(18.0, 60.0, shiny)) * (0.25 + shiny * 1.6), high = pow(max(0.0, dot(n, normalize(rimWay + v))), 30.0) * shiny;
  return base * (key * wrap * wrap * 1.5 * (1.0 - metal * 0.5) + air * (0.22 + 0.3 * max(0.0, n.y))) * (0.25 + 0.75 * open) + mix(key, base * key * 2.0, metal) * gleam * open + rim * (back * side * 2.1 + high) * (0.35 + 0.65 * open);
}`;
const beastFragment = /* glsl */ `
varying vec3 facing, seen, here; varying vec2 kind; ${fxNoise} ${shade}
void main() {
  float gate = fxFbm(here.xy * 3.0 + here.z * 2.0); if (gate > shown * 1.3 - 0.12) discard;
  vec3 n = normalize(facing), v = normalize(seen); if (!gl_FrontFacing) n = -n;
  int k = int(kind.x + 0.5); vec3 base = tones[k]; float shiny = k == 1 ? 0.7 : k == 5 ? 1.0 : k == 3 ? 1.0 : k == 6 ? 0.05 : 0.3, metal = k == 5 ? 1.0 : 0.0;
  if (k == 0 && scales > 0.0) {
    vec2 q = vec2(atan(here.x, here.y) * 2.2, here.z + here.y * 0.4) * scales; q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = fract(q) - vec2(0.5, 0.0); float d = length(f * vec2(1.0, 0.85)), cup = smoothstep(0.66, 0.5, d);
    base *= 0.5 + 0.75 * cup * (0.6 + f.y); n = normalize(n + vec3(f.x, f.y - 0.4, 0.0) * 0.35 * cup); shiny = 0.65;
  }
  if (k == 0 && stripes) { float s = fxFbm(vec2(here.z * 5.0 + abs(here.x) * 3.0, here.y * 3.0 + abs(here.x) * 2.0)); base = mix(base, tones[6], smoothstep(0.03, -0.03, abs(s - 0.5) - 0.045) * smoothstep(0.05, 0.3, length(here.xy))); base *= 0.9 + 0.2 * fxNoise(here.xy * vec2(70.0, 40.0)); }
  if (k == 2) { float lines = fxNoise(vec2(atan(here.x, here.y) * 14.0, length(here) * 4.0)); base *= 0.6 + 0.8 * lines; }
  if (k == 6) base *= 0.75 + 0.5 * fxNoise(here.xy * vec2(26.0, 7.0));
  if (k == 5) { base *= 0.7 + 0.6 * fxNoise(here.xy * 16.0); base = mix(base, tones[1], smoothstep(0.5, 0.0, abs(fract(here.y * 7.0) - 0.5) - 0.02) * 0.14); }
  vec3 color = litBy(base, n, v, kind.y, shiny, metal);
  if (k == 3) color = tones[3] * (1.4 + glow * 4.0) * (0.35 + 0.9 * pow(max(0.0, dot(n, v)), 1.5)) + pow(max(0.0, dot(n, normalize(keyWay + v))), 90.0) * 2.0;
  if (k == 4) color = tones[4] * (0.16 + heat * 3.0 * (0.4 + 0.6 * kind.y));
  color += rim * flash * (0.4 + 0.6 * max(0.0, dot(n, v)));
  color += rim * 3.0 * smoothstep(0.1, 0.0, shown * 1.3 - 0.12 - gate) * step(shown, 0.99);
  gl_FragColor = vec4(mix(color, air, fog), 1.0);
  ${fxOut}
}`;
const bodyVertex = /* glsl */ `
attribute vec2 skinAt; varying vec3 facing, seen; varying vec2 along;
void main() { along = skinAt; vec4 at = modelViewMatrix * vec4(position, 1.0); seen = -at.xyz; facing = normalize(normalMatrix * normal); gl_Position = projectionMatrix * at; }`;
const bodyFragment = /* glsl */ `
varying vec3 facing, seen; varying vec2 along; ${fxNoise} ${shade}
void main() {
  // along.x goes once round the body, 0 and 1 being its back, and along.y is the way from the neck in widths of the body.
  float gate = fxFbm(along * vec2(5.0, 1.6)); if (gate > shown * 1.3 - 0.12) discard;
  vec3 n = normalize(facing), v = normalize(seen); if (!gl_FrontFacing) n = -n;
  float round = abs(along.x - 0.5) * 2.0, belly = smoothstep(0.34, 0.27, round); vec2 q = vec2(along.x * 15.0, along.y * 5.2); q.x += mod(floor(q.y), 2.0) * 0.5;
  vec2 f = fract(q) - vec2(0.5, 0.0); float d = length(f * vec2(1.0, 0.82)), cup = smoothstep(0.68, 0.52, d), plate = smoothstep(0.0, 0.22, fract(along.y * 2.4)) * (0.72 + 0.28 * fract(along.y * 2.4));
  vec3 back = tones[0] * (0.42 + 0.8 * cup * (0.55 + f.y)) * (0.82 + 0.36 * fxHash(floor(q))), base = mix(back, tones[1] * plate * 0.85, belly);
  n = normalize(n + mat3(viewMatrix) * vec3(0.0, 0.0, 0.0) + vec3(f.x, 0.0, f.y - 0.4) * 0.3 * cup * (1.0 - belly));
  float open = mix(0.55, 1.0, smoothstep(0.1, 0.8, round)); vec3 color = litBy(base, n, v, open, mix(0.75, 0.35, belly), 0.15);
  color += rim * glow * cup * pow(0.5 + 0.5 * sin(along.y * 1.3 - time * 7.0), 8.0) * 1.3 * (1.0 - belly) + rim * flash;
  color += rim * 3.0 * smoothstep(0.1, 0.0, shown * 1.3 - 0.12 - gate) * step(shown, 0.99);
  gl_FragColor = vec4(mix(color, air, fog), 1.0);
  ${fxOut}
}`;
/** The finish of one creature. All its parts share these numbers. */
export function createSkin({ skin, horn = "#f0dfb0", hair = "#c8502a", eyes = "#ffd75e", mouth = "#6a0f0c", metal = "#2e3038", cloth = "#4a1020", rim, key = "#fff0d8", scales = 0, stripes = false, air = "#0a1018" }: Skin) {
  const uniforms = {
    tones: { value: [skin, horn, hair, eyes, mouth, metal, cloth].map((name) => new THREE.Color(name)) }, rim: { value: new THREE.Color(rim) }, key: { value: new THREE.Color(key) }, air: { value: new THREE.Color(air) },
    keyWay: { value: new THREE.Vector3(-0.45, 0.72, 0.55).normalize() }, rimWay: { value: new THREE.Vector3(0.6, 0.55, -0.55).normalize() },
    scales: { value: scales }, stripes: { value: stripes }, shown: { value: 1 }, fog: { value: 0 }, glow: { value: 0 }, flash: { value: 0 }, heat: { value: 0 }, time: { value: 0 }, sway: { value: 1 },
  };
  const beast = new THREE.ShaderMaterial({ uniforms, vertexShader: beastVertex, fragmentShader: beastFragment, side: THREE.DoubleSide }), body = new THREE.ShaderMaterial({ uniforms, vertexShader: bodyVertex, fragmentShader: bodyFragment, side: THREE.DoubleSide });
  return { uniforms, beast, body, dispose() { beast.dispose(); body.dispose(); } };
}
export type Finish = ReturnType<typeof createSkin>;

const RINGS = 110, ROUND = 14, FINS = 230;
const up = new THREE.Vector3(0, 1, 0), t0 = new THREE.Vector3(), side = new THREE.Vector3(), top = new THREE.Vector3(), here = new THREE.Vector3(), frame = new THREE.Matrix4(), turn = new THREE.Quaternion();
/** Where its body is at this part of its length, 0 being the head. */
export type Path = (along: number, to: THREE.Vector3) => THREE.Vector3;
/** A dragon whose whole body follows its head along a path: head, scaled body with fins, four legs, whiskers and a burning tail. */
export function createDragon(parent: THREE.Object3D, shapes: { dragon: THREE.BufferGeometry; claw: THREE.BufferGeometry }, skin: Skin, { thick = 0.34, long = 9 } = {}) {
  const finish = createSkin({ scales: 9, ...skin }), group = new THREE.Group(), head = new THREE.Mesh(shapes.dragon, finish.beast), legs = Array.from({ length: 4 }, () => new THREE.Mesh(shapes.claw, finish.beast));
  const count = RINGS * (ROUND + 1), at = new Float32Array(count * 3), way = new Float32Array(count * 3), on = new Float32Array(count * 2), index: number[] = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j <= ROUND; j++) { const n = i * (ROUND + 1) + j; on[n * 2] = j / ROUND; on[n * 2 + 1] = i / (RINGS - 1) * long / (thick * 2); if (i < RINGS - 1 && j < ROUND) index.push(n, n + 1, n + ROUND + 1, n + 1, n + ROUND + 2, n + ROUND + 1); }
  const tube = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), normal = new THREE.BufferAttribute(way, 3).setUsage(THREE.DynamicDrawUsage);
  tube.setAttribute("position", place); tube.setAttribute("normal", normal); tube.setAttribute("skinAt", new THREE.BufferAttribute(on, 2)); tube.setIndex(index);
  // Fins along the back, the long hair of the tail and the whiskers are thin blades of one shape.
  const blades = FINS + 9 + 2 * 12, edge = new Float32Array(blades * 9), edgeWay = new Float32Array(blades * 9), stuff = new Float32Array(blades * 6), fin = new THREE.BufferGeometry(), finAt = new THREE.BufferAttribute(edge, 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < blades * 3; i++) { stuff[i * 2] = 2; stuff[i * 2 + 1] = 1; const lean = (Math.floor(i / 3) * 0.618) % 1 - 0.5; edgeWay[i * 3] = lean * 1.5; edgeWay[i * 3 + 1] = i % 3 === 2 ? 0.9 : -0.2; edgeWay[i * 3 + 2] = 1; }
  fin.setAttribute("position", finAt); fin.setAttribute("normal", new THREE.BufferAttribute(edgeWay, 3)); fin.setAttribute("stuff", new THREE.BufferAttribute(stuff, 2));
  const body = new THREE.Mesh(tube, finish.body), fins = new THREE.Mesh(fin, finish.beast);
  for (const mesh of [head, body, fins, ...legs]) { mesh.frustumCulled = false; group.add(mesh); }
  parent.add(group);
  const spots = Array.from({ length: RINGS }, () => ({ at: new THREE.Vector3(), side: new THREE.Vector3(), top: new THREE.Vector3(), ahead: new THREE.Vector3() }));
  const widthAt = (u: number) => thick * (0.9 + 0.35 * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.5)) * Math.min(1, (1 - u) * 2.2 + 0.05);
  const blade = (n: number, a: THREE.Vector3, b: THREE.Vector3, tip: THREE.Vector3) => { a.toArray(edge, n * 9); b.toArray(edge, n * 9 + 3); tip.toArray(edge, n * 9 + 6); };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  return {
    group, uniforms: finish.uniforms, head,
    /** Places the whole dragon. `bank` leans it into its turns, and `size` is that of its head. */
    update(path: Path, time: number, { bank = 0, size = 1, step = 0 } = {}) {
      finish.uniforms.time.value = time;
      for (let i = 0; i < RINGS; i++) path(i / (RINGS - 1), spots[i].at);
      for (let i = 0; i < RINGS; i++) {
        const spot = spots[i]; t0.subVectors(spots[Math.max(0, i - 1)].at, spots[Math.min(RINGS - 1, i + 1)].at).normalize(); spot.ahead.copy(t0);
        // The back stays above as well as it can, without ever turning over at once.
        if (i) top.copy(spots[i - 1].top).lerp(up, 0.06); else top.copy(up);
        side.crossVectors(top, t0); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); top.crossVectors(t0, side).normalize();
        if (bank) { side.applyAxisAngle(t0, bank); top.applyAxisAngle(t0, bank); }
        spot.side.copy(side); spot.top.copy(top);
        const r = widthAt(i / (RINGS - 1)) * size;
        for (let j = 0; j <= ROUND; j++) { const turned = j / ROUND * 6.28318, x = Math.sin(turned), y = Math.cos(turned), n = (i * (ROUND + 1) + j) * 3; for (let k = 0; k < 3; k++) { const d = side.getComponent(k) * x + top.getComponent(k) * y * 1.08; way[n + k] = d; at[n + k] = spot.at.getComponent(k) + d * r; } }
      }
      const first = spots[1]; head.matrixAutoUpdate = false;
      frame.makeBasis(first.side, first.top, first.ahead); turn.setFromRotationMatrix(frame); head.matrix.compose(here.copy(spots[0].at).addScaledVector(first.ahead, thick * 2.2 * size), turn, a.setScalar(thick * 2.55 * size));
      [0.2, 0.2, 0.56, 0.56].forEach((u, n) => {
        const spot = spots[Math.round(u * (RINGS - 1))], s = n % 2 ? 1 : -1, r = widthAt(u) * size, leg = legs[n]; leg.matrixAutoUpdate = false;
        frame.makeBasis(a.copy(spot.side).multiplyScalar(1).addScaledVector(spot.top, s * -0.25).normalize(), b.copy(spot.top).addScaledVector(spot.side, s * 0.25).normalize(), c.crossVectors(a, b)); turn.setFromRotationMatrix(frame);
        turn.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55 + 0.45 * Math.sin(time * 2.6 + n * 1.9 + step), 0, s * (0.42 + 0.12 * Math.sin(time * 2.1 + n)))));
        leg.matrix.compose(here.copy(spot.at).addScaledVector(spot.side, s * r * 0.72).addScaledVector(spot.top, -r * 0.2), turn, a.setScalar(r * 2.5));
      });
      // The mane along its back: many thin strands of uneven length that lie back and wave one after another.
      for (let n = 0; n < FINS; n++) { const u = 0.015 + n / FINS * 0.95, k = (n * 0.618) % 1, i = Math.min(RINGS - 2, Math.floor(u * (RINGS - 1))), spot = spots[i], r = widthAt(u) * size, high = r * (0.42 + 0.6 * k) * (0.8 + 0.2 * Math.sin(time * 4 - n * 0.14)), aside = (((n * 0.382) % 1) - 0.5) * r; here.copy(spot.at).addScaledVector(spot.top, r * 0.96).addScaledVector(spot.side, aside * 0.5); blade(n, a.copy(here).addScaledVector(spot.ahead, r * 0.17), b.copy(here).addScaledVector(spot.ahead, -r * 0.17), c.copy(here).addScaledVector(spot.top, high).addScaledVector(spot.ahead, -r * (0.7 + 0.7 * k)).addScaledVector(spot.side, aside * 0.8 + Math.sin(time * 3 - n * 0.2) * r * 0.16)); }
      const last = spots[RINGS - 4], r = thick * size;
      for (let n = 0; n < 9; n++) { const s = (n - 4) / 4; blade(FINS + n, a.copy(last.at).addScaledVector(last.top, s * r * 0.2 + r * 0.1), b.copy(last.at).addScaledVector(last.top, s * r * 0.2 - r * 0.1), c.copy(last.at).addScaledVector(last.ahead, -r * (3.6 - Math.abs(s) * 1.4)).addScaledVector(last.top, s * r * 1.7 + Math.sin(time * 5 + n) * r * 0.4).addScaledVector(last.side, Math.sin(time * 4 + n * 1.3) * r * 0.5)); }
      for (const s of [-1, 1]) for (let n = 0; n < 12; n++) { const point = (u: number, to: THREE.Vector3) => to.copy(spots[0].at).addScaledVector(first.ahead, r * (4.9 + 0.6 * Math.sin(u * 3.14) - u * 5.4)).addScaledVector(first.side, s * r * (0.35 + u * 2.6 + 0.35 * Math.sin(time * 3 - u * 5))).addScaledVector(first.top, r * (0.55 + 0.9 * u * Math.sin(time * 2.4 - u * 6 + s))); point(n / 12, a); point((n + 1) / 12, c); b.copy(a).addScaledVector(first.top, r * 0.11 * (1 - n / 13)); blade(FINS + 9 + n + (s > 0 ? 12 : 0), a, b, c); }
      place.needsUpdate = normal.needsUpdate = finAt.needsUpdate = true;
    },
    /** Its mouth, from which fire or ice comes. */
    mouth(to: THREE.Vector3) { return to.copy(spots[0].at).addScaledVector(spots[1].ahead, thick * 4.6); },
    spot: (u: number) => spots[Math.max(0, Math.min(RINGS - 1, Math.round(u * (RINGS - 1))))],
    dispose() { group.removeFromParent(); tube.dispose(); fin.dispose(); finish.dispose(); },
  };
}
export type Dragon = ReturnType<typeof createDragon>;

const feather = () => {
  const shape = new THREE.PlaneGeometry(1, 1, 8, 2), at = shape.getAttribute("position") as THREE.BufferAttribute;
  // Its quill is at 0 and its end at 1. It hangs a little and is hollow below.
  for (let i = 0; i < at.count; i++) { const u = at.getX(i) + 0.5, v = at.getY(i) * 2; at.setXYZ(i, u, v * 0.5, -0.1 * v * v - 0.18 * u * u); }
  shape.computeVertexNormals();
  return shape;
};
const featherVertex = /* glsl */ `attribute vec4 tone; varying vec2 at; varying vec3 facing, seen; varying vec4 dye; void main() { at = uv; dye = tone; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); seen = -p.xyz; facing = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * p; }`;
const featherFragment = /* glsl */ `
varying vec2 at; varying vec3 facing, seen; varying vec4 dye; ${fxNoise} ${shade}
void main() {
  float u = at.x, v = abs(at.y - 0.5) * 2.0, wide = pow(sin(3.1416 * pow(u, 0.62)), 0.6) * (0.96 - 0.05 * fxNoise(vec2(u * 50.0, step(0.5, at.y) * 9.0))), barbs = fxNoise(vec2((u - v * 0.32) * 62.0, step(0.5, at.y) * 7.0));
  if (v > wide || (v > 0.35 && barbs < 0.2 * v) || fxNoise(at * 9.0 + dye.a * 30.0) > shown * 1.3 - 0.05) discard;
  vec3 n = normalize(facing), eye = normalize(seen); if (!gl_FrontFacing) n = -n;
  vec3 base = mix(dye.rgb, tones[1], smoothstep(0.55, 1.0, u) * 0.5) * (0.62 + 0.5 * barbs); base = mix(base, tones[1] * 1.3, smoothstep(0.07, 0.02, v));
  // The long feathers of the tail end in an eye.
  if (dye.a > 1.5) { float d = length((at - vec2(0.84, 0.5)) * vec2(7.0, 2.3)); base = mix(base, tones[1] * 1.5, smoothstep(1.0, 0.86, d)); base = mix(base, tones[3], smoothstep(0.66, 0.56, d)); base = mix(base, tones[4], smoothstep(0.34, 0.26, d)); }
  vec3 color = litBy(base, n, eye, 0.5 + 0.5 * u, 0.45, 0.2) + base * glow * (0.3 + u * 0.7) + rim * flash;
  gl_FragColor = vec4(mix(color, air, fog), 1.0);
  ${fxOut}
}`;
const WING = 34, PLUMES = 11, LINKS = 9;
/** A phoenix whose wings have a shoulder, an elbow and a hand, with every feather a piece of its own. */
export function createPhoenix(parent: THREE.Object3D, model: THREE.BufferGeometry, skin: Skin & { feathers: string[] }, /** Nothing but the wings. */ only = false) {
  const finish = createSkin(skin), group = new THREE.Group(), body = new THREE.Mesh(model, finish.beast), shape = feather(), total = WING * 2 + PLUMES * LINKS, tone = new Float32Array(total * 4), dyes = skin.feathers.map((name) => new THREE.Color(name));
  const material = new THREE.ShaderMaterial({ uniforms: finish.uniforms, vertexShader: featherVertex, fragmentShader: featherFragment, side: THREE.DoubleSide }), all = new THREE.InstancedMesh(shape, material, total);
  for (let i = 0; i < total; i++) { const wing = i < WING * 2, row = wing ? i % WING < 18 ? 0 : 1 : 2, dye = dyes[Math.min(dyes.length - 1, row)]; dye.toArray(tone, i * 4); tone[i * 4 + 3] = !wing && (i - WING * 2) % LINKS === LINKS - 1 ? 2 : (i * 0.37) % 1; }
  shape.setAttribute("tone", new THREE.InstancedBufferAttribute(tone, 4));
  all.frustumCulled = body.frustumCulled = false; if (only) { body.visible = false; all.count = WING * 2; } group.add(body, all); parent.add(group);
  const at = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(), joint = [0, 1, 2, 3].map(() => new THREE.Vector3()), from = new THREE.Vector3(), to = new THREE.Vector3();
  function put(i: number, root: THREE.Vector3, way: THREE.Vector3, flat: THREE.Vector3, long: number, wide: number) { x.copy(way).normalize(); z.copy(flat).addScaledVector(x, -flat.dot(x)).normalize(); y.crossVectors(z, x); m.makeBasis(x.multiplyScalar(long), y.multiplyScalar(wide), z.multiplyScalar(long)); m.setPosition(root); all.setMatrixAt(i, m); }
  return {
    group, uniforms: finish.uniforms,
    /** `beat` is where the wings are in their stroke, in turns, and `open` how far they are spread, from 0 to 1. */
    update(time: number, beat: number, open = 1) {
      finish.uniforms.time.value = time;
      for (const s of [-1, 1]) {
        const swing = Math.sin(beat * 6.283), late = Math.sin(beat * 6.283 - 0.9), last = Math.sin(beat * 6.283 - 1.7), spread = 0.35 + 0.65 * open;
        joint[0].set(s * 0.26, 0.16, 0.18); joint[1].copy(joint[0]).add(at.set(s * 0.95 * spread, 0.5 * swing + 0.34, -0.1)); joint[2].copy(joint[1]).add(at.set(s * 1.15 * spread, 0.62 * late + 0.1, 0.24)); joint[3].copy(joint[2]).add(at.set(s * 0.95 * spread, 0.72 * last - 0.02, -0.2));
        for (let n = 0; n < WING; n++) {
          const outer = n < 18, count = outer ? 18 : 16, u = (outer ? n : n - 18) / (count - 1), along = 0.1 + u * (outer ? 2.9 : 2.5), j = Math.min(2, Math.floor(along)), f = along - j;
          from.lerpVectors(joint[j], joint[j + 1], f); to.subVectors(joint[j + 1], joint[j]).normalize();
          const reach = outer ? 1.15 + 1.25 * u ** 1.4 : 0.62 + 0.4 * u, fan = u ** 1.5 * (outer ? 1.25 : 0.9) * (0.5 + 0.5 * open);
          at.copy(to).multiplyScalar(Math.sin(fan)).add(x.set(0, -0.12 - 0.16 * swing * u, -1).multiplyScalar(Math.cos(fan))); at.y += 0.07 * Math.sin(time * 5 + n) * u;
          from.y += outer ? -0.01 * n : 0.035; put((s < 0 ? 0 : WING) + n, from, at.clone(), y.set(0, 1, 0).addScaledVector(to, -0.25 * swing).clone(), reach, outer ? 0.3 : 0.27);
        }
      }
      for (let p = 0; p < PLUMES; p++) {
        const s = (p - (PLUMES - 1) / 2) / ((PLUMES - 1) / 2), long = 5.4 - Math.abs(s) * 1.9;
        const place = (u: number, out: THREE.Vector3) => out.set(s * (0.1 + 1.9 * u ** 1.2) + Math.sin(time * 1.7 - u * 4 + p) * 0.34 * u, 0.1 - 1.15 * u * (1 - Math.abs(s) * 0.5) + Math.sin(time * 2.1 - u * 5 + p * 0.7) * 0.34 * u, -0.95 - long * u);
        for (let l = 0; l < LINKS; l++) { place(l / LINKS, from); place((l + 1.25) / LINKS, to); put(WING * 2 + p * LINKS + l, from, to.sub(from).clone(), y.set(s * 0.4, 1, 0).clone(), to.length() * (l === LINKS - 1 ? 1.35 : 1.25), l === LINKS - 1 ? 0.62 : 0.2 + 0.07 * (1 - l / LINKS)); }
      }
      all.instanceMatrix.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); all.dispose(); shape.dispose(); material.dispose(); finish.dispose(); },
  };
}
export type Phoenix = ReturnType<typeof createPhoenix>;
