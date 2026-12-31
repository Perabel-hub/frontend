import * as THREE from "three";
import { LIGHTS, sparkLooks, type Spark } from "@/features/perabel/shared/effects/sparks";

/** Every look as a formula on a square from -1 to 1: `a` is how much it covers, `tint` its colour. */
const lights = /* glsl */ `
  float r = length(p), a = 0.0;
  if (kind == 0) a = exp(-r * r * 5.0) + 0.7 * exp(-r * r * 40.0);
  else if (kind == 1) { a = smoothstep(1.0, 0.0, abs(p.x)) * smoothstep(1.0, 0.2, abs(p.y)); a *= a; tint = mix(tint, vec3(2.0), 0.5 * a * a); }
  else if (kind == 2) { vec2 q = abs(p); a = 0.055 / (q.x * q.y * 14.0 + 0.03 + r * 0.25) * smoothstep(1.0, 0.3, r) + exp(-r * r * 30.0); a *= 0.7 + 0.3 * sin(age * 21.0 + seed * 60.0); tint = mix(tint, vec3(1.6), exp(-r * r * 26.0)); }
  else if (kind == 3) a = smoothstep(0.1, 0.0, abs(r - 0.86)) * 0.8 + smoothstep(0.35, 0.86, r) * step(r, 0.86) * 0.12;
  else { a = exp(-r * r * 7.0) * (0.75 + 0.25 * sin(age * 17.0 + seed * 50.0)); tint = mix(vec3(tint.r, tint.g * 0.45, tint.b * 0.3), tint * 1.3, smoothstep(0.6, 0.05, r)); }
  if (a * shown < 0.004) discard;
  gl_FragColor = vec4(tint * a * shown, a * shown);`;
const solids = /* glsl */ `
  float r = length(p), a = 0.0, edge = fwidth(p.x) * 1.5;
  if (kind == 5) {
    // A chip of a block, bright on the side of the light
    vec2 q = abs(p) + p.yx * vec2(0.22, -0.18) * (seed - 0.5); float d = max(q.x, q.y);
    a = smoothstep(0.82, 0.82 - edge, d); float face = smoothstep(0.62, 0.62 - edge, d);
    tint *= mix(0.55 + 0.9 * step(p.x * 0.8, p.y), 1.0 + 0.25 * p.y, face);
  } else if (kind == 6) {
    a = smoothstep(0.96, 0.96 - edge, r) * (0.12 + 0.75 * smoothstep(0.55, 0.95, r)); vec2 s = p - vec2(-0.36, 0.42);
    float shine = smoothstep(0.24, 0.1, length(s * vec2(1.0, 1.5))) + 0.5 * smoothstep(0.12, 0.04, length(p - vec2(0.4, -0.45))); a = max(a, shine);
    tint = mix(tint * 0.6 + 0.5, vec3(1.5), shine);
  } else if (kind == 7) {
    // A leaf with five points and a rib
    float t = atan(p.x, p.y + 0.15), wide = 0.42 + 0.5 * pow(abs(cos(t * 2.5)), 1.4); r = length(p + vec2(0.0, 0.15));
    a = smoothstep(wide, wide - edge * 2.0, r); tint *= (0.75 + 0.4 * smoothstep(0.0, 0.5, r)) * (1.0 - 0.35 * smoothstep(0.07, 0.0, abs(p.x)));
  } else if (kind == 8) { vec2 q = abs(p); float d = max(q.x, q.y); a = step(d, 0.9); tint *= d > 0.62 ? (p.y > -p.x ? 1.25 : 0.6) : 1.0; }
  else if (kind == 9) {
    float turn = 3.14159265 / 3.0, t = mod(atan(p.x, p.y) + turn * 0.5, turn) - turn * 0.5; vec2 q = vec2(abs(sin(t)), cos(t)) * r;
    a = smoothstep(0.1, 0.1 - edge, q.x) * step(q.y, 0.95);
    a = max(a, smoothstep(0.09, 0.09 - edge, abs(q.x - (0.72 - q.y) * 0.8)) * step(0.4, q.y) * step(q.y, 0.72)); a *= 0.95;
  } else if (kind == 10) { float d = length(vec2(p.x, p.y - clamp(p.y, -0.62, 0.62))); a = smoothstep(0.36, 0.36 - edge, d); tint *= 0.75 + 0.6 * smoothstep(0.3, -0.25, p.x); }
  else if (kind == 12) { a = smoothstep(1.0, 0.1, r) * 0.42; tint *= 0.8 + 0.25 * p.y; }
  else { float d = length(p * vec2(1.35, 1.0)); a = smoothstep(0.95, 0.95 - edge, d); float rib = abs(p.x - 0.16 * sin(p.y * 3.0)); tint *= (1.25 - 0.5 * d) * (0.35 + 0.65 * smoothstep(0.03, 0.12, rib)); }
  a *= shown;
  if (a < 0.01) discard;
  gl_FragColor = vec4(tint, a);`;

export type SparkOptions = {
  most: number;
  /** A field in which the player reads the game, by its middle and half its size: whatever flies over it soon grows faint. */
  quiet?: { x: number; y: number; w: number; h: number };
};

/** Small things that fly, worked out by the graphics card alone: each is written once when it starts, into the place of the oldest one. All of them take two draw calls. */
export function createSparks(parent: THREE.Object3D, { most, quiet }: SparkOptions) {
  const now = { value: 0 }, field = { value: quiet ? new THREE.Vector4(quiet.x, quiet.y, quiet.w, quiet.h) : new THREE.Vector4(0, 0, 0, 0) }, tone = new THREE.Color();
  const pool = (solid: boolean) => {
    const shape = new THREE.InstancedBufferGeometry(), size = solid ? Math.ceil(most * .6) : most;
    shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    const parts = Object.fromEntries((["born", "pace", "force", "form", "tone"] as const).map(name => {
      const part = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4).setUsage(THREE.DynamicDrawUsage);
      shape.setAttribute(name, part);
      return [name, part];
    }));
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { now, field }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
      // born: place and time. pace: speed and life. force: fall, drag, swirl, stretch. form: size, growth, spin, look. tone: colour and luck.
      vertexShader: /* glsl */ `
        attribute vec4 born, pace, force, form, tone; uniform float now; uniform vec4 field; varying vec2 at; varying vec3 color; varying float shown, seed, age; flat varying int look;
        void main() {
          float t = now - born.w, u = t / pace.w; at = position.xy; color = tone.rgb; seed = tone.a; age = t; look = int(form.w + 0.5);
          if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); shown = 0.0; return; }
          float slow = exp(-force.y * t), way = force.y > 0.01 ? (1.0 - slow) / force.y : t, down = force.y > 0.01 ? (t - way) / force.y : t * t * 0.5;
          vec3 p = born.xyz + pace.xyz * way - vec3(0.0, force.x * down, 0.0) + force.z * t * vec3(sin(t * 3.1 + seed * 40.0), 0.6 * cos(t * 2.3 + seed * 70.0), 0.5 * sin(t * 2.7 + seed * 20.0));
          vec3 fast = pace.xyz * slow - vec3(0.0, force.x * way, 0.0);
          vec4 seen = modelViewMatrix * vec4(p, 1.0); vec2 screen = (modelViewMatrix * vec4(fast, 0.0)).xy;
          float speed = length(screen), size = form.x * mix(1.0, form.y, u) * smoothstep(0.0, 0.05, t);
          vec2 q = position.xy * size, up = vec2(0.0, 1.0);
          if (force.w > 0.0 && speed > 0.01) { up = screen / speed; q.y *= 1.0 + min(force.w * speed, 9.0); q.x /= sqrt(1.0 + min(force.w * speed, 9.0) * 0.3); }
          else { float turn = seed * 6.283 + form.z * t; up = vec2(sin(turn), cos(turn)); if (look >= 7 && look != 8) q.x *= 0.25 + 0.75 * abs(cos(t * (3.0 + seed * 4.0) + seed * 9.0)); }
          seen.xy += vec2(up.y, -up.x) * q.x + up * q.y;
          gl_Position = projectionMatrix * seen;
          vec2 inside = smoothstep(field.zw, field.zw - 0.8, abs(p.xy - field.xy));
          shown = smoothstep(1.0, 0.55, u) * (1.0 - 0.72 * inside.x * inside.y * smoothstep(0.3, 0.6, t) * step(0.01, field.z));
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 at; varying vec3 color; varying float shown, seed, age; flat varying int look;
        void main() {
          vec2 p = at; vec3 tint = color; int kind = look;
          ${solid ? solids : lights}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = 4;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    let next = 0, until = -1, dirty: [number, number] | null = null;
    return {
      add(spark: Spark) {
        const { look, x, y, z, vx, vy, vz, size: wide, life, color, wait = 0, fall = 0, drag = 0, swirl = 0, grown = .3, long = 0, spin = 0 } = spark, at = next, bright = solid ? 1.1 : 1.9;
        next = (next + 1) % size;
        tone.set(color);
        parts.born.setXYZW(at, x, y, z, now.value + wait);
        parts.pace.setXYZW(at, vx, vy, vz, life);
        parts.force.setXYZW(at, fall, drag, swirl, long);
        parts.form.setXYZW(at, wide, grown, spin, sparkLooks.indexOf(look));
        parts.tone.setXYZW(at, tone.r * bright, tone.g * bright, tone.b * bright, Math.random());
        until = Math.max(until, now.value + wait + life);
        shape.instanceCount = Math.max(mesh.visible ? shape.instanceCount : 0, at + 1);
        // The place of the oldest is taken again, so what is new may lie at both ends.
        dirty = !dirty ? [at, at + 1] : at < dirty[0] ? [0, size] : [dirty[0], Math.max(dirty[1], at + 1)];
        mesh.visible = true;
      },
      step() {
        if (dirty) for (const part of Object.values(parts)) { part.clearUpdateRanges(); part.addUpdateRange(dirty[0] * 4, (dirty[1] - dirty[0]) * 4); part.needsUpdate = true; }
        dirty = null;
        if (mesh.visible && now.value >= until) { mesh.visible = false; next = 0; until = -1; }
        return mesh.visible;
      },
      clear() { parts.pace.array.fill(0); parts.born.array.fill(-9); dirty = [0, size]; until = -1; },
      warm(on: boolean) { mesh.visible = on; shape.instanceCount = 1; },
    };
  };
  const light = pool(false), solid = pool(true);
  return {
    add(spark: Spark) { (sparkLooks.indexOf(spark.look) < LIGHTS ? light : solid).add(spark); },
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
    warm(draw: () => void) { light.warm(true); solid.warm(true); draw(); light.warm(false); solid.warm(false); },
  };
}
export type Sparks = ReturnType<typeof createSparks>;
