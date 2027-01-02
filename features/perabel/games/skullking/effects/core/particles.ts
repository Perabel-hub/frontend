import * as THREE from "three";
import { cellOf, FILMS, GRID, type Look } from "@/features/perabel/games/skullking/effects/core/atlas";
import { curveRow, paintCurves, type Curve } from "@/features/perabel/games/skullking/effects/core/curves";
import { FINISH, FX_CURL } from "@/features/perabel/games/skullking/effects/core/glsl";
import { luck } from "@/features/perabel/shared/effects/clock";

export type Spot3 = { x: number; y: number; z: number };
export type Grain = {
  look: Look; at: Spot3; /** Its speed at first. */ way?: Spot3; life: number; size: number;
  color: THREE.Color; /** The colour it ends with. */ fade?: THREE.Color; power?: number; alpha?: number; curve?: Curve;
  /** Seconds before it is seen. */
  wait?: number;
  fall?: number; drag?: number;
  /** How far the turbulent air carries it. */
  rough?: number;
  /** How much its speed draws it out. */
  long?: number;
  spin?: number; /** A push that lasts, such as wind. */ wind?: [x: number, z: number];
  /** What is left of its speed when it hits the table. 0 lets it vanish there, and without a number it goes through. */
  bounce?: number;
  /** A place to which it is drawn, and how late it gives in, 1 being at once. */
  to?: Spot3; pull?: number;
  /** Turns around `to`, this many radians in a second. */
  swirl?: number;
  /** Lies flat on the table. */
  flat?: boolean;
  /** Painted over what is behind it instead of adding light. */
  solid?: boolean;
};
const NAMES = ["born", "pace", "force", "form", "tone0", "tone1", "goal", "more"] as const;
/** The cloth, a little higher than it is so that nothing sinks into it. */
export const FLOOR = 0.03;

const vertex = /* glsl */ `
attribute vec4 born, pace, force, form, tone0, tone1, goal, more;
uniform float now; uniform sampler2D curves; varying vec2 at; varying vec4 tint; varying vec3 look; varying float high, flip; ${FX_CURL}
vec3 placeAt(float t, out float gone) {
  float g = force.x, k = force.y, slow = exp(-k * t), way = k > 0.01 ? (1.0 - slow) / k : t, down = k > 0.01 ? (t - way) / k : t * t * 0.5; gone = 0.0;
  vec3 p = born.xyz + pace.xyz * way; p.y -= g * down; p.xz += more.xy * down;
  if (more.z >= 0.0 && g > 0.0) {
    // Falls, hits the cloth, and leaps up again a little lower each time.
    float h = max(born.y - ${FLOOR}, 0.0), v = pace.y, hit = (v + sqrt(v * v + 2.0 * g * h)) / g, s = t;
    if (s > hit) {
      s -= hit; h = 0.0; v = more.z * sqrt(pace.y * pace.y + 2.0 * g * max(born.y - ${FLOOR}, 0.0)); gone = more.z > 0.0 ? 0.0 : 1.0;
      for (int i = 0; i < 3; i++) { float leap = 2.0 * v / g; if (s > leap) { s -= leap; v *= more.z; } }
      if (s > 2.0 * v / g) s = v = 0.0;
    }
    p.y = ${FLOOR} + h + v * s - 0.5 * g * s * s;
  }
  if (force.z > 0.0) { vec3 wild = curl(p * 0.75 + vec3(form.w * 9.0, -t * 0.55, form.w * 5.0)) + 0.45 * curl(p * 1.9 + vec3(t * 0.8, form.w * 7.0, 0.0)); p += wild * force.z * t / (1.0 + 0.4 * t); }
  if (goal.w > 0.0 || more.w != 0.0) {
    float u = t / pace.w; vec3 off = p - goal.xyz; float r = length(off.xz), a = more.w * t / (0.55 + r), c = cos(a), s = sin(a);
    off.xz = mat2(c, s, -s, c) * off.xz; if (goal.w > 0.0) off *= 1.0 - pow(u, goal.w); p = goal.xyz + off;
  }
  return p;
}
void main() {
  float t = now - born.w, u = t / pace.w, gone; at = position.xy; tint = vec4(0.0); look = vec3(0.0); high = 1.0; flip = 1.0;
  if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = placeAt(t, gone);
  if (gone > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 curve = texture2D(curves, vec2(u * 0.984 + 0.008, tone1.a)); float size = form.x * curve.x, turn = form.w * 6.2831853 + form.z * t;
  tint = vec4(mix(tone0.rgb, tone1.rgb, curve.a) * curve.z, tone0.a * curve.y); look = vec3(form.y, u, form.w);
  vec2 q = position.xy * size;
  if (force.w < 0.0) { float s = sin(turn), c = cos(turn); vec3 lies = p + vec3(c * q.x - s * q.y, 0.0, -s * q.x - c * q.y); high = 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(lies, 1.0); return; }
  vec4 seen = modelViewMatrix * vec4(p, 1.0); vec2 up = vec2(sin(turn), cos(turn));
  if (force.w > 0.0) {
    float none; vec2 fast = (seen - modelViewMatrix * vec4(placeAt(max(0.0, t - 0.012), none), 1.0)).xy / 0.012; float speed = length(fast);
    if (speed > 0.02) { up = fast / speed; float far = min(force.w * speed, 9.0); q.y *= 1.0 + far; q.x /= sqrt(1.0 + far * 0.35); }
  } else if (form.y >= ${FILMS + 6}.0 && form.y < ${FILMS + 14}.0 && form.y != ${FILMS + 9}.0 && form.y != ${FILMS + 10}.0) { flip = cos(t * (2.5 + form.z) + form.w * 20.0); q.x *= 0.18 + 0.82 * abs(flip); }
  vec2 off = vec2(up.y, -up.x) * q.x + up * q.y; seen.xy += off;
  // How high this corner is above the table, so that smoke thins out where it touches it.
  high = clamp((p.y + off.x * modelViewMatrix[1][0] + off.y * modelViewMatrix[1][1] + size * 0.15) / (size * 0.55 + 0.02), 0.0, 1.0);
  gl_Position = projectionMatrix * seen;
}`;
const fragment = (solid: boolean) => /* glsl */ `
varying vec2 at; varying vec4 tint; varying vec3 look; varying float high, flip; uniform sampler2D atlas; uniform vec3 lampAt, lampTone; uniform float glowing;
vec4 cell(float n) { return texture2D(atlas, (vec2(mod(n, 8.0), floor(n / 8.0)) + 0.5 + at * 0.4717) / ${GRID}); }
void main() {
  float n = floor(look.x + 0.5); vec4 c;
  if (n < ${FILMS}.0) { float f = n == 48.0 ? fract(look.y * 2.0 + look.z) * 16.0 : look.y * 14.99, i = floor(f); c = mix(cell(n + mod(i, 16.0)), cell(n + (n == 48.0 ? mod(i + 1.0, 16.0) : min(15.0, i + 1.0))), f - i); } else c = cell(n);
  float a = c.x * tint.a * mix(1.0, smoothstep(0.0, 1.0, high), ${solid ? "1.0" : "0.6"}); if (a < 0.004) discard;
  vec2 lean = c.zw * 2.0 - 1.0;
  ${solid ? `
  vec3 color = tint.rgb, side = normalize(vec3(lean, 0.55)); float lit = dot(side, normalize(vec3(-0.45, 0.6, 0.66)));
  if (n < 16.0) color *= (0.55 + 0.55 * clamp(lit, 0.0, 1.0)) * (0.75 + 0.35 * c.y);
  else if (n == ${FILMS + 3}.0) { float rim = length(lean), shine = pow(clamp(dot(normalize(vec3(lean, c.y + 0.05)), normalize(vec3(-0.42, 0.62, 0.66))), 0.0, 1.0), 26.0); color = mix(color * 0.5, color * 1.5 + 0.12, rim * rim) + shine * 2.4; a = max(a, shine * tint.a); }
  else if (n == ${FILMS + 4}.0) { float shine = pow(clamp(dot(normalize(vec3(lean, c.y + 0.05)), normalize(vec3(-0.45, 0.6, 0.66))), 0.0, 1.0), 40.0) + 0.45 * pow(clamp(dot(normalize(vec3(lean, c.y + 0.05)), normalize(vec3(0.5, -0.55, 0.66))), 0.0, 1.0), 24.0); color = color * 1.1 + shine * 2.0; a = max(a, shine * tint.a); }
  else if (n == ${FILMS + 5}.0) { vec3 s = normalize(vec3(lean, c.y + 0.05)); float l = clamp(dot(s, normalize(vec3(-0.45, 0.6, 0.66))), 0.0, 1.0), rim = 1.0 - s.z; color = color * (0.42 + 0.65 * l) + vec3(0.5, 0.75, 0.9) * rim * rim * 0.55 + vec3(0.4, 0.15, 0.3) * sin(rim * 7.0 + look.z * 9.0) * 0.1 + pow(l, 42.0) * 1.8; }
  else color *= (0.55 + 0.6 * c.y) * (0.72 + 0.28 * abs(flip));
  vec3 off = lampAt; color += lampTone * tint.rgb * 0.5 * (0.4 + 0.6 * clamp(dot(side.xy, off.xy) + 0.5, 0.0, 1.0));
  gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));` : `
  vec3 color = tint.rgb * (0.55 + 0.9 * c.y) + vec3(1.0, 0.92, 0.8) * c.y * c.y * dot(tint.rgb, vec3(0.33)) * 0.8;
  if (n == 16.0 || n == 32.0) color = tint.rgb * mix(vec3(0.5, 0.12, 0.05), vec3(1.25, 1.1, 0.8), smoothstep(0.0, 0.8, c.y)) * (0.35 + 1.4 * c.y);
  gl_FragColor = vec4(color * a, a * glowing);`}
  ${FINISH}
}`;

/** Small things that fly, worked out by the graphics card alone. Each is written once when it starts, into the place of the oldest one, and all of them take two draw calls. */
export function createParticles(parent: THREE.Object3D, most: number) {
  const curves = paintCurves(), uniforms = { now: { value: 0 }, curves: { value: curves }, atlas: { value: null as THREE.Texture | null }, lampAt: { value: new THREE.Vector3(0, 1, 0) }, lampTone: { value: new THREE.Color(0) }, glowing: { value: 0.75 } };
  const pool = (solid: boolean) => {
    const size = Math.ceil(most * (solid ? 0.6 : 0.7)), shape = new THREE.InstancedBufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    const parts = NAMES.map((name) => { const part = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, part); return part; });
    const ends = new Float32Array(size);
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader: vertex, fragmentShader: fragment(solid), transparent: true, depthWrite: false, side: THREE.DoubleSide,
      ...(solid ? {} : { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }),
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = solid ? 5 : 6;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    let next = 0, until = -1, from = Infinity, to = 0;
    return {
      mesh,
      send(one: Grain) {
        const { at, way, life, size: wide, color, fade = color, power = 1, alpha = 1, curve = "plain", wait = 0, to: goal, pull = 0 } = one, i = next, born = uniforms.now.value + wait;
        next = (next + 1) % size;
        const values = [
          [at.x, at.y, at.z, born], [way?.x ?? 0, way?.y ?? 0, way?.z ?? 0, life], [one.fall ?? 0, one.drag ?? 0, one.rough ?? 0, one.flat ? -1 : one.long ?? 0], [wide, cellOf(one.look), one.spin ?? 0, luck.next()],
          [color.r * power, color.g * power, color.b * power, alpha], [fade.r * power, fade.g * power, fade.b * power, curveRow(curve)], [goal?.x ?? 0, goal?.y ?? 0, goal?.z ?? 0, pull], [one.wind?.[0] ?? 0, one.wind?.[1] ?? 0, one.bounce ?? -1, one.swirl ?? 0],
        ];
        parts.forEach((part, n) => part.array.set(values[n], i * 4));
        ends[i] = born + life;
        until = Math.max(until, born + life);
        from = Math.min(from, i); to = Math.max(to, i + 1);
        shape.instanceCount = Math.max(mesh.visible ? shape.instanceCount : 0, i + 1);
        mesh.visible = true;
      },
      step() {
        if (to) for (const part of parts) { part.clearUpdateRanges(); part.addUpdateRange(from * 4, (to - from) * 4); part.needsUpdate = true; }
        from = Infinity; to = 0;
        if (mesh.visible && uniforms.now.value >= until) { mesh.visible = false; next = 0; until = -1; }
        return mesh.visible;
      },
      get count() { let live = 0; if (mesh.visible) for (let i = 0; i < shape.instanceCount; i++) if (ends[i] > uniforms.now.value) live++; return live; },
      clear() { ends.fill(-1); parts[1].array.fill(0); parts[0].array.fill(-9); from = 0; to = size; until = -1; },
      dispose() { mesh.removeFromParent(); shape.dispose(); material.dispose(); },
    };
  };
  const light = pool(false), solid = pool(true);
  return {
    meshes: [light.mesh, solid.mesh], uniforms,
    send(one: Grain) { (one.solid ? solid : light).send(one); },
    /** Moves the time on. Returns whether anything still flies. */
    step(seconds: number) {
      uniforms.now.value += seconds;
      const flying = [light.step(), solid.step()].some(Boolean);
      // The clock starts anew whenever nothing flies, so it stays exact in a long game.
      if (!flying) uniforms.now.value = 0;
      return flying;
    },
    get count() { return light.count + solid.count; },
    clear() { light.clear(); solid.clear(); },
    dispose() { light.dispose(); solid.dispose(); curves.dispose(); },
  };
}
export type Particles = ReturnType<typeof createParticles>;
