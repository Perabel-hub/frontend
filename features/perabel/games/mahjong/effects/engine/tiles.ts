import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mahjongArt } from "@/features/perabel/games/mahjong/mahjong-art";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

export type TilePose = { at: THREE.Vector3; turn: THREE.Quaternion; /** Its width. */ size: number; /** Light on its edges and in its sign. */ glow?: number; alpha?: number; tone?: THREE.Color; /** From 0 to 1 light runs over it. */ sweep?: number };
const COLUMNS = 8, ROWS = 5, MOST = COLUMNS * ROWS, HIGH = 1.36, THICK = 0.66;
const vertex = /* glsl */ `
attribute vec4 tone; attribute vec3 state; varying vec3 facing, seen, here, side; varying vec4 dye; varying vec3 own;
void main() { here = position; side = normal; dye = tone; own = state; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); seen = -p.xyz; facing = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * p; }`;
const fragment = /* glsl */ `
uniform sampler2D faces; uniform float time; uniform vec3 key, rim; varying vec3 facing, seen, here, side; varying vec4 dye; varying vec3 own; ${fxNoise}
float inkAt(vec2 uv) { vec3 c = texture2D(faces, uv).rgb; return dot(c, vec3(0.33)); }
void main() {
  vec3 n = normalize(facing), v = normalize(seen), lamp = normalize(vec3(-0.4, 0.75, 0.65)); float cell = floor(own.x + 0.5), front = smoothstep(0.55, 0.95, side.z);
  float back = smoothstep(-0.02, -0.06, here.z), grain = fxFbm(here.xy * vec2(7.0, 30.0) + cell * 3.0);
  vec3 ivory = mix(vec3(0.84, 0.76, 0.58), vec3(0.93, 0.87, 0.73), grain), jade = mix(vec3(0.016, 0.13, 0.075), vec3(0.03, 0.23, 0.13), grain), base = mix(ivory, jade, back);
  vec2 on = vec2(here.x, here.y / ${HIGH}) / 0.94 + 0.5, uv = (vec2(mod(cell, ${COLUMNS}.0), ${ROWS - 1}.0 - floor(cell / ${COLUMNS}.0)) + clamp(on, 0.02, 0.98)) / vec2(${COLUMNS}.0, ${ROWS}.0);
  float sign = 0.0;
  if (front > 0.0 && cell >= 0.0) {
    // The signs are cut into the tile: their edges catch the light and their ground lies in the shade.
    vec2 px = vec2(0.9) / vec2(textureSize(faces, 0)); float mid = inkAt(uv), dx = inkAt(uv + vec2(px.x, 0.0)) - inkAt(uv - vec2(px.x, 0.0)), dy = inkAt(uv + vec2(0.0, px.y)) - inkAt(uv - vec2(0.0, px.y));
    vec3 paint = texture2D(faces, uv).rgb; sign = smoothstep(0.8, 0.45, mid); base = mix(base, paint * mix(vec3(1.0), vec3(0.95, 0.9, 0.8), 0.6), front); n = normalize(n + vec3(dx, dy, 0.0) * 1.5 * front);
  }
  float wrap = max(0.0, dot(n, lamp) * 0.7 + 0.3), fresnel = pow(1.0 - max(0.0, dot(n, v)), 3.0), gleam = pow(max(0.0, dot(n, normalize(lamp + v))), 50.0);
  vec3 color = base * (key * wrap * 0.86 + vec3(0.17, 0.165, 0.17)) + key * gleam * 0.55 + rim * fresnel * 0.5;
  // Resin lets a little light through at its edges.
  color += base * vec3(0.5, 0.22, 0.08) * pow(1.0 - abs(dot(n, v)), 2.0) * (1.0 - back) * 0.7;
  float edge = 1.0 - front * smoothstep(0.5, 0.44, max(abs(here.x), abs(here.y) / ${HIGH}));
  color += dye.rgb * own.y * (0.02 + 0.55 * edge * front + 0.9 * sign * front + fresnel * 0.9);
  float run = exp(-fxSquare((here.x + here.y * 0.5 - (own.z * 3.2 - 1.6)) * 5.0)) * step(0.001, own.z) * step(own.z, 0.999); color += (key + dye.rgb) * run * front * 1.1;
  gl_FragColor = vec4(color, dye.a); ${fxOut}
}`;
/** Real tiles for the shows. All of them are drawn at once. */
export function createTiles(parent: THREE.Object3D, compact: boolean) {
  const size = compact ? 112 : 192, sheet = document.createElement("canvas"), c = sheet.getContext("2d")!, cells = new Map<string, number>();
  sheet.width = size * COLUMNS; sheet.height = Math.round(size * HIGH) * ROWS;
  const faces = new THREE.CanvasTexture(sheet); faces.colorSpace = THREE.SRGBColorSpace; faces.anisotropy = 8;
  const shape = new RoundedBoxGeometry(1, HIGH, THICK, compact ? 2 : 4, 0.09), tone = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage), state = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("tone", tone); shape.setAttribute("state", state);
  const uniforms = { faces: { value: faces }, time: { value: 0 }, key: { value: new THREE.Color("#fff1d6") }, rim: { value: new THREE.Color("#8fa6c8") } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true }), mesh = new THREE.InstancedMesh(shape, material, MOST), m = new THREE.Matrix4(), scale = new THREE.Vector3();
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.count = 0; parent.add(mesh);
  function cellOf(face: string) {
    let cell = cells.get(face);
    if (cell === undefined) {
      if (cells.size >= MOST) cells.clear();
      cells.set(face, cell = cells.size); c.save(); c.translate(cell % COLUMNS * size, Math.floor(cell / COLUMNS) * Math.round(size * HIGH)); c.beginPath(); c.rect(0, 0, size, size * HIGH); c.clip(); c.scale(size / 100, size / 100); mahjongArt.face(c, face, 100 * HIGH); c.restore(); faces.needsUpdate = true;
    }
    return cell;
  }
  return {
    uniforms,
    /** Paints these before they are needed. */
    ready(list: number[]) { for (const tile of list) cellOf(String(tile)); },
    get count() { return mesh.count; },
    begin(now: number) { uniforms.time.value = now; mesh.count = 0; },
    /** Draws one tile; without a number only its back is ever seen. */
    draw(tile: number | null, { at, turn, size: wide, glow = 0, alpha = 1, tone: dye, sweep = 0 }: TilePose) {
      const i = mesh.count; if (i >= MOST || alpha <= 0.01 || wide <= 0) return;
      mesh.count++; mesh.setMatrixAt(i, m.compose(at, turn, scale.setScalar(wide))); tone.setXYZW(i, dye?.r ?? 1, dye?.g ?? 0.72, dye?.b ?? 0.3, alpha); state.setXYZ(i, tile === null ? -1 : cellOf(String(tile)), glow, sweep);
    },
    end() { if (mesh.count) mesh.instanceMatrix.needsUpdate = tone.needsUpdate = state.needsUpdate = true; mesh.visible = mesh.count > 0; },
    dispose() { mesh.removeFromParent(); mesh.dispose(); shape.dispose(); material.dispose(); faces.dispose(); },
  };
}
export type TileSet = ReturnType<typeof createTiles>;
