import * as THREE from "three";
import { NOISE } from "@/features/perabel/games/table-game/scene/cloth";
import { ENTRY_MS, type Burst, type Entry } from "@/features/perabel/games/table-game/things";
import { leaf } from "@/features/perabel/games/table/stage/shapes";

type Landing = Exclude<Entry, "flag" | "kraken" | "whale">;
/** How long the mark on the cloth is seen after the card has landed, and how wide it can become. */
const AFTER_MS = 950, WIDE = 6.4;
/** When the card breaks through the water, as a part of its way. */
const SURFACE = 0.2;
const TONES: Record<Landing, [string, string]> = { slam: ["#ff9a2e", "#ffe2a0"], doom: ["#ff2414", "#ffb46a"], splash: ["#1fb6cf", "#effeff"] };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), turned = new THREE.Quaternion();
const smooth = (t: number) => t * t * (3 - 2 * t), part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

/** Cracks that run out from the card behind a ring of light, or a pool with waves running through it. */
const CRACKED = `
  float front = 1.0 - exp(-hit * 7.0), ring = exp(-pow((r - front * 2.9) * 4.5, 2.0)) * (1.0 - hit) * step(0.001, hit);
  float way = atan(p.y, p.x) + (smoke(p * 1.7 + 4.0) - 0.5) * 0.9, rays = 11.0 + force * 4.0, turn = way / 6.2831853 * rays, one = mod(floor(turn), rays);
  float reach = front * (1.3 + speck(vec2(one, 3.0)) * 1.3 * force), off = abs(fract(turn) - 0.5 + (smoke(p * 4.0) - 0.5) * 0.35) * r * 6.2831853 / rays;
  float crack = (1.0 - smoothstep(0.012, 0.05, off)) * (1.0 - smoothstep(reach * 0.7, reach, r)) * step(0.001, hit), fade = 1.0 - smoothstep(0.45, 1.0, hit);
  float scorch = exp(-r * r * 0.9) * fade * step(0.001, hit) * 0.55, gloom = gather * (1.0 - hit) * smoothstep(3.1, 0.3, r) * (0.55 + 0.4 * smoke(p * 1.6 + gather * 3.0));
  float heat = crack * fade * (1.0 - hit * 0.5);
  vec3 color = mix(vec3(0.03, 0.01, 0.01), deep * 1.6 + bright * (1.0 - hit), clamp(heat + ring, 0.0, 1.0));
  color += deep * gloom * 0.25;
  gl_FragColor = vec4(color, clamp(max(max(heat, ring * 0.85), max(scorch, gloom)), 0.0, 1.0));`;
const WET = `
  float grown = smooth01(gather * 1.5), wide = 1.75 * grown + hit * 0.7, edge = wide + (smoke(p * 1.5 + gather) - 0.5) * 0.75 - r, pool = smoothstep(0.0, 0.16, edge);
  float beat = gather * 9.0 + hit * 16.0, wave = sin(r * 11.0 - beat * 2.0) * exp(-r * 0.55), light = pow(max(0.0, wave * 0.6 + smoke(p * 3.4 + vec2(beat * 0.14, -beat * 0.1)) * 0.75), 3.0);
  float foam = smoothstep(0.34, 0.0, edge) * pool * (0.45 + smoke(p * 7.0) * 0.9), ring = exp(-pow((r - hit * 3.0) * 5.0, 2.0)) * (1.0 - hit) * step(0.001, hit);
  float fade = 1.0 - smoothstep(0.5, 1.0, hit);
  vec3 color = mix(deep * (0.35 + 0.5 * smoothstep(0.0, 1.6, r)), bright, clamp(light * 1.5 + foam + ring, 0.0, 1.0));
  gl_FragColor = vec4(color, clamp(max(pool * (0.8 + foam * 0.2), ring * 0.8), 0.0, 1.0) * fade);`;

export type Arrival = {
  /** The card is down, and only its mark is left. */
  readonly lies: boolean;
  /** Places the card, and says what goes on: it is on its way, it has just come down, its mark is fading, or all is over. */
  step(now: number, card: THREE.Object3D): "way" | "land" | "after" | "over";
  /** How far the table jumps now. */
  shake(now: number): number;
  dispose(): void;
};
/** A card that does not just come flying: it is slammed down, leaps out of water, or hangs over the table before it falls. */
export function createEntry(kind: Landing, on: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, turnTo: THREE.Quaternion, start: number, burst: (burst: Omit<Burst, "id">) => void): Arrival {
  const tones = TONES[kind].map((tone) => new THREE.Color(tone));
  const uniforms = { gather: { value: 0 }, hit: { value: 0 }, force: { value: kind === "doom" ? 1.5 : 0.9 }, deep: { value: tones[0] }, bright: { value: tones[1] } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float gather, hit, force; uniform vec3 deep, bright; varying vec2 spot;\n${NOISE}\nfloat smooth01(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() { vec2 p = (spot - 0.5) * ${WIDE.toFixed(1)}; float r = length(p);${kind === "splash" ? WET : CRACKED}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
  material.userData.own = true;
  const mark = new THREE.Mesh(leaf(WIDE, WIDE, WIDE / 2 - 0.01), material);
  mark.position.set(to.x, 0.012, to.z);
  on.add(mark);
  const long = ENTRY_MS[kind], drops = (much: number) => burst({ x: to.x, z: to.z, y: 0.15, look: "splash", much });
  let wet = false, landed = false;
  return {
    get lies() { return landed; },
    step(now, card) {
      const t = Math.min(1, Math.max(0, (now - start) / long));
      uniforms.gather.value = t;
      if (!landed) {
        card.position.copy(to);
        card.quaternion.copy(turnTo);
        if (kind === "splash") {
          // Upright through the surface, over in a leap, and flat onto the water.
          const up = part(t, 0.06, 0.55), down = part(t, 0.55, 1);
          card.position.y = to.y + (t < 0.55 ? -1.7 + 4 * (1 - (1 - up) ** 2) : 2.3 * (1 - down * down));
          card.quaternion.premultiply(turned.setFromAxisAngle(X, 1.25 * (1 - smooth(down)))).multiply(turned.setFromAxisAngle(Y, Math.sin(Math.PI * t) * 0.5));
          card.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * t));
          if (!wet && t >= SURFACE) { wet = true; drops(1.5); }
        } else {
          // Up and over its place, a moment of rest, and down with all its weight.
          const lifted = kind === "doom" ? 0.45 : 0.5, rest = kind === "doom" ? 0.8 : 0.68, up = smooth(part(t, 0, lifted)), fall = part(t, rest, 1) ** 2.4, high = kind === "doom" ? 3.3 : 2.9;
          card.position.lerpVectors(from, to, up);
          card.position.y = THREE.MathUtils.lerp(from.y, to.y + high, up) - high * fall;
          const shiver = kind === "doom" ? Math.sin(t * 120) * 0.03 * part(t, lifted, rest) * (1 - fall) : 0;
          card.quaternion.premultiply(turned.setFromAxisAngle(X, (0.55 * up + shiver) * (1 - fall))).multiply(turned.setFromAxisAngle(Y, kind === "doom" ? Math.PI * 2 * (1 - up) : -0.35 * up * (1 - fall)));
          card.scale.setScalar(1 + (kind === "doom" ? 0.55 : 0.4) * up * (1 - fall));
        }
        if (t < 1) return "way";
        landed = true;
        card.scale.setScalar(1);
        if (kind === "splash") drops(0.8);
        else {
          burst({ x: to.x, z: to.z, look: "smoke", much: kind === "doom" ? 0.9 : 0.5 });
          burst({ x: to.x, z: to.z, look: "sparks", tone: TONES[kind][0], much: kind === "doom" ? 1.7 : 0.9 });
        }
        return "land";
      }
      uniforms.hit.value = Math.min(1, (now - start - long) / AFTER_MS);
      return uniforms.hit.value < 1 ? "after" : "over";
    },
    shake(now) {
      const t = (now - start - long) / 1000;
      return !landed || kind === "splash" ? 0 : Math.exp(-t * 8) * Math.cos(t * 62) * (kind === "doom" ? 0.13 : 0.075);
    },
    dispose() { mark.removeFromParent(); mark.geometry.dispose(); material.dispose(); },
  };
}
