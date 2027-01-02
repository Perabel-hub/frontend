import * as THREE from "three";
import { particleShare } from "@/features/perabel/games/chess/chess-config";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { Look, Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { luck } from "@/features/perabel/shared/effects/clock";

type At = { x: number; y: number; z: number };
type Way = { x: number; z: number };
const TAU = Math.PI * 2, { between } = luck;
/** The palette. Nothing in chess glows in any other colour. */
export const tones = {
  gold: new THREE.Color(0xffc368), amber: new THREE.Color(0xeda13a), ivory: new THREE.Color(0xffefd0), ember: new THREE.Color(0xa85f17), crimson: new THREE.Color(0xc42a1c),
  box: new THREE.Color(0xd9b57c), boxDust: new THREE.Color(0xe9cf9f), ebony: new THREE.Color(0x3a2418), ebonyDust: new THREE.Color(0x7a5a42),
};

/** The particles of chess, all from one pool that is made once. Sizes and speeds are told in squares. An ordinary move makes none. */
export function createFx(parent: THREE.Object3D, cell: number, graphics: Graphics) {
  const level = graphics.lens ? "high" : graphics.colorGrade ? "medium" : "low", soft = graphics.colorGrade ? 1 : 0.55;
  let wanted = 1;
  const dots = createParticles(parent, Math.round(360 * Math.max(0.5, particleShare[level])), 0.01), sheets = createSheets(parent, 32), strips = createStrips(parent, 700);
  const many = (count: number, run: (i: number, count: number) => void) => { const n = wanted && count ? Math.max(1, Math.round(count * particleShare[level] * wanted)) : 0; for (let i = 0; i < n; i++) run(i, n); };
  function send(look: Look, at: At, { x, y, z }: At, size: number, life: number, set: Partial<Omit<Particle, "position" | "velocity" | "color" | "endColor" | "centre">> & { from: THREE.Color; to?: THREE.Color }) {
    const p = dots.send(look, at.x, at.y, at.z), { from, to = from, ...rest } = set;
    p.velocity.set(x * cell, y * cell, z * cell);
    p.startScale = size * cell; p.endScale = size * cell * 0.35; p.lifetime = life;
    p.color.copy(from); p.endColor.copy(to);
    Object.assign(p, rest);
  }
  return {
    strips, sheets: { ...sheets, draw: (look: Parameters<typeof sheets.draw>[0], at: At, options: Parameters<typeof sheets.draw>[2]) => sheets.draw(look, at, { ...options, alpha: (options.alpha ?? 1) * soft }) },
    /** 0 switches all of them off. */
    amount(next: number) { wanted = next; },
    /** Splinters that a blow knocks out of the wood. They fly on with the blow, tumble and come to rest. */
    chips(at: At, count: number, white: boolean, way: Way, power = 1) {
      const body = white ? tones.box : tones.ebony, base = Math.atan2(way.z, way.x);
      many(count, (i) => {
        const turn = base + between(-0.95, 0.95), fast = between(1.1, 2.9) * power;
        send(i % 3 ? "flake" : "mote", { x: at.x + Math.cos(turn) * cell * 0.16, y: at.y + between(0, 0.25) * cell, z: at.z + Math.sin(turn) * cell * 0.16 }, { x: Math.cos(turn) * fast, y: between(0.7, 2.3) * power, z: Math.sin(turn) * fast }, between(0.035, 0.075), between(0.32, 0.6),
          { from: body, drag: 1.6, gravity: 12 * cell, angularVelocity: between(-14, 14), solid: true, restitution: 0.28, friction: 0.5, brightness: 1 });
      });
      // A breath of dust under them
      many(Math.ceil(count / 3), () => { const turn = between(0, TAU); send("mote", { x: at.x, y: 0.04, z: at.z }, { x: Math.cos(turn) * between(0.6, 1.5), y: between(0.1, 0.45), z: Math.sin(turn) * between(0.6, 1.5) }, between(0.06, 0.12), between(0.3, 0.5), { from: white ? tones.boxDust : tones.ebonyDust, drag: 5, gravity: 1.2 * cell, solid: true, opacity: 0.34 }); });
    },
    /** Dust that a heavy foot drives out from under itself. */
    dust(at: At, count: number, foot: number, power = 1) {
      many(count, () => { const turn = between(0, TAU), fast = between(0.7, 1.6) * power; send("mote", { x: at.x + Math.cos(turn) * foot, y: 0.03, z: at.z + Math.sin(turn) * foot }, { x: Math.cos(turn) * fast, y: between(0.15, 0.55), z: Math.sin(turn) * fast }, between(0.05, 0.1), between(0.26, 0.46), { from: tones.boxDust, drag: 5.5, gravity: 1.5 * cell, opacity: 0.36, solid: true }); });
    },
    /** Gold dust that hangs in the air, `rise` of it going up. */
    gold(at: At, count: number, { spread = 0.3, rise = 1, life = 1, out = 1, wait = 0, calm = 1 }: { spread?: number; rise?: number; life?: number; out?: number; wait?: number; calm?: number } = {}) {
      many(count, (i) => {
        const turn = between(0, TAU), far = Math.sqrt(luck.next()) * spread * cell, fast = between(0.15, 0.75) * out, solid = i % 4 === 0;
        send(solid ? "flake" : i % 5 === 1 ? "sparkle" : "soft", { x: at.x + Math.cos(turn) * far, y: at.y, z: at.z + Math.sin(turn) * far }, { x: Math.cos(turn) * fast, y: between(0.35, 1.5) * rise, z: Math.sin(turn) * fast }, solid ? between(0.03, 0.055) : between(0.045, 0.1), between(0.6, 1.15) * life,
          { from: solid ? tones.amber : tones.gold, to: tones.ember, drag: 1.9, gravity: 0.55 * cell, turbulence: between(0.5, 1.4) * cell * calm, twinkle: solid ? 0 : between(1, 3), brightness: solid ? 1 : 1.7, opacity: 0.85, solid, wait: wait + between(0, 0.1) });
      });
    },
    /** A few short sparks along one way, as from a brass crown. */
    sparks(at: At, count: number, way?: Way) {
      many(count, () => { const turn = way ? Math.atan2(way.z, way.x) + between(-0.8, 0.8) : between(0, TAU), fast = between(1.3, 3); send("streak", at, { x: Math.cos(turn) * fast, y: between(0.9, 2.2), z: Math.sin(turn) * fast }, between(0.022, 0.04), between(0.25, 0.45), { from: tones.ivory, to: tones.ember, drag: 2, gravity: 9 * cell, stretch: 0.045, brightness: 1.9 }); });
    },
    /** Square motes that rise along the walls of a square, for the tower. */
    bricks(at: At, count: number) {
      many(count, (i) => { const side = i % 4, along = between(-0.4, 0.4) * cell, edge = (side < 2 ? 0.4 : -0.4) * cell; send("square", { x: at.x + (side % 2 ? along : edge), y: 0.04, z: at.z + (side % 2 ? edge : along) }, { x: 0, y: between(1, 2.4), z: 0 }, between(0.035, 0.07), between(0.4, 0.75), { from: tones.gold, to: tones.ember, drag: 2.1, brightness: 1.6, opacity: 0.8 }); });
    },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; },
    clear() { dots.clear(); },
    dispose() { dots.dispose(); sheets.dispose(); strips.dispose(); },
  };
}
export type Fx = ReturnType<typeof createFx>;
