import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";

/** So long the star draws its light together before it bursts, and so long its cloud can be seen afterwards, in seconds. */
export const GATHER = 1, GLOW = 15;
const ECLIPSE = 10, IDLE = .05;

/** A star far behind the planets. It can burst: its light shrinks, a soft flash follows, a ring runs out, and a cloud of its gas grows and fades. Or a dark moon passes before it. Nothing of it covers the whole sky. */
export function createNova(space: THREE.Object3D, { way, far = 900, wide, cold, hot, detailed, resting = true }: { way: THREE.Vector3; far?: number; wide: number; cold: number; hot: number; detailed: boolean; /** Whether the star is seen all the time. */ resting?: boolean }) {
  const uniforms = { t: { value: -1 }, moon: { value: -1 }, time: { value: 0 }, zoom: { value: IDLE }, cold: { value: new THREE.Color(cold) }, hot: { value: new THREE.Color(hot) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...added, uniforms, side: THREE.DoubleSide,
    vertexShader: "varying vec2 p; uniform float zoom; void main() { p = position.xy * zoom; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec2 p; uniform float t, moon, time; uniform vec3 cold, hot; ${noise}
      void main() {
        float r = length(p), a = atan(p.y, p.x); vec3 sum = vec3(0.0); float mark = 0.0;
        if (moon >= 0.0) {
          float swell = smoothstep(0.0, 0.16, moon) * smoothstep(1.0, 0.84, moon), size = 0.05 * (0.25 + 0.75 * swell); vec2 dark = vec2((moon - 0.5) * 0.3, (moon - 0.5) * 0.07);
          float off = length(p - dark), hidden = smoothstep(size * 1.07, size * 1.02, off), cover = smoothstep(size * 2.0, size * 0.1, length(dark)), disc = smoothstep(size, size * 0.93, r) * (1.0 - hidden);
          // Once the moon stands before it, the thin glow around the star is seen, drawn out into threads.
          float threads = 0.35 + 1.1 * noise3(vec3(cos(a) * 4.0, sin(a) * 4.0, r * 9.0)) * noise3(vec3(cos(a) * 11.0, sin(a) * 11.0, 3.0)), crown = exp(-max(r - size, 0.0) * 17.0) * step(size * 0.97, max(r, off * 0.99)) * threads * (1.0 - hidden);
          float bead = exp(-pow(length(p + normalize(dark + 1e-4) * size) * 62.0, 2.0)) * smoothstep(0.75, 0.97, cover) * smoothstep(1.0, 0.985, cover);
          sum = (mix(hot, vec3(1.0), 0.6) * disc * 1.7 + mix(cold, vec3(1.0), 0.45) * crown * (0.35 + 1.5 * cover) + vec3(1.0, 0.95, 0.85) * bead * 2.0) * swell; mark = (disc * 0.5 + crown * 0.25 * cover) * swell;
        } else if (t < 0.0) { sum = mix(hot, vec3(1.0), 0.5) * (exp(-r * r * 42000.0) * 2.2 + exp(-r * 130.0) * 0.4); mark = exp(-r * r * 42000.0) * 0.5; }
        else {
          float in_ = clamp(t / ${GATHER.toFixed(2)}, 0.0, 1.0), b = max(0.0, t - ${GATHER.toFixed(2)}), edge = 1.0 - smoothstep(0.72, 1.0, r);
          if (b <= 0.0) {
            // Light runs back to the star from all sides, and it grows small.
            float rays = pow(noise3(vec3(cos(a) * 13.0, sin(a) * 13.0, r * 5.0 + in_ * 5.0)), 4.0) * smoothstep(0.34 * (1.05 - in_), 0.0, r) * in_;
            sum = mix(cold, vec3(1.0), 0.5) * rays * 2.4 + mix(hot, vec3(1.0), 0.6) * (exp(-r * mix(60.0, 260.0, in_)) * 1.6 + exp(-r * r * 30000.0) * 3.0); mark = exp(-r * 190.0) * 0.6;
          } else {
            float flash = exp(-b * 1.7), run = 0.92 * (1.0 - exp(-b * 0.62)), thin = 0.012 + 0.018 * b, ring = exp(-pow((r - run) / thin, 2.0)) * exp(-b * 0.75), inner = exp(-pow((r - run * 0.62) / (thin * 1.6), 2.0)) * exp(-b * 0.9) * 0.4;
            // The cloud keeps growing for a long time, and its threads are drawn outwards.
            float grown = 0.7 * (1.0 - exp(-b * 0.34)) + 0.02; vec2 q = p / grown; float s = length(q); vec3 at = vec3(q * 1.5, 4.0 + b * 0.05), pull = vec3(fbm3(at * 1.6), fbm3(at * 1.6 + 7.0), fbm3(at * 1.6 + 13.0)) - 0.5;
            float body = fbm3(at * 1.3 + pull * 2.2), threads = pow(1.0 - abs(noise3(at * 3.2 + pull * 4.0) * 2.0 - 1.0), 3.0) ${detailed ? "+ 0.5 * pow(1.0 - abs(noise3(at * 7.5 + pull * 6.0) * 2.0 - 1.0), 4.0)" : ""}, shell = smoothstep(1.15, 0.72, s + (body - 0.5) * 0.9) * (0.25 + 0.75 * smoothstep(0.1, 0.75, s));
            float fade = smoothstep(0.1, 1.3, b) * (1.0 - smoothstep(${(GLOW * .45).toFixed(1)}, ${GLOW.toFixed(1)}, b));
            vec3 cloud = mix(cold, hot, smoothstep(0.34, 0.68, body + (s - 0.5) * 0.25)) * (0.16 + 1.25 * threads) * shell * smoothstep(0.28, 0.66, body) * fade;
            sum = mix(cold, vec3(1.0), 0.62) * (exp(-r * mix(7.0, 30.0, 1.0 - flash)) * flash * 1.25 + exp(-r * r * 900.0) * (0.25 + flash) * (1.0 - smoothstep(8.0, 14.0, b))) + mix(cold, vec3(1.0), 0.35) * (ring * 0.95 + inner) + cloud;
            sum *= edge; mark = (flash * exp(-r * 22.0) * 0.5 + ring * 0.25) * edge;
          }
        }
        gl_FragColor = vec4(min(sum, vec3(2.4)), mark);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.copy(way).normalize().multiplyScalar(far); mesh.lookAt(0, 0, 0); mesh.renderOrder = -2; mesh.userData.moves = mesh.userData.unlit = true; space.add(mesh);
  let t = Infinity, moon = Infinity;
  return {
    at: mesh.position,
    burst() { t = 0; moon = Infinity; },
    eclipse() { if (t > GLOW + GATHER) moon = 0; },
    /** How strongly it shines on the planets and rocks: nothing at first, most right after the burst. During an eclipse it is below zero. */
    get light() { return t < GATHER || t > GLOW + GATHER ? moon < ECLIPSE ? -Math.max(0, Math.sin(moon / ECLIPSE * Math.PI)) : 0 : Math.min(1, (t - GATHER) * 6) * (.72 * Math.exp(-(t - GATHER) * 1.1) + .28 * Math.exp(-(t - GATHER) * .22)); },
    step(seconds: number) {
      if (t <= GLOW + GATHER) t += seconds;
      if (moon < ECLIPSE) moon += seconds;
      const on = t <= GLOW + GATHER, dark = moon < ECLIPSE;
      uniforms.t.value = on ? t : -1; uniforms.moon.value = dark ? moon / ECLIPSE : -1; uniforms.zoom.value = on ? 1 : dark ? .3 : IDLE;
      mesh.visible = on || dark || resting; mesh.scale.setScalar(wide * uniforms.zoom.value);
      return on || dark;
    },
  };
}
