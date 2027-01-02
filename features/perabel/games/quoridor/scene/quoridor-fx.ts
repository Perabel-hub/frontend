import * as THREE from "three";
import { coats, GOLD } from "@/features/perabel/games/quoridor/quoridor-config";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { Look, Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { luck } from "@/features/perabel/shared/effects/clock";

type At = { x: number; y: number; z: number };
const TAU = Math.PI * 2, { between } = luck;
export const tones = { gold: new THREE.Color(GOLD), pale: new THREE.Color(0xfff0cf), ember: new THREE.Color(0x9a5a1c), dust: new THREE.Color(0xd8bd92), cream: new THREE.Color(0xf0e2c6), brass: new THREE.Color(0xc79a4b), lamp: new THREE.Color(0xffdda0), seats: coats.map((coat) => new THREE.Color(coat)), bright: coats.map((coat) => new THREE.Color(coat).lerp(new THREE.Color(0xffe9c0), 0.28).multiplyScalar(1.25)) };

/** Which share of the small things a device gets. */
export const shareOf = (graphics: Graphics, compact: boolean) => (graphics.lens ? 1 : graphics.colorGrade ? 0.6 : 0.28) * (compact ? 0.85 : 1);

/** Everything small that flies. All of it comes from one pool that is made once, and is drawn in two calls. */
export function createFx(parent: THREE.Object3D, graphics: Graphics, compact: boolean) {
  const device = shareOf(graphics, compact), dots = createParticles(parent, Math.round(150 * device) + 30, 0.012), sheets = createSheets(parent, 24);
  let wish = { dots: 1, lights: 1 }, slow = 1, sent = 0;
  /** At least one is seen wherever the full measure asks for some, unless the player wants hardly any. */
  const many = ([least, most]: readonly [number, number], run: (i: number, n: number) => void) => { const want = between(least, most + 0.99) * device * wish.dots * slow, n = Math.floor(want + (want < 1 ? luck.next() * 0.7 : 0)); for (let i = 0; i < n; i++) run(i, n); sent += n; };
  function send(look: Look, at: At, way: At, size: number, life: number, { from, to = from, ...rest }: Partial<Omit<Particle, "position" | "velocity" | "color" | "endColor" | "centre">> & { from: THREE.Color; to?: THREE.Color }) {
    const p = dots.send(look, at.x, at.y, at.z); p.velocity.set(way.x, way.y, way.z); p.startScale = size; p.endScale = size * 0.4; p.lifetime = life; p.color.copy(from); p.endColor.copy(to); p.seed = luck.next(); p.rotation = between(0, TAU); Object.assign(p, rest);
    return p;
  }
  return {
    sheets, device,
    wish(next: typeof wish) { wish = next; },
    /** A device that cannot keep up gets fewer of them. */
    spare(share: number) { slow = share; },
    /** Fine dust that a foot or a wall presses out of the wood: pale, low, and gone in a third of a second. `line` is the way of a wall, whose dust leaves at both sides. */
    dust(at: At, count: readonly [number, number], { power = 1, wide = 0.26, line }: { power?: number; wide?: number; line?: { x: number; z: number; half: number } } = {}) {
      many(count, (i) => {
        const big = i % 3 === 0, side = i % 2 ? 1 : -1, way = between(0, TAU), along = line ? between(-1, 1) * line.half : 0, x = line ? line.x * along - line.z * side * 0.09 : Math.cos(way) * wide, z = line ? line.z * along + line.x * side * 0.09 : Math.sin(way) * wide;
        const fast = between(0.35, 1.05) * power, wx = line ? -line.z * side + line.x * between(-0.4, 0.4) : Math.cos(way), wz = line ? line.x * side + line.z * between(-0.4, 0.4) : Math.sin(way);
        const p = send(big ? "smoke" : "mote", { x: at.x + x, y: at.y + 0.03, z: at.z + z }, { x: wx * fast, y: between(0.12, 0.5) * power, z: wz * fast }, big ? between(0.07, 0.12) : between(0.022, 0.045), between(0.18, 0.45), { from: i % 2 ? tones.cream : tones.dust, drag: between(3.5, 5.5), gravity: big ? -0.1 : 0.9, opacity: big ? between(0.16, 0.28) : between(0.4, 0.65), solid: true, turbulence: 0.5, angularVelocity: between(-1.2, 1.2) });
        if (big) p.endScale = p.startScale * between(2, 2.8);
      });
    },
    /** Golden dust that the warm air carries up and turns. */
    gold(at: At, count: readonly [number, number], { spread = 0.5, rise = 1, along }: { spread?: number; rise?: number; along?: { x: number; z: number; half: number } } = {}) {
      many(count, (i) => {
        const k = along ? between(-1, 1) * along.half : 0; send(i % 4 === 0 ? "sparkle" : "soft", { x: at.x + (along?.x ?? 0) * k + between(-spread, spread), y: at.y + between(0, 0.1), z: at.z + (along?.z ?? 0) * k + between(-spread, spread) }, { x: between(-0.12, 0.12), y: between(0.35, 0.95) * rise, z: between(-0.12, 0.12) }, between(0.03, 0.07), between(0.8, 1.8), { from: tones.gold, to: tones.ember, drag: 0.9, gravity: 0, turbulence: between(0.5, 1.3), twinkle: between(1, 2.4), brightness: 1.25, opacity: 0.8, wait: between(0, 0.55) });
      });
    },
    /** Flecks of brass leaf that turn in the light as they fall. Only for a victory. */
    flecks(at: At, count: readonly [number, number], seat: number) {
      many(count, (i) => { const way = between(0, TAU), fast = between(0.5, 1.7), p = send("flake", at, { x: Math.cos(way) * fast, y: between(1.7, 3.3), z: Math.sin(way) * fast }, between(0.03, 0.062), between(1.1, 1.8), { from: i % 3 ? tones.gold : tones.seats[seat % 4], drag: 1.3, gravity: 3.1, turbulence: 0.9, solid: true, brightness: 1.1, twinkle: between(2, 4), angularVelocity: between(-9, 9), restitution: 0.12, friction: 0.7, wait: between(0, 0.22) }); p.endScale = p.startScale * 0.85; });
    },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; }, get sent() { return sent; },
    clear() { dots.clear(); },
    dispose() { dots.dispose(); sheets.dispose(); },
  };
}
export type Fx = ReturnType<typeof createFx>;
