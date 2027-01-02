import * as THREE from "three";
import { MIDDLE, spotAt } from "@/features/perabel/games/yutnori/yut-config";

/** Something that knocked: when, which stick, what it met (-1 for the board), how hard from 0 to 1, and where. */
export type Hit = { at: number; stick: number; mate: number; power: number; x: number; z: number };
/** A throw that was worked out with real physics before, `tools/yut-throws`. Its faces at the end are known. */
export type Recorded = { kind: number; count: number; frames: Int16Array; hits: Hit[]; /** In milliseconds. */ length: number; /** Which bodies end with their flat side up. */ flat: boolean[] };
const PLACE = 4096, STICKS = 4;
const at = new THREE.Vector3(), turned = new THREE.Quaternion(), other = new THREE.Vector3(), from = new THREE.Quaternion(), to = new THREE.Quaternion(), up = new THREE.Vector3();

export function readThrows(data: ArrayBuffer): Recorded[] {
  const all = new Int16Array(data), many = all[0], frameMs = all[1] / 100, made: Recorded[] = [];
  let head = 2, next = 2 + many * 3;
  for (let k = 0; k < many; k++, head += 3) {
    const [kind, count, knocks] = all.subarray(head, head + 3), frames = all.subarray(next, next += count * STICKS * 7), hits: Hit[] = [];
    for (let i = 0; i < knocks; i++, next += 6) { const [ms, stick, mate, power, x, z] = all.subarray(next, next + 6); hits.push({ at: ms, stick, mate, power: Math.min(1, power / 160), x: x / PLACE, z: z / PLACE }); }
    const flat = Array.from({ length: STICKS }, (_, i) => { const end = (count - 1) * STICKS * 7 + i * 7 + 3; return up.set(0, 1, 0).applyQuaternion(from.set(frames[end], frames[end + 1], frames[end + 2], frames[end + 3]).normalize()).y > 0; });
    made.push({ kind, count, frames, hits, length: (count - 1) * frameMs, flat });
  }
  return made;
}
let loading: Promise<Recorded[]> | null = null;
/** They are fetched once for the page. Without them the sticks are simply turned to their result. */
export function loadThrows() {
  loading ??= fetch("/yutnori/throws.bin").then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer(); }).then(readThrows);
  loading.catch(() => { loading = null; });
  return loading;
}

/** A recorded throw as it is played: perhaps mirrored, and with the body that each of the four sticks takes. */
export type Cast = { play: Recorded; mirror: boolean; body: number[] };
const mixed = (seed: number) => { let now = (seed * 48271 + 11) % 2147483647 || 7; return () => (now = now * 16807 % 2147483647) / 2147483647; };
/**
 * Chooses the throw that ends as the server said. Everyone at the table chooses the same one, because it only depends on the match.
 * Of several it takes the one whose sticks stay furthest from the pieces on the board.
 */
export function chooseThrow(all: readonly Recorded[], sticks: readonly boolean[], fallen: boolean, seed: number, busy: readonly number[]): Cast | null {
  const kind = sticks.filter(Boolean).length + (fallen ? 5 : 0);
  const fits = all.filter((one) => one.kind === kind), random = mixed(seed);
  if (!fits.length) return null;
  const spots = busy.filter((spot) => spot >= 0 && spot < 99).map(spotAt);
  const ranked = fits.flatMap((play) => [false, true].map((mirror) => {
    let near = 0;
    for (const [x, z] of spots) for (let i = 0; i < STICKS; i++) {
      const last = poseOf({ play, mirror, body: [0, 1, 2, 3] }, i, play.length, at, turned), away = Math.hypot(last.x - x, last.z - z - MIDDLE);
      near += Math.max(0, 1.25 - away) * 2;
      for (let f = 0; f < play.count; f += 5) { const k = (f * STICKS + i) * 7; if (play.frames[k + 1] < 0.55 * PLACE) near += Math.max(0, 0.9 - Math.hypot((mirror ? -1 : 1) * play.frames[k] / PLACE - x, play.frames[k + 2] / PLACE - z - MIDDLE)) * 0.25; }
    }
    return { play, mirror, score: near + random() * (spots.length ? 0.5 : 1) };
  })).sort((a, b) => a.score - b.score);
  const { play, mirror } = ranked[0], body: number[] = [], free = [0, 1, 2, 3];
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  for (let i = 0; i < STICKS; i++) { const k = free.findIndex((one) => play.flat[one] === sticks[i]); if (k < 0) return null; body.push(...free.splice(k, 1)); }
  return { play, mirror, body };
}
/** Where one stick is at a moment of the flight, in milliseconds of the recording. The last bit of leaning goes away while it comes to rest. */
export function poseOf({ play, mirror, body }: Cast, stick: number, ms: number, place: THREE.Vector3, turn: THREE.Quaternion) {
  const along = Math.min(play.count - 1, Math.max(0, ms / play.length * (play.count - 1))), first = Math.floor(along), next = Math.min(play.count - 1, first + 1), part = along - first, { frames } = play;
  const a = (first * STICKS + body[stick]) * 7, b = (next * STICKS + body[stick]) * 7;
  place.set(frames[a], frames[a + 1], frames[a + 2]).lerp(other.set(frames[b], frames[b + 1], frames[b + 2]), part).divideScalar(PLACE);
  from.set(frames[a + 3], frames[a + 4], frames[a + 5], frames[a + 6]); to.set(frames[b + 3], frames[b + 4], frames[b + 5], frames[b + 6]);
  turn.copy(from.normalize()).slerp(to.normalize(), part);
  if (mirror) { place.x *= -1; turn.set(turn.x, -turn.y, -turn.z, turn.w); }
  return place;
}
export const hitAt = (cast: Cast, hit: Hit) => ({ x: cast.mirror ? -hit.x : hit.x, z: hit.z });
/** Which of the four sticks a body of the recording has become. */
export const stickOf = (cast: Cast, body: number) => cast.body.indexOf(body);
