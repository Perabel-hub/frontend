/** What a small flying thing looks like. The first five are light and add to what lies behind them, the others are solid. */
export const sparkLooks = ["dot", "streak", "star", "ring", "ember", "shard", "bubble", "leaf", "pixel", "flake", "sprinkle", "bean", "smoke"] as const;
export type SparkLook = (typeof sparkLooks)[number];
export const LIGHTS = 5;
/** One small thing that flies. Lengths are cells of the game, y goes up and z towards the player; times are seconds. */
export type Spark = {
  look: SparkLook;
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  size: number; life: number;
  color: string;
  wait?: number;
  /** What pulls it down in a second (below 0 it rises), what the air takes from its pace, and how far the air carries it about. */
  fall?: number; drag?: number; swirl?: number;
  /** How large it is at its end, against its beginning. */
  grown?: number;
  /** How much longer it is drawn the faster it flies. */
  long?: number;
  spin?: number;
};
export type Emit = (spark: Spark) => void;

/** Where a spark is after `t` seconds, and how fast. The shader works it out in the same way. */
export function sparkAt({ x, y, vx, vy, fall = 0, drag = 0, swirl = 0 }: Spark, t: number, seed: number) {
  const slow = Math.exp(-drag * t), way = drag > .01 ? (1 - slow) / drag : t, down = drag > .01 ? (t - way) / drag : t * t / 2;
  return {
    x: x + vx * way + swirl * t * Math.sin(t * 3.1 + seed * 40), y: y + vy * way - fall * down + swirl * .6 * t * Math.cos(t * 2.3 + seed * 70),
    vx: vx * slow, vy: vy * slow - fall * way,
  };
}
