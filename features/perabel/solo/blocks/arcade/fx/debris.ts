import * as THREE from "three";
import { legsOf, type Flight, type Leg } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import { shapeOf, type Shape } from "@/features/perabel/solo/blocks/arcade/fx/shapes";

/** What solid pieces are made of. */
export type Stuff = "stone" | "crystal" | "plastic" | "roast" | "coal" | "glass" | "wood" | "gold";
const stuffs: readonly Stuff[] = ["stone", "crystal", "plastic", "roast", "coal", "glass", "wood", "gold"];
export type Piece = Flight & {
  shape: Shape; stuff: Stuff; size: number; color: string;
  /** How fast it turns, in turns a second, and how large it is at its end. */
  spin?: number; grown?: number;
  /** How hot its cracks and broken sides are at the start, from 0 to 1; it cools as it flies. */
  heat?: number;
};
/** The light of a place, for things that fly through it. */
export type Daylight = { from: [number, number, number]; sun: number; sky: number; ground: number };
const PARTS = ["born", "pace", "force", "axis", "form", "tone", "phase"] as const;

/** Solid pieces that fly and turn, in real light, worked out by the graphics card alone. Every shape takes one draw call. */
export function createDebris(parent: THREE.Object3D, shapes: Partial<Record<Shape, number>>, light: Daylight, dotted = false) {
  const now = { value: 0 }, tone = new THREE.Color(), legs: Leg[] = [], way = new THREE.Vector3();
  const color = (hex: number) => ({ value: new THREE.Color(hex) });
  const material = new THREE.ShaderMaterial({
    uniforms: { now, from: { value: new THREE.Vector3(...light.from).normalize() }, sun: color(light.sun), sky: color(light.sky), ground: color(light.ground) },
    // born: place and time. pace: speed and life. force: fall, drag, swirl, heat. axis: what it turns around, and how fast. form: size, growth, stuff, luck. phase: age at the start, whole life, whether it lies still.
    vertexShader: /* glsl */ `
      attribute vec4 born, pace, force, axis, form, tone, phase; attribute float fresh; uniform float now;
      varying vec3 own, face, eye, tint; varying float broken, heat, luck, u; flat varying int stuff;
      vec3 turned(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
      void main() {
        float t = now - born.w;
        if (t < 0.0 || t >= pace.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        ${dotted ? "t = floor(t * 30.0) / 30.0;" : ""}
        float age = phase.x + t; u = age / phase.y;
        float slow = exp(-force.y * t), way = force.y > 0.01 ? (1.0 - slow) / force.y : t, down = force.y > 0.01 ? (t - way) / force.y : t * t * 0.5;
        vec3 p = born.xyz + pace.xyz * way - vec3(0.0, force.x * down, 0.0) + force.z * (1.0 - exp(-age * 1.6)) * vec3(sin(age * 2.1 + form.w * 40.0), cos(age * 1.7 + form.w * 70.0), sin(age * 1.9 + form.w * 20.0));
        float turn = form.w * 6.283 + axis.w * 6.283 * mix(age, phase.x, phase.z), size = form.x * mix(1.0, form.y, smoothstep(0.45, 1.0, u));
        own = position + form.w * 11.0; broken = fresh; luck = form.w; tint = tone.rgb; stuff = int(form.z + 0.5); heat = force.w * exp(-age * (1.5 + 1.2 * form.w));
        vec4 world = modelMatrix * vec4(p + turned(position * size, axis.xyz, turn), 1.0);
        face = mat3(modelMatrix) * turned(normal, axis.xyz, turn); eye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 from, sun, sky, ground; varying vec3 own, face, eye, tint; varying float broken, heat, luck, u; flat varying int stuff;
      float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      /** How near the next crack is: the border between two lumps of the stone. */
      float crack(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), o = vec3(hash(i + g), hash(i + g + 17.0), hash(i + g + 41.0)); float d = dot(g + o - f, g + o - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return sqrt(b) - sqrt(a); }
      void main() {
        vec3 v = normalize(eye), flatly = normalize(cross(dFdx(eye), dFdy(eye))); if (dot(flatly, v) < 0.0) flatly = -flatly;
        vec3 n = normalize(face); if (!gl_FrontFacing) n = -n;
        vec3 albedo = tint, glow = vec3(0.0); float rough = 0.55, metal = 0.04, a = 1.0;
        if (stuff == 0 || stuff == 4) {
          // Stone: dark and worn outside with specks of ore, pale and sharp where it broke
          float n1 = noise(own * 2.3), n2 = noise(own * 7.0), n3 = noise(own * 23.0), split = crack(own * 1.7);
          n = normalize(mix(n, flatly, 0.45 + 0.4 * broken) + 0.55 * (vec3(noise(own * 9.0), noise(own * 9.0 + 5.0), noise(own * 9.0 + 9.0)) - 0.5));
          float body = 0.42 + 0.5 * n1 * n2 + 0.28 * n3; albedo = mix(tint * body, mix(tint, vec3(0.72, 0.68, 0.62), 0.45) * (0.65 + 0.5 * n3), broken * 0.8);
          float ore = smoothstep(0.72, 0.8, noise(own * 5.0 + 3.0)); albedo = mix(albedo, vec3(0.85, 0.78, 0.6), ore * 0.35); rough = mix(0.86, 0.35, ore); metal = ore * 0.5;
          albedo *= 0.45 + 0.55 * smoothstep(0.0, 0.16, split);
          // While it is hot, light comes out of its cracks and its broken sides.
          float hot = clamp(heat * ((1.0 - smoothstep(0.0, 0.1 + 0.14 * heat, split)) * 1.3 + broken * (0.35 + 0.9 * n2) * heat), 0.0, 1.6);
          glow = mix(vec3(1.3, 0.1, 0.01), mix(vec3(3.0, 0.9, 0.12), vec3(3.4, 2.5, 1.5), smoothstep(0.7, 1.3, hot)), smoothstep(0.05, 0.7, hot)) * hot;
          if (stuff == 4) { albedo *= 0.35; glow *= 0.8 + 0.4 * n1; }
        } else if (stuff == 1) { n = normalize(mix(n, flatly, 0.75)); rough = 0.14; albedo = tint * (0.5 + 0.6 * noise(own * 2.0)); glow = tint * (0.12 + 0.5 * broken * heat + 0.35 * pow(1.0 - abs(dot(n, v)), 2.0)); }
        else if (stuff == 2) { rough = 0.28; }
        else if (stuff == 3) { float vein = noise(own * vec3(9.0, 3.0, 9.0)); albedo = tint * (0.7 + 0.5 * vein) * (1.0 - 0.72 * broken); rough = 0.34 + 0.2 * vein; }
        else if (stuff == 5) { n = normalize(mix(n, flatly, 0.9)); rough = 0.05; float rim = pow(1.0 - abs(dot(n, v)), 2.0); vec3 rainbow = 0.5 + 0.5 * cos(6.283 * (dot(n, v) * 1.4 + luck) + vec3(0.0, 2.1, 4.2)); albedo = tint * 0.2; glow = rainbow * (0.25 + 1.3 * rim); a = 0.35 + 0.6 * rim; }
        else if (stuff == 7) { rough = 0.62; metal = 0.2; albedo = tint * vec3(0.9, 0.95, 0.35); glow = tint * vec3(0.3, 0.33, 0.02); }
        else { float ring = noise(own * vec3(14.0, 2.0, 14.0)); albedo = mix(tint * (0.55 + 0.6 * ring), vec3(0.85, 0.6, 0.36) * (0.7 + 0.3 * ring), broken); rough = 0.8; glow = vec3(2.6, 0.7, 0.1) * heat * smoothstep(0.55, 0.75, noise(own * 6.0)) * heat; }
        float lit = max(0.0, dot(n, from)), wrap = 0.5 + 0.5 * dot(n, from); vec3 h = normalize(from + v); float k = rough * rough, d = dot(n, h); d = max(d, 0.0); d = d * d * (k * k - 1.0) + 1.0; float shine = min(k * k / (3.1416 * d * d), 12.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(n, v)), 5.0); vec3 bounce = reflect(-v, n), around = mix(ground, sky, smoothstep(-0.5, 0.7, bounce.y));
        vec3 color = albedo * (1.0 - metal) * (sun * lit + mix(ground, sky, n.y * 0.5 + 0.5) + sun * wrap * 0.08) + mix(vec3(0.04), albedo, metal) * sun * shine * lit + around * mix(fresnel * (1.0 - rough * 0.8), 1.0 - rough * 0.5, metal) + sky * pow(1.0 - max(0.0, dot(n, v)), 3.0) * 0.35 + glow;
        gl_FragColor = vec4(color, a * (stuff == 5 ? 1.0 - smoothstep(0.7, 1.0, u) : 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const clear = material.clone();
  clear.uniforms = material.uniforms;
  clear.transparent = true;
  clear.depthWrite = false;
  const pools = new Map((Object.entries(shapes) as [Shape, number][]).map(([name, size]) => {
    const from = shapeOf(name), shape = new THREE.InstancedBufferGeometry();
    shape.index = from.index;
    for (const part of ["position", "normal", "fresh"]) shape.setAttribute(part, from.getAttribute(part));
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(size * PARTS.length * 4), PARTS.length * 4).setUsage(THREE.DynamicDrawUsage);
    PARTS.forEach((part, at) => shape.setAttribute(part, new THREE.InterleavedBufferAttribute(data, 4, at * 4)));
    const mesh = new THREE.Mesh(shape, name === "prism" ? clear : material);
    mesh.frustumCulled = mesh.visible = false;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    return [name, { shape, mesh, data, size, next: 0, until: -1, fresh: false }];
  }));
  return {
    add(piece: Piece) {
      const pool = pools.get(piece.shape);
      if (!pool) return;
      const { data, size, shape, mesh } = pool, array = data.array as Float32Array, stride = data.stride, { life, fall = 0, drag = 0, swirl = 0, spin = 1, grown = 0, heat = 0 } = piece, luck = Math.random();
      tone.set(piece.color);
      way.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();
      for (const leg of legsOf(piece, legs)) {
        const at = pool.next * stride, rests = !leg.vx && !leg.vy && !leg.vz;
        pool.next = (pool.next + 1) % size;
        array.set([leg.x, leg.y, leg.z, now.value + leg.from, leg.vx, leg.vy, leg.vz, leg.life, rests ? 0 : fall, drag, swirl, heat, way.x, way.y, way.z, spin, piece.size, grown, stuffs.indexOf(piece.stuff), luck, tone.r, tone.g, tone.b, 1, leg.age, life, Number(rests), 0], at);
        pool.until = Math.max(pool.until, now.value + leg.from + leg.life);
        shape.instanceCount = Math.max(mesh.visible ? shape.instanceCount : 0, at / stride + 1);
        mesh.visible = pool.fresh = true;
      }
    },
    step(seconds: number) {
      now.value += seconds;
      let flying = false;
      for (const pool of pools.values()) {
        if (pool.fresh) { pool.data.needsUpdate = true; pool.fresh = false; }
        if (pool.mesh.visible && now.value >= pool.until) { pool.mesh.visible = false; pool.next = 0; pool.until = -1; }
        flying ||= pool.mesh.visible;
      }
      if (!flying) now.value = 0;
      return flying;
    },
    clear() { for (const pool of pools.values()) { (pool.data.array as Float32Array).fill(0); pool.fresh = true; pool.until = -1; pool.next = 0; } },
    warm(on: boolean) { for (const { mesh, shape } of pools.values()) { mesh.visible = on; shape.instanceCount = 1; } },
  };
}
export type Debris = ReturnType<typeof createDebris>;
