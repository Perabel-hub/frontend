import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";

const LIGHTS = ["blade", "comet", "flame", "bolt", "soul", "gold"] as const, BODIES = ["water", "rope", "chain", "smoke", "silk"] as const;
export type StripLook = (typeof LIGHTS)[number] | (typeof BODIES)[number];
export type Strip = {
  look: StripLook; color: THREE.Color; /** The colour at its edges. */ edge?: THREE.Color;
  /** Half of its width, along the whole strip or at each place from 0 to 1, where 1 is the head. */
  width: number | ((along: number) => number);
  power?: number; alpha?: number; seed?: number;
  /** Lies flat instead of turning to the player. */
  flat?: boolean;
};
const vertex = /* glsl */ `attribute vec4 way, tone; attribute vec3 rim; varying vec4 at, tint; varying vec3 edge; void main() { at = way; tint = tone; edge = rim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** `s` runs across from -1 to 1, `u` from the tail to the head, `along` is the length so far. */
const head = (body: string, end: string) => `uniform float time; varying vec4 at, tint; varying vec3 edge; ${FX_NOISE}
void main() {
  float s = at.x, u = at.y, along = at.z, seed = fract(at.w) * 40.0, a = 0.0, ends = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.97, u); int kind = int(floor(at.w)); vec3 color = tint.rgb;
  ${body}
  a *= tint.a; if (a < 0.004) discard;
  ${end}${FINISH}}`;
const LIGHT = `
  /* A cut: a white core, steel around it, and heat at its lower side. */ if (kind == 0) {
    float d = abs(s), grain = 0.8 + 0.2 * simplex(vec2(along * 5.0, s * 9.0 + seed)), core = smoothstep(0.34, 0.0, d); a = (core + smoothstep(1.0, 0.1, d) * 0.42 * grain) * smoothstep(0.0, 0.25, u); color = mix(mix(edge, tint.rgb, smoothstep(0.75, -0.2, s)), vec3(1.0, 0.98, 0.94) * 1.9, core);
  } else if (kind == 1) { float d = abs(s); a = smoothstep(1.0, 0.0, d) * u * u; color = mix(mix(edge, tint.rgb, u), vec3(1.3), smoothstep(0.4, 0.0, d) * u * u * 0.8); }
  else if (kind == 2) { float n = mist(vec2(along * 1.5 - time * 3.4, s * 1.4 + seed)), d = 1.0 - abs(s) * (1.1 + (1.0 - u) * 0.8) + (n - 0.5) * 1.3; a = smoothstep(0.0, 0.8, d) * smoothstep(0.0, 0.3, u); color = mix(edge, tint.rgb, smoothstep(0.1, 0.9, d)) * (0.5 + d * 0.9); }
  else if (kind == 3) { float d = abs(s); a = smoothstep(0.24, 0.05, d) + 0.34 * exp(-d * d * 7.0); color = mix(edge, tint.rgb, a); a *= 0.8 + 0.3 * simplex(vec2(along * 4.0, seed + time * 30.0)); }
  else if (kind == 4) { float wave = simplex(vec2(along * 1.1 - time * 1.6, seed)) * 0.4, d = abs(s - wave * (1.0 - u * 0.5)), n = mist(vec2(along * 2.6 - time * 2.4, s * 2.2 + seed)); a = (exp(-d * d * 9.0) + 0.45 * exp(-d * d * 2.5) * n) * ends * (0.35 + 0.9 * n); color = mix(edge, tint.rgb, exp(-d * d * 12.0)); }
  else { float d = abs(s), run = sq(0.5 + 0.5 * sin(along * 3.0 - time * 9.0 + seed)); a = (smoothstep(0.35, 0.0, d) * (0.5 + run) + exp(-d * d * 6.0) * 0.3) * ends; color = mix(edge, tint.rgb * 1.3, smoothstep(0.5, 0.0, d)); }`;
const BODY = `
  /* Water: thick at its edges, torn into drops where it ends, and lit where it bends. */ if (kind == 0) {
    float flow = along * 2.1 - time * 6.5, n = simplex(vec2(flow, s * 1.3 + seed)), m = simplex(vec2(flow * 2.3, s * 3.4 - seed)), d = abs(s) + n * 0.16, lens = sqrt(max(0.0, 1.0 - s * s));
    float torn = smoothstep(0.0, 0.3, u + m * 0.16) * smoothstep(1.02, 0.9, u), foam = smoothstep(0.42, 0.75, m * 0.6 + d * 0.72) * 0.9, shine = smoothstep(0.55, 0.8, sin(s * 3.2 + n * 2.4 + 0.7)) * lens;
    a = smoothstep(1.0, 0.78, d) * torn * (0.5 + 0.4 * sq(1.0 - lens) + foam * 0.4 + shine * 0.3); color = mix(tint.rgb * (0.5 + 0.35 * lens + 0.3 * n), edge, clamp(foam + shine * 0.9, 0.0, 1.0));
  } else if (kind == 1) { float lit = sqrt(max(0.0, 1.0 - s * s)), twist = 0.5 + 0.5 * sin(along * 46.0 + s * 3.4); a = smoothstep(1.0, 0.85, abs(s)); color = mix(edge, tint.rgb, 0.25 + 0.75 * twist) * (0.3 + 0.75 * lit) * (0.85 + 0.25 * s); }
  /* Links of iron, one flat and the next on its edge. */ else if (kind == 2) {
    float n = along * 3.4, k = floor(n), f = (fract(n) - 0.5) * 2.0, side = mod(k, 2.0), hollow, d, w = side < 0.5 ? 0.86 : 0.3; vec2 q = vec2(s / w, f * 0.8); d = length(vec2(q.x, max(0.0, abs(q.y) - 0.25) * 1.3)); hollow = side < 0.5 ? smoothstep(0.5, 0.58, d) : 1.0; a = smoothstep(1.0, 0.9, d) * hollow;
    float lit = 0.5 + 0.5 * sin(d * 5.0 + s * 2.0); color = mix(edge * 0.25, tint.rgb, lit) + tint.rgb * 2.2 * pow(clamp(1.0 - abs(d - 0.75) * 4.0, 0.0, 1.0), 3.0) * step(0.1, s + f * 0.4) + edge * 1.3 * bell(fract(along * 0.16 - time * 0.9) - 0.5, 0.07); a *= smoothstep(0.0, 0.1, u);
  } else if (kind == 3) { float n = mist(vec2(along * 1.2 - time * 0.8, s * 1.1 + seed)), d = 1.0 - abs(s) + (n - 0.5) * 1.1; a = smoothstep(0.0, 0.9, d) * ends * 0.75; color *= 0.6 + 0.6 * n; }
  else { float fold = sin(along * 3.1 + seed + time * 2.0 + s); a = smoothstep(1.0, 0.94, abs(s)) * ends; color = mix(edge, tint.rgb, 0.5 + 0.5 * fold) + vec3(1.0, 0.85, 0.5) * pow(max(0.0, fold), 12.0) * 0.9; }`;
const eye = new THREE.Vector3(), ahead = new THREE.Vector3(), side = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** Everything that is long and thin: cuts, lightning, jets of water, ropes and chains. It is told anew for each picture and takes two draw calls. */
export function createStrips(parent: THREE.Object3D, most: number) {
  const time = { value: 0 }, glowing = { value: 0.8 };
  const layer = (light: boolean) => {
    const size = light ? most : Math.ceil(most * 1.3), sizes = { position: 3, way: 4, tone: 4, rim: 3 }, shape = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(new Uint16Array(size * 3), 1).setUsage(THREE.DynamicDrawUsage);
    const parts = Object.entries(sizes).map(([name, n]) => { const part = new THREE.BufferAttribute(new Float32Array(size * n), n).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, part); return part; });
    shape.setIndex(index);
    shape.setDrawRange(0, 0);
    const material = new THREE.ShaderMaterial({
      uniforms: { time, glowing }, vertexShader: vertex, fragmentShader: light ? `uniform float glowing; ${head(LIGHT, "gl_FragColor = vec4(color * a, a * glowing);")}` : head(BODY, "gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));"), transparent: true, depthWrite: false, side: THREE.DoubleSide,
      ...(light ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } : {}),
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = light ? 8 : 7;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { size, shape, parts, index, material, mesh, used: 0, sides: 0 };
  };
  const light = layer(true), body = layer(false), layers = [light, body];
  return {
    meshes: layers.map(({ mesh }) => mesh), glowing,
    begin(camera: THREE.Vector3, now: number) { eye.copy(camera); time.value = now; for (const one of layers) one.used = one.sides = 0; },
    /** Draws one strip through these places, its head being the last. */
    draw(points: readonly THREE.Vector3[], { look, color, edge = color, width, power = 1, alpha = 1, seed = 0, flat }: Strip, count = points.length) {
      const kind = LIGHTS.indexOf(look as never), on = kind >= 0 ? light : body, first = on.used;
      if (count < 2 || alpha <= 0.004 || first + count * 2 > on.size) return;
      const [place, way, tone, rim] = on.parts.map(({ array }) => array), k = (kind >= 0 ? kind : BODIES.indexOf(look as never)) + Math.min(0.99, Math.abs(seed) % 1);
      let along = 0;
      for (let i = 0; i < count; i++) {
        const at = points[i], u = i / (count - 1), half = typeof width === "number" ? width : width(u);
        if (i) along += at.distanceTo(points[i - 1]);
        ahead.subVectors(points[Math.min(count - 1, i + 1)], points[Math.max(0, i - 1)]);
        side.crossVectors(ahead, flat ? UP : side.subVectors(eye, at)).normalize().multiplyScalar(half);
        for (const s of [-1, 1]) {
          const n = on.used++;
          place[n * 3] = at.x + side.x * s; place[n * 3 + 1] = at.y + side.y * s; place[n * 3 + 2] = at.z + side.z * s;
          way[n * 4] = s; way[n * 4 + 1] = u; way[n * 4 + 2] = along; way[n * 4 + 3] = k;
          tone[n * 4] = color.r * power; tone[n * 4 + 1] = color.g * power; tone[n * 4 + 2] = color.b * power; tone[n * 4 + 3] = alpha;
          rim[n * 3] = edge.r * power; rim[n * 3 + 1] = edge.g * power; rim[n * 3 + 2] = edge.b * power;
        }
        if (i) { const a = first + i * 2; for (const n of [a - 2, a - 1, a, a - 1, a + 1, a]) on.index.array[on.sides++] = n; }
      }
    },
    end() {
      for (const { mesh, shape, parts, index, used, sides } of layers) {
        mesh.visible = used > 0;
        shape.setDrawRange(0, sides);
        if (!used) continue;
        for (const part of parts) { part.clearUpdateRanges(); part.addUpdateRange(0, used * part.itemSize); part.needsUpdate = true; }
        index.clearUpdateRanges(); index.addUpdateRange(0, sides); index.needsUpdate = true;
      }
    },
    dispose() { for (const { mesh, shape, material } of layers) { mesh.removeFromParent(); shape.dispose(); material.dispose(); } },
  };
}
export type Strips = ReturnType<typeof createStrips>;
