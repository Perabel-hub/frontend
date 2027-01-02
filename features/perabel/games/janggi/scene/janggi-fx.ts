import * as THREE from "three";
import { budget, GOLD, sideTones } from "@/features/perabel/games/janggi/janggi-config";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { Look, Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { luck } from "@/features/perabel/shared/effects/clock";

export type At = { x: number; y: number; z: number };
type Way = { x: number; z: number };
const TAU = Math.PI * 2, { between } = luck;
export const tones = {
  gold: new THREE.Color(GOLD), ember: new THREE.Color(0xa8581a), ivory: new THREE.Color(0xfff0d4), dust: new THREE.Color(0xd9b27c), pale: new THREE.Color(0xf0dcb8), bark: new THREE.Color(0x6e4019), dark: new THREE.Color(0x3f220c), ink: new THREE.Color(0x17110e), mist: new THREE.Color(0xe6dccb), blood: new THREE.Color(0x9c2c1e),
  side: sideTones.map(({ glow }) => new THREE.Color(glow)), pale_: sideTones.map(({ pale }) => new THREE.Color(pale)), deep: sideTones.map(({ ink }) => new THREE.Color(ink)),
};

/**
 * Everything small that flies in Janggi. All of it is taken from one pool that is made once, and drawn in two calls.
 * Sizes and speeds are told in cells.
 */
export function createFx(parent: THREE.Object3D, cell: number, graphics: Graphics, compact: boolean) {
  const device = compact ? graphics.colorGrade ? 0.62 : 0.48 : graphics.lens ? 1 : graphics.colorGrade ? 0.82 : 0.62;
  /** Without the last pass light is laid over finished colours, where it looks stronger. */
  const soft = graphics.colorGrade ? 1 : 0.6;
  let wish = { dots: 1, signs: 1, lights: 1 }, slow = 1;
  const dots = createParticles(parent, compact ? budget.small : budget.wide, 0.012), sheets = createSheets(parent, 56), strips = createStrips(parent, 1400);
  const many = (count: number, run: (i: number, count: number) => void) => { const n = Math.round(count * device * wish.dots * slow); for (let i = 0; i < n; i++) run(i, n); };
  function send(look: Look, at: At, { x, y, z }: At, size: number, life: number, set: Partial<Omit<Particle, "position" | "velocity" | "color" | "endColor" | "centre">> & { from: THREE.Color; to?: THREE.Color }) {
    const p = dots.send(look, at.x, at.y, at.z), { from, to = from, ...rest } = set;
    p.velocity.set(x * cell, y * cell, z * cell);
    p.startScale = size * cell; p.endScale = size * cell * 0.3; p.lifetime = life;
    p.color.copy(from); p.endColor.copy(to);
    Object.assign(p, rest);
    return p;
  }
  const toward = (along: Way | undefined, spread: number) => (along ? Math.atan2(along.z, along.x) + between(-spread, spread) : between(0, TAU));
  return {
    strips, soft,
    sheets: { ...sheets, draw: (look: Parameters<typeof sheets.draw>[0], at: At, options: Parameters<typeof sheets.draw>[2]) => sheets.draw(look, at, { ...options, alpha: (options.alpha ?? 1) * (options.dark ? 1 : soft * wish.lights) }) },
    wish(next: typeof wish) { wish = next; },
    /** A device that cannot keep up gets fewer of them. */
    spare(share: number) { slow = share; },
    /** Fine dust that a piece drives out of the wood, low and quickly gone. */
    woodDust(at: At, count: number, { power = 1, wide = 0.42, along, spread = Math.PI }: { power?: number; wide?: number; along?: Way; spread?: number } = {}) {
      many(count, (i) => {
        const way = toward(along, spread), fast = between(0.9, 2.5) * power, big = i % 4 === 0;
        send(big ? "smoke" : "mote", { x: at.x + Math.cos(way) * cell * wide, y: at.y + 0.03, z: at.z + Math.sin(way) * cell * wide }, { x: Math.cos(way) * fast, y: between(0.18, 0.8) * (big ? 0.5 : 1), z: Math.sin(way) * fast }, big ? between(0.26, 0.42) : between(0.07, 0.15), big ? between(0.46, 0.76) : between(0.3, 0.56),
          { from: big ? tones.ivory : i % 2 ? tones.ivory : tones.bark, drag: big ? 4.2 : 5.2, gravity: big ? 0 : 1.7 * cell, opacity: big ? between(0.2, 0.36) : between(0.55, 0.9), solid: true, angularVelocity: between(-1, 1) }).endScale *= big ? 7 : 1;
      });
    },
    /** Splinters that are thrown up, turn over and come to rest on the board. */
    woodChip(at: At, count: number, { power = 1, along, spread = 0.9 }: { power?: number; along?: Way; spread?: number } = {}) {
      many(count, (i) => {
        const way = toward(along, along ? spread : Math.PI), fast = between(1.3, 4.4) * power;
        send(i % 3 ? "flake" : "triangle", { x: at.x, y: at.y + 0.08, z: at.z }, { x: Math.cos(way) * fast, y: between(1.4, 4.2) * power, z: Math.sin(way) * fast }, between(0.06, 0.13), between(0.5, 0.95), { from: i % 2 ? tones.ivory : tones.bark, to: i % 2 ? tones.dust : tones.dark, drag: 1.5, gravity: 13 * cell, solid: true, restitution: 0.3, friction: 0.5, angularVelocity: between(-16, 16), opacity: 0.95 });
      });
    },
    /** Short light where two pieces meet, drawn long by its speed. */
    spark(at: At, count: number, { power = 1, along, spread = 0.7, from = tones.ivory }: { power?: number; along?: Way; spread?: number; from?: THREE.Color } = {}) {
      many(count, () => { const way = toward(along, along ? spread : Math.PI), fast = between(2.4, 6) * power; send("streak", at, { x: Math.cos(way) * fast, y: between(0.9, 3.4) * power, z: Math.sin(way) * fast }, between(0.045, 0.085), between(0.2, 0.44), { from, to: tones.ember, drag: 2.4, gravity: 10 * cell, stretch: 0.05, brightness: 1.8, restitution: 0.2 }); });
    },
    /** Dust of gold that the air carries, and leaf that turns as it sinks. */
    gold(at: At, count: number, { rise = 1, life = 1, swirl = 1, spread = 0.3, wait = 0, from = tones.gold, power = 1 }: { rise?: number; life?: number; swirl?: number; spread?: number; wait?: number; from?: THREE.Color; power?: number } = {}) {
      many(count, (i) => {
        const way = between(0, TAU), fast = between(0.3, 1.7) * power, leaf = i % 3 === 0;
        send(leaf ? "flake" : i % 5 === 1 ? "sparkle" : "soft", { x: at.x + between(-spread, spread) * cell, y: at.y, z: at.z + between(-spread, spread) * cell }, { x: Math.cos(way) * fast, y: between(0.4, 2) * rise, z: Math.sin(way) * fast },
          leaf ? between(0.05, 0.1) : between(0.06, 0.14), between(0.7, 1.4) * life, { from, to: leaf ? from : tones.ember, drag: 2.1, gravity: (leaf ? 1.9 : 1) * cell, turbulence: between(0.8, 2.4) * cell * swirl, twinkle: leaf ? 0 : between(2, 4), brightness: leaf ? 1.05 : 1.7, solid: leaf, wait: wait + between(0, 0.09) });
      });
    },
    /** Gold leaf that sinks from above over the whole board. */
    leaf(wide: number, deep: number, count: number, high: number, side: THREE.Color) {
      many(count, (i) => { const p = send("flake", { x: between(-wide, wide), y: high * between(0.55, 1), z: between(-deep, deep) }, { x: between(-0.3, 0.3), y: between(-0.9, -0.3), z: between(-0.3, 0.3) }, between(0.045, 0.1), between(1.5, 2.6), { from: i % 4 ? tones.gold : side, drag: 0.9, gravity: 0.5 * cell, turbulence: 1.6 * cell, solid: i % 2 === 0, brightness: 1.1, wait: between(0, 0.9), restitution: 0.05 }); p.endScale = p.startScale * 0.8; });
    },
    /** Motes that are drawn to one place. */
    gather(at: At, count: number, far: number, seconds: number, { from = tones.gold, vortex = 2, solid = false, opacity = 1 }: { from?: THREE.Color; vortex?: number; solid?: boolean; opacity?: number } = {}) {
      many(count, () => {
        const way = between(0, TAU), r = between(0.55, 1) * far * cell, p = send(solid ? "mote" : "soft", { x: at.x + Math.cos(way) * r, y: between(0.08, 0.5) * cell + at.y, z: at.z + Math.sin(way) * r }, { x: 0, y: 0, z: 0 }, between(0.06, 0.13), seconds, { from, drag: 1.4, brightness: 1.4, twinkle: solid ? 0 : 2, solid, opacity });
        p.centre.set(at.x, at.y, at.z); p.attraction = 2.6 * r / (seconds * seconds); p.vortex = vortex * cell / seconds; p.endScale = p.startScale * 0.7;
      });
    },
    /** Ink, smoke or mist that spreads and thins out. */
    smoke(at: At, count: number, { from = tones.ink, size = 0.5, life = 1, drift = { x: 0, z: 0 }, opacity = 0.16, rise = 0.25, spread = 0.2 }: { from?: THREE.Color; size?: number; life?: number; drift?: Way; opacity?: number; rise?: number; spread?: number } = {}) {
      many(count, (i) => {
        const p = send(i % 2 ? "wisp" : "smoke", { x: at.x + between(-spread, spread) * cell, y: at.y, z: at.z + between(-spread, spread) * cell }, { x: drift.x + between(-0.35, 0.35), y: between(0.3, 1.5) * rise, z: drift.z + between(-0.35, 0.35) }, size * 0.5, between(0.6, 1.1) * life, { from, drag: 1.4, turbulence: 0.9 * cell, solid: true, opacity: Math.min(0.9, opacity * 1.9) * between(0.6, 1.1), angularVelocity: between(-0.8, 0.8) });
        p.endScale = size * cell * 1.6;
      });
    },
    /** Mist that rolls outwards along the ground in a ring. */
    groundMist(at: At, count: number, { far = 1.6, life = 0.6, opacity = 0.13, from = tones.mist }: { far?: number; life?: number; opacity?: number; from?: THREE.Color } = {}) {
      many(count, (i, n) => { const way = (i + between(-0.3, 0.3)) / n * TAU, fast = far / life * 1.9; const p = send("smoke", { x: at.x + Math.cos(way) * cell * 0.35, y: at.y + 0.04, z: at.z + Math.sin(way) * cell * 0.35 }, { x: Math.cos(way) * fast, y: between(0.02, 0.18), z: Math.sin(way) * fast }, 0.22, life * between(0.8, 1.15), { from, drag: 2.6, solid: true, opacity: opacity * 2.2, angularVelocity: between(-1, 1) }); p.endScale = cell * between(0.7, 1); });
    },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; },
    clear() { dots.clear(); },
    dispose() { dots.dispose(); sheets.dispose(); strips.dispose(); },
  };
}
export type Fx = ReturnType<typeof createFx>;
