/** A value that is drawn back to its goal and swings over it. `pull` is how strongly it is drawn, `rub` how soon it comes to rest. */
export function createSpring(pull: number, rub: number, start = 0) {
  let at = start, fast = 0, goal = start;
  return {
    get at() { return at; },
    set goal(value: number) { goal = value; },
    /** A blow gives it speed at once. */
    hit(speed: number) { fast += speed; },
    set(value: number) { at = goal = value; fast = 0; },
    /** Moves on by some seconds. Returns whether it still moves. */
    step(seconds: number) {
      // Small steps keep a stiff spring calm after a slow picture.
      for (let left = Math.min(seconds, .06); left > 1e-6; left -= 1 / 240) {
        const t = Math.min(left, 1 / 240);
        fast += ((goal - at) * pull - fast * rub) * t;
        at += fast * t;
      }
      if (Math.abs(goal - at) < .0004 && Math.abs(fast) < .004) { at = goal; fast = 0; }
      return at !== goal || fast !== 0;
    },
  };
}
export type Spring = ReturnType<typeof createSpring>;
