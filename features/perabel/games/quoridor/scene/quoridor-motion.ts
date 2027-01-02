import { moveTiming, undoTiming, wallTiming } from "@/features/perabel/games/quoridor/quoridor-config";
import type { Way } from "@/features/perabel/games/quoridor/quoridor-state";
import { clamp, easeOut, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** Where something is, how it leans and how large it is. The height is that of its foot. */
export type Pose = { x: number; y: number; z: number; leanX: number; leanZ: number; yaw: number; scale: number };
type Spot = { x: number; z: number };
export const rest = (x: number, y: number, z: number, yaw = 0, scale = 1): Pose => ({ x, y, z, leanX: 0, leanZ: 0, yaw, scale });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Falls back a little after it has touched down, twice and ever lower. */
const rebound = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) ** 2);
/** The shortest way round for something that looks the same after half a turn. */
export const halfTurn = (from: number, to: number) => { const gap = ((to - from) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2; return from + gap; };

/** A pawn on its way at this moment of its move. `slow` stretches the last move of a match. */
export function pawnFlight(pose: Pose, way: Way, from: Spot, to: Spot, over: Spot | null, cell: number, t: number, slow = 1) {
  const { lift, land, rest: still, high, lean } = moveTiming[way], now = t / slow, dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz) || 1, wx = dx / far, wz = dz / far;
  const up = smooth(part(now, 0, lift)), u = part(now, lift, land), after = part(now, land, still), back = way === "jump" ? -1 : 0.55;
  const along = smooth(u) * 0.55 + u * 0.45;
  let x = mix(from.x, to.x, along), z = mix(from.z, to.z, along), tilt = lean * (now < lift ? back * up : mix(back, 1, smooth(part(u, 0, 0.3))) * (1 - smooth(part(u, 0.55, 1)))) - lean * 0.3 * rebound(after);
  if (way === "jump") { const draw = 0.05 * cell * up * (1 - smooth(part(u, 0, 0.35))); x -= wx * draw; z -= wz * draw; }
  if (way === "diagonal" && over) {
    // A curve that bends round the shoulder of the other pawn, on its open side.
    const cx = (from.x + to.x) / 2 + (over.x - (from.x + to.x) / 2) * 0.3, cz = (from.z + to.z) / 2 + (over.z - (from.z + to.z) / 2) * 0.3, a = (1 - along) ** 2, b = 2 * along * (1 - along), c = along ** 2;
    x = a * from.x + b * cx + c * to.x; z = a * from.z + b * cz + c * to.z;
    const side = Math.sign((over.x - from.x) * dz - (over.z - from.z) * dx);
    pose.yaw = side * Math.PI / 2 * smooth(u); tilt *= 1.1;
  } else pose.yaw = 0;
  const ready = 0.045 * cell * up;
  pose.x = x; pose.z = z;
  pose.y = now < land ? ready * (1 - u) + high * cell * 4 * u * (1 - u) : (way === "jump" ? 0.045 : 0.026) * cell * rebound(after);
  pose.leanX = wz * tilt; pose.leanZ = -wx * tilt;
  return pose;
}

/** How much longer a wall is under way than usual, and the moments of its show for this way. */
export function wallMoments(from: Spot, to: Spot, slow = 1) {
  const more = wallTiming.far * clamp((Math.hypot(to.x - from.x, to.z - from.z) - 4) / 7), at = (ms: number, share: number) => (ms + more * share) * slow;
  return { lift: wallTiming.lift * slow, carry: at(wallTiming.carry, 1), sink: at(wallTiming.sink, 1), settle: at(wallTiming.settle, 1), light: at(wallTiming.light, 1) };
}
/** A wall from its slot in the rail to its groove. */
export function wallFlight(pose: Pose, from: Pose, to: Pose, t: number, moments: ReturnType<typeof wallMoments>) {
  const { lift, carry, sink, settle } = moments, up = easeOut(part(t, 0, lift), 2), u = part(t, lift, carry), down = part(t, carry, sink), yaw = halfTurn(from.yaw, to.yaw), HOVER = 0.4;
  const along = smooth(u), raised = from.y + 0.6 * up, wx = to.x - from.x, wz = to.z - from.z, far = Math.hypot(wx, wz) || 1;
  // It arrives a hair beside the groove and is guided into it.
  const off = 0.055 * (1 - smooth(part(down, 0, 0.45)));
  pose.x = mix(from.x, to.x + wx / far * off, along); pose.z = mix(from.z, to.z + wz / far * off, along);
  if (t < lift) pose.y = raised;
  else if (t < carry) pose.y = mix(raised, HOVER, along) + wallTiming.high * 4 * u * (1 - u) * 0.82;
  else pose.y = mix(HOVER, to.y, down * down * (0.35 + 0.65 * down)) + 0.026 * rebound(part(t, sink, settle));
  pose.yaw = mix(from.yaw, yaw, smooth(part(t, lift * 0.8, carry))) + 0.05 * Math.sin(Math.PI * part(t, carry - 20, carry + 90));
  pose.scale = mix(from.scale, to.scale, smooth(u));
  const sway = 0.16 * Math.sin(Math.PI * u) * (1 - 0.4 * u);
  pose.leanX = wz / far * sway + 0.05 * up * (1 - u); pose.leanZ = -wx / far * sway;
  return pose;
}
/** The same wall on its way back, when a move has been taken back. */
export function wallReturn(pose: Pose, from: Pose, to: Pose, t: number) {
  const u = part(t, 0, undoTiming.wall), out = easeOut(part(u, 0, 0.28), 2), along = smooth(part(u, 0.2, 0.84)), down = smooth(part(u, 0.8, 1)), yaw = halfTurn(from.yaw, to.yaw);
  pose.x = mix(from.x, to.x, along); pose.z = mix(from.z, to.z, along); pose.yaw = mix(from.yaw, yaw, along); pose.scale = mix(from.scale, to.scale, along);
  pose.y = mix(mix(from.y, 0.62, out), to.y + 0.3, along) + 0.62 * Math.sin(Math.PI * along) - 0.3 * down * along;
  pose.leanX = pose.leanZ = 0;
  return pose;
}
/** A pawn that goes back the way it came. */
export function pawnReturn(pose: Pose, from: Spot, to: Spot, high: number, cell: number, t: number) {
  const u = part(t, 0, undoTiming.pawn), along = smooth(u);
  pose.x = mix(from.x, to.x, along); pose.z = mix(from.z, to.z, along); pose.y = high * cell * 4 * along * (1 - along); pose.leanX = pose.leanZ = pose.yaw = 0;
  return pose;
}
