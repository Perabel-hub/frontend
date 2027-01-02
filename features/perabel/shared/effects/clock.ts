/**
 * The time of the shows. In a game it is the real time. An administrator who looks at a show can slow it down, stop it and move it on picture by picture,
 * so whatever belongs to a show asks here what time it is and waits here.
 */
type Wait = { due: number; run: () => void; timer?: ReturnType<typeof setTimeout> };
let rate = 1, real = 0, shown = 0;
const waits = new Set<Wait>(), listeners = new Set<() => void>();
const at = (moment: number) => shown + (moment - real) * rate;
function arm(wait: Wait) {
  clearTimeout(wait.timer);
  if (rate) wait.timer = setTimeout(() => { waits.delete(wait); wait.run(); }, Math.max(0, (wait.due - clock.now()) / rate));
}
function turn(next: number, by = 0) {
  const moment = performance.now();
  shown = at(moment) + by;
  real = moment;
  rate = next;
  for (const wait of [...waits].sort((a, b) => a.due - b.due)) {
    if (wait.due <= shown && by) { clearTimeout(wait.timer); waits.delete(wait); wait.run(); } else arm(wait);
  }
  for (const listener of listeners) listener();
}
export const clock = {
  now: () => at(performance.now()),
  /** The time of a show at a moment that the browser has named, such as that of a picture. */
  stamp: at,
  get rate() { return rate; },
  /** Runs something after so many milliseconds of the show. Call the answer to forget it. */
  after(ms: number, run: () => void) {
    const wait: Wait = { due: clock.now() + ms, run };
    waits.add(wait);
    arm(wait);
    return () => { clearTimeout(wait.timer); waits.delete(wait); };
  },
  /** 1 is the usual pace, 0 stands still. */
  pace(next: number) { if (next !== rate) turn(next); },
  /** Moves a show that stands still on by so much. */
  step(ms: number) { if (!rate) turn(0, ms); },
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
};

/** Chance for everything that flies. A show that is looked at again and again can get the same chance each time. */
let state = 0, fixed: number | null = null;
export const luck = {
  /** From 0 to 1. */
  next() {
    if (fixed === null) return Math.random();
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  between: (low: number, high: number) => low + luck.next() * (high - low),
  get fixed() { return fixed; },
  /** The same seed brings the same chance again. Without one it is open. */
  fix(seed: number | null) { fixed = seed; state = seed ?? 0; },
  /** Begins again with the same seed. */
  again() { if (fixed !== null) state = fixed; },
};
