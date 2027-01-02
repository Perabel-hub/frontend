/** The world of which great hand takes in the others: first those with living things of their own. */
const WORLDS = ["daisuushii", "daisangen", "shousuushii", "chuuren", "chinroutou", "ryuuiisou", "kokushi", "tsuuiisou", "suukantsu", "suuankou", "tenhou", "chiihou"];
const rank = (name: string) => (WORLDS.indexOf(name) + 99) % 99;
/** The great hands of one winner, the one whose world is shown first. */
export const inOrder = (names: readonly string[]) => [...names].sort((a, b) => rank(a) - rank(b));
// Parts of every film: its world opens, its models are there, its height, its name
export const OPEN = 2.35;
const THERE = 4.6, HEIGHT = 6.45, AFTER = 8.1, LAST = 9.5;
/** How the time of a film runs while guests come: nearly whole at first, slower while the others join, whole again for its height. */
export function pacing(long: number, first: boolean) {
  const gate = first ? 1.5 : 0, room = long - 10 - gate, slow = room * 0.58, rest = room - slow, keys: [real: number, film: number][] = [[0, 0], [OPEN, OPEN]];
  if (first) keys.push([OPEN + 0.9 + gate, OPEN + 0.9]); const shift = gate; keys.push([THERE + shift, THERE], [HEIGHT + shift + slow, HEIGHT], [AFTER + shift + slow, AFTER], [LAST + shift + slow + rest, LAST], [long, 10]);
  const between = (x: number, from: 0 | 1, to: 0 | 1) => { const i = Math.max(1, keys.findIndex((key) => key[from] >= x)), a = keys[i - 1], b = keys[i]; return a[to] + (b[to] - a[to]) * Math.min(1, (x - a[from]) / (b[from] - a[from])); };
  return {
    // No step in its speed: each moment is the middle of those around it. Near a cut it stays exact.
    film(t: number) { const soft = Math.min(0.4, Math.max(0, t - OPEN - 0.05), Math.max(0, long - t)); let sum = 0; for (let i = -3; i <= 3; i++) sum += between(t + i / 3 * soft, 0, 1); return sum / 7; },
    /** When a moment of the film is seen. */
    real: (film: number) => between(film, 1, 0),
    join: THERE - 0.5 + shift, height: HEIGHT + 0.25 + shift + slow, name: HEIGHT + 1.45 + shift + slow,
  };
}
