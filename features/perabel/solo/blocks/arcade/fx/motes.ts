import * as THREE from "three";
import { legsOf, type Flight, type Leg } from "@/features/perabel/solo/blocks/arcade/fx/flight";

/** What a mote looks like. Those up to "beam" are light and add to what lies behind them, the others cover it. */
export const moteLooks = ["dot", "streak", "star", "ring", "ember", "pixelight", "flare", "flame", "beam",
  "shard", "bubble", "leaf", "pixel", "flake", "sprinkle", "bean", "drop", "foam", "smoke", "petal", "ink", "cross", "bar"] as const;
export type MoteLook = (typeof moteLooks)[number];
const LIGHTS = moteLooks.indexOf("shard");
export type Mote = Flight & {
  look: MoteLook; size: number; color: string;
  /** Its colour at the end: an ember cools from yellow to a dark red. */
  cold?: string;
  /** How large it is at its end, against its beginning. */
  grown?: number;
  /** How much longer it is drawn the faster it flies. */
  long?: number;
  spin?: number;
  /** How much it covers or shines, and the part of its life in which it appears. */
  much?: number; rise?: number;
  /** It goes on and off so many times a second. */
  blink?: number;
  /** Its own number from 0 to 1, when the place of its end must be known. */
  luck?: number;
  /** It may cover the board at full strength, for things that are meant to be read there. */
  loud?: boolean;
};

/** How far whirls have carried a mote after `t` seconds, as the shader has it. */
export function strayAt(t: number, s: number): [number, number, number] {
  const { sin, cos } = Math, much = 1 - Math.exp(-t * 1.6);
  return [(sin(t * 3.1 + s * 40) + .5 * sin(t * 6.7 + s * 91)) * much, (.7 * cos(t * 2.3 + s * 70) + .4 * sin(t * 5.9 + s * 33)) * much, .6 * sin(t * 2.7 + s * 20) * much];
}

export const noise = /* glsl */ `
  float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float blur2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), f.x), f.y); }
  float cloud2(vec2 p) { return blur2(p) * 0.55 + blur2(p * 2.1 + 7.3) * 0.3 + blur2(p * 4.3 + 3.1) * 0.15; }`;
/** Every look as a formula on a square from -1 to 1: `a` is how much it covers, `tint` its colour. */
const lights = /* glsl */ `
  if (kind == 0) a = exp(-r * r * 5.0) * smoothstep(1.0, 0.8, r) + 0.7 * exp(-r * r * 40.0);
  else if (kind == 1) { float w = 1.0 - smoothstep(0.0, 1.0, abs(p.x)), tail = smoothstep(-1.0, 0.75, p.y) * (1.0 - smoothstep(0.75, 1.0, p.y)); a = w * w * tail; tint = mix(tint, vec3(2.2), 0.6 * a * a); }
  else if (kind == 2) { vec2 q = abs(p); a = 0.055 / (q.x * q.y * 14.0 + 0.03 + r * 0.25) * (1.0 - smoothstep(0.3, 1.0, r)) + exp(-r * r * 30.0); a *= 0.7 + 0.3 * sin(age * 21.0 + seed * 60.0); tint = mix(tint, vec3(1.6), exp(-r * r * 26.0)); }
  else if (kind == 3) { float w = 0.03 + 0.09 * (1.0 - u); a = (1.0 - smoothstep(0.0, w, abs(r - 0.88))) * 0.9 + smoothstep(0.3, 0.88, r) * step(r, 0.88) * 0.1; }
  else if (kind == 4) { a = exp(-r * r * 7.0) * (1.0 - smoothstep(0.8, 1.0, r)) * (0.72 + 0.28 * sin(age * 17.0 + seed * 50.0)); tint *= 1.0 + 1.4 * exp(-r * r * 30.0); }
  else if (kind == 5) { vec2 q = abs(p); a = step(max(q.x, q.y), 0.8) + 0.25 * (1.0 - smoothstep(0.8, 1.0, max(q.x, q.y))); }
  else if (kind == 6) { a = exp(-abs(p.y) * 26.0) * (1.0 - smoothstep(0.1, 1.0, abs(p.x))) + exp(-r * r * 60.0); tint = mix(tint, vec3(2.0), exp(-r * r * 50.0)); }
  else if (kind == 7) {
    // A tongue of fire: noise that runs upwards eats its edge
    vec2 q = p; q.x *= 1.0 + 0.55 * (p.y + 1.0); float n = cloud2(vec2(p.x * 2.2 + seed * 31.0, p.y * 1.7 - age * 3.4 + seed * 17.0));
    float body = 1.0 - length(q * vec2(1.15, 0.9)); a = smoothstep(0.08, 0.5, body + (n - 0.55) * (0.75 + 0.5 * u)); tint = mix(tint * vec3(0.9, 0.35, 0.12), tint * vec3(1.7, 1.35, 0.8), a * a * (1.0 - 0.55 * u)); a *= 0.8;
  }
  else { a = (1.0 - smoothstep(0.0, 1.0, abs(p.x))) * smoothstep(-1.0, -0.2, p.y) * (1.0 - smoothstep(0.1, 1.0, p.y)) * 0.5; }
  a *= shown;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint * a, a);`;
const solids = /* glsl */ `
  float edge = fwidth(p.x) * 1.5;
  if (kind == 9) {
    // A chip of a block, bright on the side of the light
    vec2 q = abs(p) + p.yx * vec2(0.22, -0.18) * (seed - 0.5); float d = max(q.x, q.y);
    a = 1.0 - smoothstep(0.82 - edge, 0.82, d); float face = 1.0 - smoothstep(0.62 - edge, 0.62, d);
    tint *= mix(0.55 + 0.9 * step(p.x * 0.8, p.y), 1.0 + 0.25 * p.y, face);
  } else if (kind == 10) {
    // Nearly nothing in the middle and a bright rim: a skin that is seen edge on. Colours of a thin film run over it, a window lights it from above and the ground from below.
    vec2 q = p * (1.0 + 0.05 * vec2(sin(age * 9.0 + seed * 40.0 + p.y * 3.0), cos(age * 8.0 + seed * 23.0 + p.x * 3.0))); float d = length(q) / 0.93, z = sqrt(max(0.0, 1.0 - d * d)), rim = pow(1.0 - z, 2.6);
    float inside = 1.0 - smoothstep(1.0 - edge * 1.2, 1.0, d); vec2 s = q - vec2(-0.34, 0.44); s = vec2(s.x * 0.8 + s.y * 0.6, s.y * 0.8 - s.x * 0.6);
    float shine = 1.0 - smoothstep(0.07, 0.2, length(s * vec2(0.62, 1.5))), spark = 1.0 - smoothstep(0.02, 0.07, length(q - vec2(-0.12, 0.66))), low = smoothstep(0.55, 0.92, d) * smoothstep(0.1, 0.9, dot(normalize(q + 1e-4), vec2(0.45, -0.9)));
    vec3 film = 0.5 + 0.5 * cos(6.283 * (d * 1.35 + 0.2 * q.y + age * 0.15 + seed) + vec3(0.0, 2.1, 4.2));
    a = inside * (0.035 + 0.62 * rim + 0.42 * low); tint = tint * (0.55 + 0.75 * rim) + film * tint * 0.5 * rim + tint * low * 0.45;
    float lit = max(shine, spark) * inside; a = max(a, lit * 0.95); tint = mix(tint, vec3(1.7), lit);
  } else if (kind == 11) {
    // A leaf with five points and a rib
    float t = atan(p.x, p.y + 0.15), wide = 0.42 + 0.5 * pow(abs(cos(t * 2.5)), 1.4); r = length(p + vec2(0.0, 0.15));
    a = 1.0 - smoothstep(wide - edge * 2.0, wide, r); tint *= (0.75 + 0.4 * smoothstep(0.0, 0.5, r)) * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.07, abs(p.x))));
  } else if (kind == 12) { vec2 q = abs(p); float d = max(q.x, q.y); a = step(d, 0.9); tint *= d > 0.62 ? (p.y > -p.x ? 1.25 : 0.6) : 1.0; }
  else if (kind == 13) {
    float turn = 3.14159265 / 3.0, t = mod(atan(p.x, p.y) + turn * 0.5, turn) - turn * 0.5; vec2 q = vec2(abs(sin(t)), cos(t)) * r;
    a = (1.0 - smoothstep(0.1 - edge, 0.1, q.x)) * step(q.y, 0.95);
    a = max(a, (1.0 - smoothstep(0.09 - edge, 0.09, abs(q.x - (0.72 - q.y) * 0.8))) * step(0.4, q.y) * step(q.y, 0.72)); a *= 0.95;
  } else if (kind == 14) { float d = length(vec2(p.x, p.y - clamp(p.y, -0.62, 0.62))); a = 1.0 - smoothstep(0.36 - edge, 0.36, d); tint *= 0.75 + 0.6 * (1.0 - smoothstep(-0.25, 0.3, p.x)); }
  else if (kind == 15) { float d = length(p * vec2(1.35, 1.0)); a = 1.0 - smoothstep(0.95 - edge, 0.95, d); float rib = abs(p.x - 0.16 * sin(p.y * 3.0)); tint *= (1.25 - 0.5 * d) * (0.35 + 0.65 * smoothstep(0.03, 0.12, rib)); }
  else if (kind == 16) {
    // Water shows what lies behind it upside down: dark above, light below, and a small image of the sun
    vec2 q = p; q.x *= 1.0 + 0.35 * smoothstep(-0.2, 1.0, p.y); float d = length(q) / 0.92, rim = smoothstep(0.35, 1.0, d);
    a = (1.0 - smoothstep(1.0 - edge * 1.4, 1.0, d)) * (0.34 + 0.5 * rim); tint *= mix(1.25, 0.5, smoothstep(-0.7, 0.8, q.y + 0.25 * q.x)) + 0.5 * rim * smoothstep(0.1, -0.9, q.y);
    float lit = 1.0 - smoothstep(0.1, 0.2, length(q - vec2(-0.3, 0.38))); a = max(a, lit * step(d, 1.0)); tint = mix(tint, vec3(2.0), lit);
  } else if (kind == 17) {
    // Foam is many small bubbles that burst at the edge first
    float n = cloud2(p * 2.6 + seed * 40.0), cell = blur2(p * 9.0 + seed * 20.0); a = smoothstep(0.25, 0.45, 1.0 - r + (n - 0.5) * 0.9 - u * 0.6 * cell) * (0.7 + 0.3 * cell); tint *= 0.82 + 0.3 * n + 0.14 * p.y;
  } else if (kind == 18) {
    // Smoke and steam turn as they spread, and thin out from holes in them
    float turn = seed * 6.0 + age * 0.5; vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p; float n = cloud2(q * 1.5 + seed * 50.0 + age * 0.25);
    a = smoothstep(0.0, 0.75, (1.0 - r) * 1.15 + (n - 0.62) * (0.7 + 0.8 * u)) * 0.5; tint *= 0.72 + 0.5 * n + 0.2 * p.y;
  } else if (kind == 19) {
    // A petal of a cherry blossom with its notch, deeper in colour where it grew
    vec2 q = p * vec2(1.25, 1.0); float w = 0.62 * sqrt(max(0.0, 1.0 - q.y * q.y)) * (0.78 + 0.22 * q.y), notch = 0.2 * (1.0 - smoothstep(0.0, 0.22, abs(q.x)));
    a = (1.0 - smoothstep(w - edge * 2.0, w, abs(q.x))) * (1.0 - smoothstep(0.94 - notch - edge, 0.94 - notch, q.y)); tint = mix(tint * vec3(0.95, 0.55, 0.68), tint, smoothstep(-0.9, 0.1, p.y)) * (0.9 + 0.2 * p.x);
  } else if (kind == 20) {
    // A blot of ink with a wet, darker edge and dry bristles
    float t = atan(p.y, p.x), n = blur2(vec2(t * 2.5 + seed * 30.0, seed * 9.0)) * 0.34 + blur2(vec2(t * 9.0, seed * 50.0)) * 0.16, d = r + n; a = (1.0 - smoothstep(0.82, 0.9, d)) * (0.72 + 0.28 * smoothstep(0.4, 0.8, d)) * (0.8 + 0.2 * blur2(p * 8.0 + seed * 9.0));
  } else if (kind == 21) { vec2 q = abs(floor((p * 0.5 + 0.5) * 5.0) - 2.0); a = min(q.x, q.y) < 0.5 && max(q.x, q.y) < (mod(floor(age * 12.0 + seed * 4.0), 2.0) > 0.5 ? 2.5 : 1.5) ? 1.0 : 0.0; if (max(q.x, q.y) < 0.5) tint = mix(tint, vec3(1.5), 0.7); }
  else { vec2 q = abs(p); a = step(q.x, 0.3) * step(q.y, 0.95); tint *= p.y > 0.3 ? 1.25 : p.y > -0.3 ? 1.0 : 0.7; }
  a *= shown;
  if (a < 0.008) discard;
  gl_FragColor = vec4(tint, a);`;

export type MoteField = {
  most: number;
  /** A field in which the player reads the game, by its middle and half its size: whatever flies over it soon grows faint. */
  quiet: { x: number; y: number; w: number; h: number };
  /** On the little console everything moves by whole dots and at the pace of its screen. */
  dotted?: boolean;
};
const PARTS = ["born", "pace", "force", "form", "tone", "cold", "phase"] as const;

/** Small things that fly, worked out by the graphics card alone: each is written once when it starts, into the place of the oldest one. All of them take two draw calls. */
export function createMotes(parent: THREE.Object3D, { most, quiet, dotted = false }: MoteField) {
  const now = { value: 0 }, field = { value: new THREE.Vector4(quiet.x, quiet.y, quiet.w, quiet.h) }, tone = new THREE.Color(), cold = new THREE.Color(), legs: Leg[] = [];
  const pool = (solid: boolean) => {
    const shape = new THREE.InstancedBufferGeometry(), size = Math.ceil(most * .6);
    shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    // One buffer for all that is told about a mote, so that new ones travel to the graphics card in one piece.
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(size * PARTS.length * 4), PARTS.length * 4).setUsage(THREE.DynamicDrawUsage), array = data.array as Float32Array, stride = data.stride;
    PARTS.forEach((name, at) => shape.setAttribute(name, new THREE.InterleavedBufferAttribute(data, 4, at * 4)));
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { now, field }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
      // born: place and time. pace: speed and life. force: fall, drag, swirl, stretch. form: size, growth, spin, look. tone: colour and luck. cold: last colour and strength. phase: age at the start, whole life, rise, blink (below 0 it is loud).
      vertexShader: /* glsl */ `
        attribute vec4 born, pace, force, form, tone, cold, phase; uniform float now; uniform vec4 field; varying vec2 at; varying vec3 color; varying float shown, seed, age, u; flat varying int kind;
        vec3 stray(float t, float s) { return vec3(sin(t * 3.1 + s * 40.0) + 0.5 * sin(t * 6.7 + s * 91.0), 0.7 * cos(t * 2.3 + s * 70.0) + 0.4 * sin(t * 5.9 + s * 33.0), 0.6 * sin(t * 2.7 + s * 20.0)) * (1.0 - exp(-t * 1.6)); }
        void main() {
          float t = now - born.w; at = position.xy; seed = tone.a; kind = int(form.w + 0.5); shown = 0.0;
          if (t < 0.0 || t >= pace.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          ${dotted ? "t = floor(t * 30.0) / 30.0;" : ""}
          age = phase.x + t; u = age / phase.y; color = mix(tone.rgb, cold.rgb, smoothstep(0.0, 0.9, u));
          float slow = exp(-force.y * t), way = force.y > 0.01 ? (1.0 - slow) / force.y : t, down = force.y > 0.01 ? (t - way) / force.y : t * t * 0.5;
          vec3 p = born.xyz + pace.xyz * way - vec3(0.0, force.x * down, 0.0) + force.z * (stray(age, seed) - stray(phase.x, seed));
          ${dotted ? "p = floor(p * 7.0 + 0.5) / 7.0;" : ""}
          vec3 fast = pace.xyz * slow - vec3(0.0, force.x * way, 0.0);
          vec4 seen = modelViewMatrix * vec4(p, 1.0); vec2 screen = (modelViewMatrix * vec4(fast, 0.0)).xy;
          float speed = length(screen), rise = max(phase.z, 0.001), size = form.x * mix(1.0, form.y, u * (2.0 - u)) * (phase.x > 0.0 ? 1.0 : smoothstep(0.0, 0.03, t));
          vec2 q = position.xy * size, up = vec2(0.0, 1.0);
          if (force.w > 0.0 && speed > 0.01) { float more = min(force.w * speed, 9.0); up = screen / speed; q.y *= 1.0 + more; q.x /= sqrt(1.0 + more * 0.3); }
          else if (kind == 7 || kind == 8 || kind == 6) q.y *= kind == 6 ? 1.0 : 1.5;
          else { float turn = ${dotted ? "floor(seed * 4.0) * 1.5708 + floor(form.z * age) * 1.5708" : "seed * 6.283 * step(0.001, abs(form.z)) + form.z * age"}; up = vec2(sin(turn), cos(turn)); if (form.z != 0.0 && (kind == 11 || kind == 19 || kind == 13 || kind == 9 || kind == 15)) q.x *= 0.25 + 0.75 * abs(cos(age * (3.0 + seed * 4.0) + seed * 9.0)); }
          // Bubbles give way to the water as they rise.
          if (kind == 10) q *= 1.0 + 0.11 * vec2(1.0, -1.0) * sin(age * (11.0 - 4.0 * clamp(form.x, 0.0, 1.0)) + seed * 30.0) + vec2(0.05, -0.05);
          seen.xy += vec2(up.y, -up.x) * q.x + up * q.y;
          gl_Position = projectionMatrix * seen;
          vec2 inside = smoothstep(field.zw, field.zw - 0.8, abs(p.xy - field.xy));
          shown = cold.a * (1.0 - smoothstep(0.55, 1.0, u)) * smoothstep(0.0, rise, u + 0.001) * (1.0 - (phase.w < 0.0 ? 0.0 : kind == 10 || kind == 16 ? 0.25 : 0.74) * inside.x * inside.y * smoothstep(0.28, 0.6, age));
          if (phase.w > 0.0) shown *= step(0.35, fract(age * phase.w + seed));
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 at; varying vec3 color; varying float shown, seed, age, u; flat varying int kind;
        ${noise}
        void main() {
          vec2 p = at; vec3 tint = color; float r = length(p), a = 0.0;
          ${solid ? solids : lights}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = solid ? 4 : 5;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    let next = 0, until = -1, dirty: [number, number] | null = null;
    return {
      add(mote: Mote) {
        const { look, size: wide, color, cold: last = color, life, fall = 0, drag = 0, swirl = 0, grown = .3, long = 0, spin = 0, much = 1, rise = 0, blink = 0, loud, luck = Math.random() } = mote, bright = solid ? 1.1 : 1.9;
        tone.set(color); cold.set(last);
        for (const leg of legsOf(mote, legs)) {
          const at = next * stride;
          next = (next + 1) % size;
          array[at] = leg.x; array[at + 1] = leg.y; array[at + 2] = leg.z; array[at + 3] = now.value + leg.from;
          array[at + 4] = leg.vx; array[at + 5] = leg.vy; array[at + 6] = leg.vz; array[at + 7] = leg.life;
          array[at + 8] = leg.vx || leg.vy ? fall : 0; array[at + 9] = drag; array[at + 10] = swirl; array[at + 11] = long;
          array[at + 12] = wide; array[at + 13] = grown; array[at + 14] = spin; array[at + 15] = moteLooks.indexOf(look);
          array[at + 16] = tone.r * bright; array[at + 17] = tone.g * bright; array[at + 18] = tone.b * bright; array[at + 19] = luck;
          array[at + 20] = cold.r * bright; array[at + 21] = cold.g * bright; array[at + 22] = cold.b * bright; array[at + 23] = much;
          array[at + 24] = leg.age; array[at + 25] = life; array[at + 26] = rise; array[at + 27] = loud ? -1 : blink;
          until = Math.max(until, now.value + leg.from + leg.life);
          const row = at / stride;
          shape.instanceCount = Math.max(mesh.visible ? shape.instanceCount : 0, row + 1);
          // The place of the oldest is taken again, so what is new may lie at both ends.
          dirty = !dirty ? [row, row + 1] : row < dirty[0] ? [0, size] : [dirty[0], Math.max(dirty[1], row + 1)];
          mesh.visible = true;
        }
      },
      step() {
        if (dirty) { data.clearUpdateRanges(); data.addUpdateRange(dirty[0] * stride, (dirty[1] - dirty[0]) * stride); data.needsUpdate = true; }
        dirty = null;
        if (mesh.visible && now.value >= until) { mesh.visible = false; next = 0; until = -1; }
        return mesh.visible;
      },
      clear() { array.fill(0); dirty = [0, size]; until = -1; next = 0; },
      warm(on: boolean) { mesh.visible = on; shape.instanceCount = 1; },
    };
  };
  const light = pool(false), solid = pool(true);
  return {
    add(mote: Mote) { (moteLooks.indexOf(mote.look) < LIGHTS ? light : solid).add(mote); },
    /** Moves the time on. Returns whether anything still flies. */
    step(seconds: number) {
      now.value += seconds;
      const flying = [light.step(), solid.step()].some(Boolean);
      // The clock starts anew whenever nothing flies, so it stays exact in a long game.
      if (!flying) now.value = 0;
      return flying;
    },
    clear() { light.clear(); solid.clear(); },
    /** Draws them once out of sight, so that their shaders are ready when the first is needed. */
    warm(on: boolean) { light.warm(on); solid.warm(on); },
  };
}
export type Motes = ReturnType<typeof createMotes>;
