import type * as THREE from "three";

type Axis = "x" | "y" | "z";
export type Swing = {
  object: THREE.Object3D;
  /** It turns around this axis, or jumps along it. */
  axis: Axis; jumps?: boolean;
  /** How often it swings in a second, and how soon it comes to rest: heavy things are slow and stop at once, light ones go on. */
  often: number; rub: number;
  /** How far a blow of full strength carries it, and the most it ever moves. */
  give: number; most?: number;
  /** How much later the blow reaches it, in seconds. */
  late?: number;
};

/** Things of a place that answer to a blow like real ones: each has a weight of its own, hears the blow later the further away it stands, and never swings wider than it may. */
export function createSwings(all: readonly Swing[]) {
  const each = all.map(({ object, axis, jumps, often, rub, give, most = give * 1.6, late = 0 }, i) => {
    const pull = (often * 2 * Math.PI) ** 2;
    return { object, axis, jumps, pull, rub, most, late, fast: give * often * 2 * Math.PI, home: jumps ? object.position[axis] : object.rotation[axis], at: 0, pace: 0, wait: -1, due: 0, way: i % 2 ? -1 : 1 };
  });
  let moving = false;
  return {
    /** A blow of a strength from 0 to 1. With `side` everything gives way to that side, otherwise each to its own. */
    hit(force: number, side = 0) {
      for (const one of each) { one.wait = one.late; one.due = force * (one.jumps ? 1 : side || one.way); }
      moving = each.length > 0;
    },
    step(seconds: number) {
      if (!moving) return false;
      moving = false;
      for (const one of each) {
        if (one.wait >= 0 && (one.wait -= seconds) < 0) {
          // Blows add up only to a limit.
          one.pace = Math.max(-one.fast * 1.5, Math.min(one.fast * 1.5, one.pace + one.fast * one.due));
        }
        for (let left = Math.min(seconds, .06); left > 1e-6; left -= 1 / 120) {
          const t = Math.min(left, 1 / 120);
          one.pace += (-one.at * one.pull - one.pace * one.rub) * t;
          one.at += one.pace * t;
          // What jumps lands on its ground again and bounces a little.
          if (one.jumps && one.at < 0) { one.at = 0; one.pace = Math.abs(one.pace) * .35; }
        }
        one.at = Math.max(-one.most, Math.min(one.most, one.at));
        if (Math.abs(one.at) < 1e-4 && Math.abs(one.pace) < .002) one.at = one.pace = 0;
        if (one.at || one.pace || one.wait >= 0) moving = true;
        (one.jumps ? one.object.position : one.object.rotation)[one.axis] = one.home + one.at;
      }
      return true;
    },
  };
}
export type Swings = ReturnType<typeof createSwings>;
