import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { shown, winterLight, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";

export type Pine = readonly [x: number, y: number, z: number, size: number];
/** Shapes that grow together: needles and bark keep their place, and snow lies on a line from which it can slide. */
type Grown = { at: number[]; out: number[]; /** How high the snow stands over the bough under it; nothing for the bough itself */ cap: number[]; tone: number[] };
const NEEDLE = 0, SNOWY = 1, BARK = 2;

/** One bough that hangs from `foot`: twigs on both sides of a spine, and a cushion of snow along it. */
function bough(grown: Grown, foot: THREE.Vector3, turn: number, long: number, hang: number, random: () => number, twigs: number, laden: number) {
  const c = Math.cos(turn), s = Math.sin(turn), spine = (t: number) => new THREE.Vector3(foot.x + c * long * t, foot.y + long * (.1 * t - hang * t * t), foot.z + s * long * t), side = new THREE.Vector3(-s, 0, c), { at, out, cap, tone } = grown;
  const point = (p: THREE.Vector3, n: THREE.Vector3, kind: number, lift = 0) => { at.push(p.x, p.y, p.z); out.push(n.x, n.y, n.z); cap.push(lift); tone.push(kind + random() * .9); };
  const up = new THREE.Vector3(c * hang * .6, 1, s * hang * .6).normalize();
  for (let i = 0; i < twigs; i++) for (const k of [-1, 1]) {
    const t = .12 + .86 * i / (twigs - 1), root = spine(t), reach = long * (.36 * (1 - t) + .09) * (.8 + random() * .4), tip = root.clone().addScaledVector(side, k * reach).add(new THREE.Vector3(c * reach * .75, -reach * (.28 + random() * .25), s * reach * .75)), w = long * .035, n = up.clone().addScaledVector(side, k * .5).normalize();
    const a = root.clone().add(new THREE.Vector3(c * w, 0, s * w)), b = root.clone().add(new THREE.Vector3(-c * w, -w * .6, -s * w)), half = root.clone().lerp(tip, .55).add(new THREE.Vector3(c * w * 1.5, -w * .5, s * w * 1.5));
    for (const p of [a, b, tip, a, tip, half]) point(p, n, NEEDLE);
  }
  if (!laden) return;
  const rows = 6, line = Array.from({ length: rows + 1 }, (_, i) => { const t = .14 + .84 * i / rows, wide = long * (.19 * Math.sin(Math.PI * Math.min(1, .2 + t * .78)) + .03) * laden; return { p: spine(t), wide, tall: wide * (.5 + random() * .22) }; });
  const rim = ({ p, wide, tall }: (typeof line)[number], k: number) => { const a = k * Math.PI / 2; return { p: p.clone().addScaledVector(side, Math.sin(a) * wide), lift: Math.cos(a) * tall + .02 * long, n: up.clone().multiplyScalar(Math.cos(a) + .15).addScaledVector(side, Math.sin(a)).normalize() }; };
  for (let i = 0; i < rows; i++) for (const [k, l] of [[-1, -.4], [-.4, .4], [.4, 1]]) { const a = rim(line[i], k), b = rim(line[i], l), d = rim(line[i + 1], k), e = rim(line[i + 1], l); for (const v of [a, b, d, d, b, e]) point(v.p.clone().setY(v.p.y + v.lift), v.n, SNOWY, v.lift); }
}
const shapeOf = ({ at, out, cap, tone }: Grown) => { const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); made.setAttribute("normal", new THREE.Float32BufferAttribute(out, 3)); made.setAttribute("cap", new THREE.Float32BufferAttribute(cap, 1)); made.setAttribute("tone", new THREE.Float32BufferAttribute(tone, 1)); return made; };
const fresh = (): Grown => ({ at: [], out: [], cap: [], tone: [] });

/** A fir of height 1, whose boughs stand in a spiral: long and hanging below, short and rising above. */
function fir(seed: number, boughs: number, twigs: number) {
  const random = seeded(seed), grown = fresh();
  for (let i = 0; i < boughs; i++) { const t = i / boughs, high = .1 + .86 * (1 - (1 - t) ** 1.2); bough(grown, new THREE.Vector3(0, high, 0), i * 2.4 + random() * .5, (.31 * (1 - high) + .035) * (.82 + random() * .36), .52 - high * .45, random, twigs, .75 + random() * .5); }
  // The trunk, and the tip that stands over the last boughs
  const sides = 6; for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2, low = (q: number) => [Math.cos(q) * .018, -.06, Math.sin(q) * .018]; for (const [p, q] of [[low(a), a], [[0, 1.04, 0], a], [low(b), b]] as const) { grown.at.push(...p); grown.out.push(Math.cos(q), 0, Math.sin(q)); grown.cap.push(0); grown.tone.push(BARK); } }
  return shapeOf(grown);
}
/** Firs in the snow, and the bough of one that hangs before the window. */
export function createPines(parent: THREE.Object3D, winter: Winter, detailed: boolean, near: readonly Pine[], far: readonly Pine[]) {
  const look = new THREE.ShaderMaterial({ uniforms: winter, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute float cap, tone; varying vec3 here, out_; varying float kind, gone; uniform float time, gust; uniform vec2 shed;
      void main() {
        vec4 root = vec4(0.0, 0.0, 0.0, 1.0), p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
        root = instanceMatrix * root; p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        root = modelMatrix * root; p = modelMatrix * p; float own = fract(root.x * 0.173 + root.z * 0.091) * 6.28, away = length(vec2(root.x + 7.0, root.z + 40.0));
        // The front of a great clear runs outwards from the house, and what lay on a tree slides down where it has come.
        float passed = smoothstep(0.0, 7.0, shed.x - away); gone = shed.y * passed * (0.75 + 0.25 * sin(tone * 40.0));
        float size = length(modelMatrix[1].xyz); 
        #ifdef USE_INSTANCING
        size *= length(instanceMatrix[1].xyz);
        #endif
        p.y -= cap * size * gone;
        float high = clamp(position.y, 0.0, 1.2), blow = passed * shed.y * exp(-max(0.0, shed.x - away) * 0.045); p.xz += (vec2(sin(time * 0.9 + own), cos(time * 0.7 + own)) * 0.006 + vec2(gust * (0.035 + 0.012 * sin(time * 3.1 + own + position.x * 9.0)), 0.0) + vec2(sin(time * 9.0 + own), 0.0) * blow * 0.02) * high * high * size;
        here = p.xyz; out_ = normalize(mat3(modelMatrix) * n); kind = tone; gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `varying vec3 here, out_; varying float kind, gone; ${winterLight}
      void main() {
        vec3 n = normalize(out_), tone; if (n.y < 0.0 && kind < 2.0) n.y = -n.y; float own = fract(kind);
        if (kind >= 2.0) tone = vec3(0.15, 0.10, 0.075); else if (kind >= 1.0) tone = vec3(0.86, 0.91, 1.0); else tone = mix(vec3(0.045, 0.10, 0.085), vec3(0.085, 0.165, 0.115), own);
        // Rime on the needles; where the snow has gone the green shows.
        if (kind < 1.0) tone = mix(tone, vec3(0.55, 0.64, 0.78), smoothstep(0.55, 0.85, noise3(here * 1.7)) * 0.55 * (1.0 - gone)); else if (kind < 2.0 && gone > 0.86) discard;
        gl_FragColor = vec4(throughAir(litOutside(tone, n, here), here), 1.0);
        ${shown}
      }` });
  const place = new THREE.Object3D(), plant = (shape: THREE.BufferGeometry, spots: readonly Pine[]) => {
    if (!spots.length) return;
    const mesh = new THREE.InstancedMesh(shape, look, spots.length);
    spots.forEach(([x, y, z, size], i) => { place.position.set(x, y, z); place.rotation.set(Math.sin(x) * .03, x * 1.7 + z, Math.cos(z) * .03); place.scale.set(size * (.9 + .2 * Math.abs(Math.sin(x * 3))), size, size * (.9 + .2 * Math.abs(Math.sin(x * 3)))); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); });
    mesh.userData.moves = true; mesh.userData.mirrored = 0; mesh.frustumCulled = false; parent.add(mesh);
  };
  const shapes = [0, 1].map(i => fir(5 + i * 8, detailed ? 92 : 46, detailed ? 8 : 5)), small = fir(3, detailed ? 46 : 26, 4);
  shapes.forEach((shape, i) => plant(shape, near.filter((_, k) => k % shapes.length === i))); plant(small, far);
  // The bough of a fir that stands beside the window
  const hanging = new THREE.Group(), grown = fresh(), random = seeded(77);
  for (const [x, y, z, turn, long] of [[0, 0, 0, -.12, 15], [2, -.1, .6, -.5, 9], [3, .2, -.4, .35, 10]] as const) bough(grown, new THREE.Vector3(x, y, z), turn, long, .34, random, 16, .62);
  const mesh = new THREE.Mesh(shapeOf(grown), look); mesh.userData.moves = true; mesh.userData.mirrored = 0; mesh.frustumCulled = false; hanging.add(mesh); parent.add(hanging);
  return { hanging };
}
