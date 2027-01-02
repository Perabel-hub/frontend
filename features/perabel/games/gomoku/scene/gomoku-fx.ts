import * as THREE from "three";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import type { Look, Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";

type At = { x: number; y: number; z: number };
type Way = { x: number; z: number };
const TAU = Math.PI * 2, between = (a: number, b: number) => a + Math.random() * (b - a);
/** The palette. Nothing in Gomoku glows in any other colour. */
export const tones = { gold: new THREE.Color(0xffc766), amber: new THREE.Color(0xf0a63c), ivory: new THREE.Color(0xfff0d4), pearl: new THREE.Color(0xf5f3ec), ember: new THREE.Color(0xb4691a), dust: new THREE.Color(0xe9c48a), ink: new THREE.Color(0x14161b) };

/**
 * The particles of Gomoku. All of them are taken from one pool that is made once, and drawn in two calls.
 * Sizes and speeds are told in cells, so that they fit every board.
 */
export function createFx(parent: THREE.Object3D, cell: number, graphics: Graphics, compact: boolean) {
  /** How many of them a picture of this quality gets. */
  const share = compact ? graphics.colorGrade ? 0.6 : 0.45 : graphics.lens ? 1 : graphics.colorGrade ? 0.8 : 0.6;
  /** Without the last pass light is laid over finished colours, where it looks stronger. */
  const soft = graphics.colorGrade ? 1 : 0.55;
  const dots = createParticles(parent, Math.round(420 * share), 0.01), sheets = createSheets(parent, 48), strips = createStrips(parent, 900);
  const many = (count: number, run: (i: number, count: number) => void) => { const n = Math.max(1, Math.round(count * share)); for (let i = 0; i < n; i++) run(i, n); };
  function send(look: Look, at: At, { x, y, z }: At, size: number, life: number, set: Partial<Omit<Particle, "position" | "velocity" | "color" | "endColor" | "centre">> & { from: THREE.Color; to?: THREE.Color }) {
    const p = dots.send(look, at.x, at.y, at.z), { from, to = from, ...rest } = set;
    p.velocity.set(x * cell, y * cell, z * cell);
    p.startScale = size * cell; p.endScale = size * cell * 0.3; p.lifetime = life;
    p.color.copy(from); p.endColor.copy(to);
    Object.assign(p, rest);
    return p;
  }
  return {
    strips, share, soft,
    sheets: { ...sheets, draw: (look: Parameters<typeof sheets.draw>[0], at: At, options: Parameters<typeof sheets.draw>[2]) => sheets.draw(look, at, { ...options, alpha: (options.alpha ?? 1) * soft }) },
    /** Fine dust that a stone drives out of the wood. */
    woodDust(at: At, count: number, power = 1) {
      many(count, () => {
        const way = between(0, TAU), fast = between(1.1, 2.6) * power;
        send("mote", { x: at.x + Math.cos(way) * cell * 0.44, y: 0.03, z: at.z + Math.sin(way) * cell * 0.44 }, { x: Math.cos(way) * fast, y: between(0.25, 0.9), z: Math.sin(way) * fast }, between(0.05, 0.11), between(0.26, 0.44),
          { from: tones.dust, drag: 5.5, gravity: 1.6 * cell, opacity: between(0.3, 0.6), solid: true });
      });
    },
    /** Chips of slate so fine that they sink at once. */
    obsidian(at: At, count: number) {
      many(count, () => { const way = between(0, TAU); send("flake", { x: at.x + Math.cos(way) * cell * 0.45, y: 0.05, z: at.z + Math.sin(way) * cell * 0.45 }, { x: Math.cos(way) * between(0.7, 1.7), y: between(0.5, 1.2), z: Math.sin(way) * between(0.7, 1.7) }, between(0.02, 0.04), between(0.25, 0.4), { from: tones.ink, drag: 4, gravity: 7 * cell, opacity: 0.75, solid: true }); });
    },
    /** Specks of mother of pearl that hang in the air for a moment. */
    pearl(at: At, count: number, rise = 0.5) {
      many(count, () => { const way = between(0, TAU); send("soft", { x: at.x + Math.cos(way) * cell * 0.42, y: 0.1, z: at.z + Math.sin(way) * cell * 0.42 }, { x: Math.cos(way) * between(0.3, 1), y: between(0.3, 1) * rise, z: Math.sin(way) * between(0.3, 1) }, between(0.05, 0.1), between(0.4, 0.8), { from: tones.pearl, drag: 3, turbulence: 0.8 * cell, twinkle: 3, brightness: 1.1, opacity: 0.8 }); });
    },
    /** Sparks that are thrown out and fall, drawn long by their speed. */
    spark(at: At, count: number, power = 1, along?: Way) {
      many(count, (i) => {
        const side = i % 2 ? 1 : -1, way = along ? Math.atan2(along.x * side, -along.z * side) + between(-0.55, 0.55) : between(0, TAU), fast = between(2.2, 5.4) * power;
        send("streak", at, { x: Math.cos(way) * fast, y: between(1.4, 3.6) * power, z: Math.sin(way) * fast }, between(0.035, 0.065), between(0.34, 0.7), { from: tones.ivory, to: tones.ember, drag: 1.8, gravity: 11 * cell, stretch: 0.05, brightness: 2.2, restitution: 0.25 });
      });
    },
    /** Gold dust that is carried by the air. It leaves a row at right angles, and some of it rises. */
    goldDust(at: At, count: number, { along, rise = 1, life = 1, swirl = 1, wait = 0, spread = 0.3 }: { along?: Way; rise?: number; life?: number; swirl?: number; wait?: number; spread?: number } = {}) {
      many(count, (i) => {
        const side = i % 2 ? 1 : -1, way = along ? Math.atan2(along.x * side, -along.z * side) + between(-0.5, 0.5) : between(0, TAU), fast = between(0.5, 2), solid = i % 3 === 0;
        send(solid ? "flake" : i % 5 === 1 ? "sparkle" : "soft", { x: at.x + between(-spread, spread) * cell, y: at.y, z: at.z + between(-spread, spread) * cell }, { x: Math.cos(way) * fast, y: between(0.3, 1.9) * rise, z: Math.sin(way) * fast },
          solid ? between(0.05, 0.09) : between(0.07, 0.17), between(0.7, 1.35) * life, { from: solid ? tones.amber : tones.gold, to: tones.ember, drag: 2.2, gravity: 1.3 * cell, turbulence: between(1, 2.6) * cell * swirl, twinkle: solid ? 0 : between(2, 5), brightness: solid ? 1 : 2.1, solid, wait: wait + between(0, 0.08), depth: i % 11 === 3 ? 0.4 : 0 });
      });
    },
    /** Motes that are drawn to one place, or round it. */
    gather(at: At, count: number, far: number, seconds: number, { from = tones.gold, vortex = 2, solid = false, opacity = 1 }: { from?: THREE.Color; vortex?: number; solid?: boolean; opacity?: number } = {}) {
      many(count, () => {
        const way = between(0, TAU), r = between(0.55, 1) * far * cell, p = send(solid ? "mote" : "soft", { x: at.x + Math.cos(way) * r, y: between(0.08, 0.5) * cell + at.y, z: at.z + Math.sin(way) * r }, { x: 0, y: 0, z: 0 }, between(0.07, 0.15), seconds, { from, drag: 1.4, brightness: 1.6, twinkle: solid ? 0 : 2, solid, opacity });
        p.centre.set(at.x, at.y, at.z);
        p.attraction = 2.6 * r / (seconds * seconds); p.vortex = vortex * cell / seconds; p.endScale = p.startScale * 0.7;
      });
    },
    /** Ink that spreads in still air and thins out. */
    ink(at: At, count: number, { dark = true, size = 0.5, life = 1, drift = { x: 0, z: 0 }, opacity = 0.14 }: { dark?: boolean; size?: number; life?: number; drift?: Way; opacity?: number } = {}) {
      many(count, (i) => {
        const p = send(i % 2 ? "wisp" : "smoke", { x: at.x + between(-0.2, 0.2) * cell, y: at.y, z: at.z + between(-0.2, 0.2) * cell }, { x: drift.x + between(-0.3, 0.3), y: between(0.1, 0.4), z: drift.z + between(-0.3, 0.3) }, size * 0.5, between(0.7, 1.2) * life, { from: dark ? tones.ink : tones.pearl, drag: 1.2, turbulence: 0.9 * cell, solid: true, opacity, angularVelocity: between(-0.7, 0.7) });
        p.endScale = size * cell * 1.5;
      });
    },
    /** Motes and dust in one colour that leave a place to all sides, as from a link that broke. */
    scatter(at: At, count: number, from: THREE.Color, power = 1) {
      many(count, () => { const way = between(0, TAU), fast = between(0.8, 2.6) * power; send("flake", at, { x: Math.cos(way) * fast, y: between(0.6, 2), z: Math.sin(way) * fast }, between(0.03, 0.06), between(0.35, 0.7), { from, to: tones.ember, drag: 2.4, gravity: 8 * cell, solid: true, restitution: 0.2, angularVelocity: between(-9, 9) }); });
    },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; },
    clear() { dots.clear(); },
    dispose() { dots.dispose(); sheets.dispose(); strips.dispose(); },
  };
}
export type Fx = ReturnType<typeof createFx>;
