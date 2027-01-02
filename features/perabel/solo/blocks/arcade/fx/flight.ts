/** How a small thing flies. Lengths are cells of the board, y goes up, z comes towards the player, times are seconds. */
export type Flight = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; wait?: number;
  /** What pulls it down in a second (below 0 it rises), and what the air takes from its pace. */
  fall?: number; drag?: number;
  /** How far whirls in the air carry it about. */
  swirl?: number;
  /** The ground it meets: how much of its pace comes back, how much the ground lets it slide, and how often it may jump. */
  floor?: Ground;
};
export type Ground = { y: number; bounce: number; slide: number; most?: number; hit?: (x: number, y: number, z: number, fast: number, at: number, vx: number) => void };
/** One stretch of a flight between two blows. `age` is how old the thing already is when it begins. */
export type Leg = { x: number; y: number; z: number; vx: number; vy: number; vz: number; from: number; life: number; age: number };

/** Where something is after `t` seconds, and how fast. The shaders work it out in the same way, without the whirls. */
export function flyTo({ x, y, z, vx, vy, vz }: Pick<Flight, "x" | "y" | "z" | "vx" | "vy" | "vz">, t: number, fall = 0, drag = 0) {
  const slow = Math.exp(-drag * t), way = drag > .01 ? (1 - slow) / drag : t, down = drag > .01 ? (t - way) / drag : t * t / 2;
  return { x: x + vx * way, y: y + vy * way - fall * down, z: z + vz * way, vx: vx * slow, vy: vy * slow - fall * way, vz: vz * slow };
}

/** Cuts a flight into stretches at the ground. It is worked out once when the thing starts, so that nothing has to look for the ground while it flies. */
export function legsOf(flight: Flight, legs: Leg[] = []): Leg[] {
  const { life, wait = 0, fall = 0, drag = 0, floor } = flight;
  let { x, y, z, vx, vy, vz } = flight, age = 0;
  legs.length = 0;
  for (let jump = 0; ; jump++) {
    const rest = life - age, here = { x, y, z, vx, vy, vz };
    let hit = rest;
    if (floor && fall > 0 && y > floor.y && flyTo(here, rest, fall, drag).y < floor.y) {
      // It can only come down after the top of its way, so the ground is met once in there.
      let low = vy > 0 ? Math.min(rest, drag > .01 ? Math.log(1 + drag * vy / fall) / drag : vy / fall) : 0, high = rest;
      for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (flyTo(here, mid, fall, drag).y > floor.y) low = mid; else high = mid; }
      hit = low;
    }
    legs.push({ ...here, from: wait + age, life: hit, age });
    if (hit >= rest || !floor) return legs;
    const end = flyTo(here, hit, fall, drag);
    age += hit;
    floor.hit?.(end.x, floor.y, end.z, -end.vy, wait + age, end.vx);
    if (jump >= (floor.most ?? 2)) {
      // What is left of its life it lies still.
      if (life - age > .05) legs.push({ x: end.x, y: floor.y + .001, z: end.z, vx: 0, vy: 0, vz: 0, from: wait + age, life: life - age, age });
      return legs;
    }
    x = end.x; y = floor.y + .002; z = end.z; vx = end.vx * floor.slide; vz = end.vz * floor.slide; vy = -end.vy * floor.bounce;
  }
}

/** Random numbers that gather where a thing usually is: most are near the middle, a few far out. */
export type Luck = ReturnType<typeof createLuck>;
export function createLuck(seed = Math.random() * 1e9) {
  let state = seed >>> 0;
  const any = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bell = () => { const a = Math.sqrt(-2 * Math.log(1 - any() * .9999)); return Math.max(-2.6, Math.min(2.6, a * Math.cos(any() * 6.2832))); };
  return {
    any,
    /** Around 0, mostly within 1. */
    bell,
    /** Between two numbers, as likely everywhere. */
    span: (from: number, to: number) => from + (to - from) * any(),
    /** Many small ones and a few large ones between two numbers. */
    small: (from: number, to: number, bias = 2.4) => from + (to - from) * any() ** bias,
    /** Around a number, by a share of it. */
    near: (value: number, share = .3) => value * Math.max(.1, 1 + bell() * share),
    pick: <T,>(all: readonly T[]) => all[Math.min(all.length - 1, Math.floor(any() * all.length))],
    /** One of them by its weight. */
    weigh: <T,>(all: readonly (readonly [T, number])[]) => { let at = any() * all.reduce((sum, [, much]) => sum + much, 0); for (const [one, much] of all) if ((at -= much) <= 0) return one; return all[all.length - 1][0]; },
    chance: (much: number) => any() < much,
    /** A whole number that is `many` on average. */
    count: (many: number) => Math.floor(many + any()),
    sign: () => (any() < .5 ? -1 : 1),
  };
}
