import * as THREE from "three";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";

/** What floats in the air of a place. */
export type Air = {
  drift: { look: "dust" | "petal" | "spark" | "twinkle" | "pixel" | "bubble"; count: number; color: number; size: number; strength: number };
  /** Cups and bowls that steam, measured on the table. */
  steam: Place3[];
};
const PUFFS = 14;
/** Dust stays in this box around the table: half its width, its height and half its depth. */
const ROOM: Place3 = [19, 15, 15];
/** Where things float: in a box on the height `base`. Petals keep `clear` of the middle. */
export type Room = { size: Place3; base: number; clear: number };

const shared = /* glsl */ `
  uniform float time, stand, reach; uniform vec2 window; attribute vec4 seed; varying float shown, deep; varying vec4 own;
  void place(vec3 p, float size) {
    vec4 seen = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(size * reach / -seen.z, 1.0, 220.0);
    deep = -seen.z;
    own = seed;
  }`;
const floating = /* glsl */ `void main() {
    vec3 p = (fract(seed.xyz + vec3(0.004, 0.0025, 0.003) * time * (0.4 + seed.w)) * 2.0 - 1.0) * box;
    p += vec3(sin(time * 0.21 + seed.w * 40.0), sin(time * 0.17 + seed.x * 40.0), cos(time * 0.19 + seed.y * 40.0)) * 0.6;
    p.y = p.y * 0.5 + box.y * 0.5 + 0.4;
    // The air over the game is almost clear.
    float open = mix(0.3, 1.0, smoothstep(5.0, 9.0, length(p.xz)));
    shown = open * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.4 + seed.w) + seed.x * 60.0), 3.0));
    place(p, min(size * (0.5 + seed.w), size * (0.5 + seed.w) * 14.0 / max(14.0, 32.0 - length(p - cameraPosition))));
  }`;
const paths = {
  dust: floating, twinkle: floating, pixel: floating,
  bubble: /* glsl */ `void main() {
    float rise = fract(seed.y + time * (0.03 + 0.04 * seed.w));
    vec3 p = vec3((seed.x * 2.0 - 1.0) * box.x, rise * box.y, (seed.z * 2.0 - 1.0) * box.z);
    p.x += sin(time * (1.2 + seed.w) + seed.z * 30.0) * 0.35 * (0.4 + rise);
    // They rise beside the game, never over it.
    float beside = clear - abs(p.x);
    if (beside > 0.0) p.x += (p.x < 0.0 ? -1.0 : 1.0) * beside;
    shown = smoothstep(0.0, 0.08, rise) * smoothstep(1.0, 0.94, rise);
    place(p, size * (0.35 + seed.w));
  }`,
  petal: /* glsl */ `void main() {
    float fall = fract(seed.y + time * (0.018 + 0.014 * seed.w));
    vec3 p = vec3((seed.x * 2.0 - 1.0) * box.x, (1.0 - fall) * box.y, (seed.z * 2.0 - 1.0) * box.z);
    p.xz += vec2(sin(time * 0.6 + seed.w * 30.0), cos(time * 0.45 + seed.x * 30.0)) * 1.3;
    // Petals fall beside the game, never onto it.
    float beside = clear - abs(p.x);
    if (beside > 0.0) p.x += (p.x < 0.0 ? -1.0 : 1.0) * beside;
    shown = smoothstep(0.0, 0.12, fall) * smoothstep(1.0, 0.9, fall);
    place(p, size * (0.7 + 0.6 * seed.w));
  }`,
  spark: /* glsl */ `void main() {
    float rise = fract(seed.y + time * (0.05 + 0.05 * seed.w));
    vec3 p = vec3((seed.x * 2.0 - 1.0) * box.x, rise * box.y, -box.z * (0.55 + 0.6 * seed.z));
    p.xz += vec2(sin(time * 0.9 + seed.w * 30.0), cos(time * 0.7 + seed.x * 30.0)) * (0.3 + rise);
    shown = smoothstep(0.0, 0.1, rise) * pow(1.0 - rise, 1.5) * (0.6 + 0.4 * sin(time * 9.0 + seed.w * 50.0));
    place(p, size * (0.5 + seed.w));
  }`,
  steam: /* glsl */ `attribute vec3 from; void main() {
    float rise = fract(seed.x + time * (0.09 + 0.04 * seed.y));
    vec3 p = from + vec3(sin(rise * 5.0 + seed.z * 9.0 + time * 0.3) * 0.35 * rise, rise * 2.6, cos(rise * 4.0 + seed.w * 9.0) * 0.3 * rise);
    shown = smoothstep(0.0, 0.18, rise) * pow(1.0 - rise, 1.4);
    place(p, size * (0.5 + rise * 1.5));
  }`,
};
const looks = {
  dust: "float a = exp(-dot(p, p) * 5.0) - 0.007;",
  spark: "float a = exp(-dot(p, p) * 7.0) * 1.6 - 0.002;",
  twinkle: "float a = exp(-dot(p, p) * 26.0) + 0.75 * exp(-abs(p.x) * 26.0 - abs(p.y) * 3.6) + 0.75 * exp(-abs(p.y) * 26.0 - abs(p.x) * 3.6); a *= smoothstep(1.0, 0.6, length(p));",
  pixel: "float a = step(max(abs(p.x), abs(p.y)), 0.55) * 0.8; tint = mix(tint, vec3(0.35, 0.95, 0.8), step(0.66, own.x)); tint = mix(tint, vec3(1.0, 0.35, 0.45), step(0.83, own.y));",
  bubble: `float far = length(p), a = smoothstep(0.98, 0.9, far) * (0.1 + 0.75 * smoothstep(0.55, 0.94, far)) + 0.9 * smoothstep(0.26, 0.1, length(p - vec2(-0.38, -0.42)));`,
  petal: `float t = time * (0.7 + own.w) + own.x * 20.0; p = mat2(cos(t), sin(t), -sin(t), cos(t)) * p; p.y /= 0.35 + 0.65 * abs(sin(t * 0.8 + own.y * 9.0));
    float a = smoothstep(1.0, 0.8, length(vec2(p.x * 1.15, p.y * (1.7 + 0.5 * p.x)))); tint *= 0.82 + 0.22 * p.x;`,
  steam: `float t = own.w * 20.0 + time * 0.25; vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * p;
    float a = exp(-dot(p, p) * 3.2) * (0.55 + 0.45 * sin(q.x * 4.0 + sin(q.y * 5.0 + t))) - 0.02;`,
};

/** Dust, petals, sparks and steam. They move in the shader and are drawn over the finished picture, so a still game costs little. */
export function createParticles(depth: THREE.Texture, reach: () => number, room: Room = { size: ROOM, base: 0, clear: 7.5 }) {
  const scene = new THREE.Scene(), clock = { value: 0 }, stand = { value: 0 }, far = { value: 1 }, window = { value: new THREE.Vector2() };
  function add(look: keyof typeof looks, count: number, color: number, size: number, strength: number, from?: Place3[]) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    shape.setAttribute("seed", new THREE.BufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));
    if (from) shape.setAttribute("from", new THREE.BufferAttribute(Float32Array.from(Array.from({ length: count }, (_, i) => from[i % from.length]).flat()), 3));
    const light = look !== "petal" && look !== "steam" && look !== "pixel";
    const points = new THREE.Points(shape, new THREE.ShaderMaterial({
      uniforms: { time: clock, stand, reach: far, window, depth: { value: depth }, box: { value: new THREE.Vector3(...room.size) }, clear: { value: room.clear }, color: { value: new THREE.Color(color) }, size: { value: size }, strength: { value: strength } },
      vertexShader: `uniform vec3 box; uniform float size, clear; ${shared} ${paths[look]}`,
      fragmentShader: `uniform sampler2D depth; uniform vec3 color; uniform float time, stand, strength; uniform vec2 window; uniform mat4 projectionMatrix; varying float shown, deep; varying vec4 own;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0; vec3 tint = color;
          ${looks[look]}
          // Fades where it would cut into something solid.
          float z = texture2D(depth, gl_FragCoord.xy / window).r * 2.0 - 1.0, solid = projectionMatrix[3][2] / (z + projectionMatrix[2][2]);
          a = clamp(a, 0.0, 1.0) * shown * strength * stand * clamp((solid - deep) * 2.0, 0.0, 1.0);
          if (a < 0.002) discard;
          gl_FragColor = vec4(tint, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: light ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    points.frustumCulled = false;
    points.position.y = room.base;
    scene.add(points);
  }
  function empty() {
    for (const points of [...scene.children] as THREE.Points[]) { points.geometry.dispose(); (points.material as THREE.Material).dispose(); scene.remove(points); }
  }
  return {
    fill({ drift, steam }: Air, tableTop: number, compact: boolean) {
      empty();
      add(drift.look, Math.round(drift.count * (compact ? 0.5 : 1)), drift.color, drift.size, drift.strength);
      const cups = steam.map(([x, y, z]): Place3 => [x, y + tableTop, z]);
      if (cups.length) add("steam", cups.length * PUFFS, 0xfff6ea, 0.95, 0.13, cups);
    },
    draw(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, now: number, standing: number) {
      if (!standing) return;
      clock.value = now / 1000 % 3600;
      stand.value = standing;
      far.value = reach();
      renderer.getDrawingBufferSize(window.value);
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
    dispose: empty,
  };
}
