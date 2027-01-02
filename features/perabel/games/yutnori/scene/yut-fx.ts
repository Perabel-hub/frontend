import * as THREE from "three";
import { budget, FRAME, GOLD, MIDDLE, sides } from "@/features/perabel/games/yutnori/yut-config";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { Look, Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { luck } from "@/features/perabel/shared/effects/clock";

export type At = { x: number; y: number; z: number };
const TAU = Math.PI * 2, { between } = luck;
export const tones = {
  gold: new THREE.Color(GOLD), ember: new THREE.Color(0x9a5418), ivory: new THREE.Color(0xfff0d4), dust: new THREE.Color(0xcfa87a), bark: new THREE.Color(0x6e4019), ink: new THREE.Color(0x17110e), hanji: new THREE.Color(0xf3e6c8), leaf: new THREE.Color(0xb8641f), maple: new THREE.Color(0xa33a1c), petal: new THREE.Color(0xf3c3c4), blossom: new THREE.Color(0xfbe6e0),
  side: sides.map(({ glow }) => new THREE.Color(glow)), pale: sides.map(({ pale }) => new THREE.Color(pale)),
};
type Set = Partial<Omit<Particle, "position" | "velocity" | "color" | "endColor" | "centre">> & { from: THREE.Color; to?: THREE.Color };

/** Everything small that flies. All of it comes from one pool that is made once and drawn in two calls; each material falls in its own way. */
export function createFx(parent: THREE.Object3D, graphics: Graphics, compact: boolean) {
  const device = compact ? graphics.colorGrade ? 0.6 : 0.42 : graphics.lens ? 1 : graphics.colorGrade ? 0.8 : 0.55;
  let wish = 1, slow = 1;
  const dots = createParticles(parent, compact ? budget.small : budget.wide, 0.012), strips = createStrips(parent, 1600);
  const many = (count: number, run: (i: number, count: number) => void) => { const n = Math.max(1, Math.round(count * device * wish * slow)); for (let i = 0; i < n; i++) run(i, n); };
  function send(look: Look, at: At, x: number, y: number, z: number, size: number, life: number, { from, to = from, ...rest }: Set) {
    const p = dots.send(look, at.x, at.y, at.z); p.velocity.set(x, y, z); p.startScale = size; p.endScale = size * 0.3; p.lifetime = life; p.color.copy(from); p.endColor.copy(to); Object.assign(p, rest); return p;
  }
  /** Thin paper: it flies off at once, is held by the air, and then sways down. */
  const paper = (at: At, x: number, y: number, z: number, from: THREE.Color, wait = 0, long = 1) => { const p = send(luck.next() < 0.6 ? "square" : "triangle", at, x, y, z, between(0.05, 0.1), between(1.2, 2) * long, { from, drag: 2.9, gravity: 2.1, turbulence: between(3, 6), solid: true, angularVelocity: between(-7, 7), restitution: 0.05, friction: 0.7, opacity: 0.95, wait }); p.endScale = p.startScale * 0.85; };
  return {
    strips,
    wish(share: number) { wish = share; },
    /** A device that cannot keep up gets fewer of them. */
    spare(share: number) { slow = share; },
    /** Fine dust of wood and paper, low and quickly gone. */
    dust(at: At, count: number, power = 1, wide = 0.2) {
      many(count, (i) => { const way = between(0, TAU), fast = between(0.5, 1.7) * power, big = i % 3 === 0, p = send(big ? "smoke" : "mote", { x: at.x + Math.cos(way) * wide, y: at.y + 0.03, z: at.z + Math.sin(way) * wide }, Math.cos(way) * fast, between(0.1, 0.55) * power, Math.sin(way) * fast, big ? between(0.1, 0.19) : between(0.022, 0.05), big ? between(0.35, 0.65) : between(0.25, 0.5), { from: big ? tones.ivory : i % 2 ? tones.dust : tones.bark, drag: big ? 4 : 4.8, gravity: big ? 0 : 2.4, opacity: big ? between(0.1, 0.24) : between(0.5, 0.9), solid: true, angularVelocity: between(-1, 1) }); if (big) p.endScale = p.startScale * 2.6; });
    },
    /** Motes of gold that the air carries. */
    motes(at: At, count: number, { rise = 1, life = 1, spread = 0.2, power = 1, wait = 0, from = tones.gold }: { rise?: number; life?: number; spread?: number; power?: number; wait?: number; from?: THREE.Color } = {}) {
      many(count, (i) => { const way = between(0, TAU), fast = between(0.15, 1) * power; send(i % 4 ? "soft" : "sparkle", { x: at.x + between(-spread, spread), y: at.y, z: at.z + between(-spread, spread) }, Math.cos(way) * fast, between(0.3, 1.3) * rise, Math.sin(way) * fast, between(0.03, 0.075), between(0.5, 1.1) * life, { from, to: tones.ember, drag: 2, gravity: 0.6, turbulence: between(0.6, 2), twinkle: between(2, 4), brightness: 1.7, wait: wait + between(0, 0.08) }); });
    },
    /** Gold leaf: it turns over as it falls and only shines for a moment each time. */
    foil(at: At, count: number, { power = 1, rise = 1, spread = 0.3, life = 1, wait = 0, side }: { power?: number; rise?: number; spread?: number; life?: number; wait?: number; side?: THREE.Color } = {}) {
      many(count, (i) => { const way = between(0, TAU), fast = between(0.5, 2.9) * power, p = send("flake", { x: at.x + between(-spread, spread), y: at.y, z: at.z + between(-spread, spread) }, Math.cos(way) * fast, between(1, 3.9) * rise, Math.sin(way) * fast, between(0.03, 0.068), between(1, 1.9) * life, { from: side && i % 4 === 0 ? side : tones.gold, to: tones.ember, drag: 1.9, gravity: 2.6, turbulence: between(2, 4), twinkle: between(3, 7), brightness: 1.5, solid: i % 2 === 0, angularVelocity: between(-12, 12), restitution: 0.08, friction: 0.6, wait }); p.endScale = p.startScale * 0.8; });
    },
    hanji(at: At, count: number, { power = 1, side, along }: { power?: number; side?: THREE.Color; along?: { x: number; z: number } } = {}) {
      many(count, (i) => { const way = along ? Math.atan2(along.z, along.x) + between(-0.75, 0.75) : between(0, TAU), fast = between(1.2, 5) * power; paper({ x: at.x + between(-0.15, 0.15), y: at.y, z: at.z + between(-0.15, 0.15) }, Math.cos(way) * fast, between(1.8, 5.4) * power, Math.sin(way) * fast, side && i % 3 === 0 ? side : i % 5 === 1 ? tones.gold : tones.hanji); });
    },
    /** A wind that carries leaves or petals over the board, from the garden on the left. */
    wind(kind: "leaf" | "petal" | "gold", count: number, seconds: number) {
      many(count, (i) => { const from = kind === "petal" ? i % 2 ? tones.petal : tones.blossom : kind === "gold" ? tones.gold : i % 2 ? tones.leaf : tones.maple; const p = send(kind === "gold" ? "flake" : "petal", { x: -FRAME - between(0.6, 2.2), y: between(0.4, 2.6), z: MIDDLE + between(-FRAME, FRAME * 0.7) }, between(3.6, 6.4), between(-0.1, 0.7), between(-0.5, 1.1), kind === "gold" ? between(0.03, 0.06) : between(0.07, 0.13), between(1.5, 2.3), { from, drag: 0.35, gravity: 0.7, turbulence: between(2, 4), solid: kind !== "gold", twinkle: kind === "gold" ? 5 : 0, angularVelocity: between(-5, 5), wait: between(0, seconds), opacity: 0.95 }); p.endScale = p.startScale * 0.9; });
    },
    /** Light that is drawn to one place. */
    gather(at: At, count: number, far: number, seconds: number, { from = tones.gold, vortex = 2.5 }: { from?: THREE.Color; vortex?: number } = {}) {
      many(count, () => { const way = between(0, TAU), r = between(0.5, 1) * far, p = send("soft", { x: at.x + Math.cos(way) * r, y: at.y + between(-0.1, 0.5), z: at.z + Math.sin(way) * r }, 0, 0, 0, between(0.03, 0.07), seconds, { from, drag: 1.4, brightness: 1.5, twinkle: 2 }); p.centre.set(at.x, at.y, at.z); p.attraction = 2.6 * r / (seconds * seconds); p.vortex = vortex / seconds; p.endScale = p.startScale * 0.7; });
    },
    /** Ink that spreads in the air with torn edges. */
    ink(at: At, count: number, { size = 0.5, opacity = 0.2, rise = 0.5, spread = 0.2, drift = { x: 0, z: 0 }, from = tones.ink, life = 1 }: { size?: number; opacity?: number; rise?: number; spread?: number; drift?: { x: number; z: number }; from?: THREE.Color; life?: number } = {}) {
      many(count, (i) => { const p = send(i % 2 ? "wisp" : "smoke", { x: at.x + between(-spread, spread), y: at.y, z: at.z + between(-spread, spread) }, drift.x + between(-0.3, 0.3), between(0.2, 1) * rise, drift.z + between(-0.3, 0.3), size * 0.45, between(0.6, 1.1) * life, { from, drag: 1.5, turbulence: 0.9, solid: true, opacity: opacity * 1.9 * between(0.6, 1.1), angularVelocity: between(-0.8, 0.8) }); p.endScale = size * 1.5; });
    },
    /** A few motes behind something that moves. */
    trail(at: At, from: THREE.Color) { send("soft", { x: at.x + between(-0.1, 0.1), y: at.y + between(0, 0.14), z: at.z + between(-0.1, 0.1) }, between(-0.1, 0.1), between(0.05, 0.3), between(-0.1, 0.1), between(0.03, 0.06), between(0.3, 0.55), { from, to: tones.ember, drag: 1, brightness: 1.3, twinkle: 2 }); },
    /** Paper and gold that rain over the whole board. */
    rain(count: number, side: THREE.Color, seconds: number) { many(count, (i) => { const at = { x: between(-FRAME, FRAME) * 1.1, y: between(4.2, 5.6), z: MIDDLE + between(-FRAME, FRAME) }; if (i % 2) paper(at, between(-0.5, 0.5), between(-1, 0), between(-0.3, 0.3), i % 3 ? tones.hanji : side, between(0, seconds), 2.2); else { const p = send("flake", at, between(-0.4, 0.4), between(-1, -0.2), 0, between(0.035, 0.07), between(2.4, 3.8), { from: tones.gold, drag: 1.1, gravity: 1.2, turbulence: 2.5, twinkle: between(3, 6), brightness: 1.3, solid: i % 4 === 0, angularVelocity: between(-9, 9), wait: between(0, seconds), restitution: 0.05 }); p.endScale = p.startScale * 0.8; } }); },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; },
    clear() { dots.clear(); },
    dispose() { dots.dispose(); strips.dispose(); },
  };
}
export type Fx = ReturnType<typeof createFx>;
