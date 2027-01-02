import type { Dir, Goal, Wall } from "@/features/perabel/games/quoridor/quoridor-state";

/** The square of cells. The grooves between them are a fifth as wide as a cell. */
const SIDE = 8.9, GROOVE = 0.2;
/** Blocks stand this high over the floor of the grooves. The playing surface is the level 0. */
export const BLOCK = 0.17, THICK = 0.62;
/** The frame: where it begins, how wide it is, and how high it rises above the blocks. */
export const INNER = SIDE / 2 + 0.085, FRAME = 0.47, RIM = 0.055, OUTER = INNER + FRAME;
/** The rail in front of each player, which holds their name and their walls. */
const RAIL = { d: 1.02, gap: 0.09, top: -0.1 };
export const TILT = 0.44;

export type Rail = { seat: number; near: boolean; x: number; z: number; w: number; d: number; top: number; plate: { x: number; w: number; d: number }; rack: { x: number; w: number }; /** Where each wall stands, the one that is taken first being the last. */ slots: { x: number; z: number }[]; scale: number };
export type Spot = { x: number; z: number };

/** Where everything lies for one viewer, whose goal is always on the far side. `starts` tells how many walls each seat had at first. */
export function quoridorLayout(size: number, goals: readonly Goal[], starts: readonly number[], home: number) {
  const goal = goals[home];
  const cell = SIDE / (size + (size - 1) * GROOVE), groove = cell * GROOVE, step = cell + groove, half = (size - 1) / 2, k = Math.min(1.16, Math.max(0.86, cell / 0.84));
  const spin = (x: number, z: number): Spot => goal === "top" ? { x, z } : goal === "bottom" ? { x: -x, z: -z } : goal === "right" ? { x: z, z: -x } : { x: -z, z: x };
  const back = (x: number, z: number): Spot => goal === "top" ? { x, z } : goal === "bottom" ? { x: -x, z: -z } : goal === "right" ? { x: -z, z: x } : { x: z, z: -x };
  const sideways = goal === "left" || goal === "right", place = (x: number, y: number) => spin((x - half) * step, (y - half) * step);
  const wall = { long: cell * 2 + groove, thin: groove * 0.9, high: 0.64 * k, deep: BLOCK - 0.025 };
  const count = starts.length, four = count > 2, first: number[] = [];
  starts.reduce((sum, n) => { first.push(sum); return sum + n; }, 0);
  const rails = starts.map((many, seat): Rail => {
    const rel = (seat - home + count) % count, near = rel === 0 || rel === 3, w = four ? OUTER - 0.05 : OUTER * 2, x = four ? (rel < 2 ? -1 : 1) * (w / 2 + 0.05) : 0, z = (near ? 1 : -1) * (OUTER + RAIL.gap + RAIL.d / 2);
    const plateWide = four ? 2.52 : 4.5, room = w - plateWide - 0.34, deep = RAIL.d - 0.16;
    // As many columns as leave the walls largest. They never grow beyond their real size.
    let best = { columns: 1, rows: Math.max(1, many), scale: 0 };
    for (let columns = 1; columns <= 4; columns++) { const rows = Math.max(1, Math.ceil(many / columns)), scale = Math.min(1, room / (columns * (wall.long + 0.12)), deep / (rows * wall.thin * 1.34)); if (scale > best.scale + 0.01) best = { columns, rows, scale }; }
    const { columns, rows, scale } = best, across = Math.min(room / columns, wall.long * scale + 0.16), down = Math.min(deep / rows, wall.thin * scale * 2), rackWide = across * columns, rackX = x + w / 2 - 0.1 - Math.max(rackWide, room) / 2;
    const slots = Array.from({ length: many }, (_, i) => ({ x: rackX + (Math.floor(i / rows) - (columns - 1) / 2) * across, z: z + (i % rows - (rows - 1) / 2) * down }));
    return { seat, near, x, z, w, d: RAIL.d, top: RAIL.top, plate: { x: x - w / 2 + 0.1 + plateWide / 2, w: plateWide, d: RAIL.d - 0.2 }, rack: { x: rackX, w: Math.max(rackWide, room) }, slots, scale };
  });
  return {
    size, cell, groove, step, k, wall, rails, count, home, goal, goals, total: starts.reduce((sum, n) => sum + n, 0), starts, place,
    /** The middle of a cell, and of a crossing between four of them. */
    at: (index: number) => place(index % size, Math.floor(index / size)),
    cross: (x: number, y: number) => place(x + 0.5, y + 0.5),
    /** How far a wall is turned from left and right on the table. */
    yaw: (dir: Dir) => ((dir === "h") !== sideways ? 0 : Math.PI / 2),
    /** Where a side of the board lies for this viewer: a way of length 1. */
    side: (to: Goal) => { const { x, z } = to === "top" ? spin(0, -1) : to === "bottom" ? spin(0, 1) : to === "left" ? spin(-1, 0) : spin(1, 0); return { x: x || 0, z: z || 0 }; },
    /** Each wall keeps one number for the whole match: it stands in this slot of its owner until it is built. */
    wallId: (seat: number, slot: number) => first[seat] + slot,
    ownerOf(id: number) { let seat = count - 1; while (first[seat] > id) seat--; return { seat, slot: id - first[seat] }; },
    /** The numbers of the walls that stand on the board, in the order in which they were built. */
    built(walls: readonly Wall[]) { const used = starts.map(() => 0); return walls.map(({ seat }) => first[seat] + starts[seat] - 1 - used[seat]++); },
    /** The cell under a place on the table, as the server counts them, and how far its middle is away. */
    cellAt(x: number, z: number) { const at = back(x, z), cx = Math.round(at.x / step + half), cy = Math.round(at.z / step + half); return cx < 0 || cy < 0 || cx >= size || cy >= size ? null : { index: cy * size + cx, far: Math.hypot(at.x - (cx - half) * step, at.z - (cy - half) * step) }; },
    /** The crossings around a place, the nearest first. */
    crossingsAt(x: number, z: number) {
      const at = back(x, z), fx = at.x / step + half - 0.5, fy = at.z / step + half - 0.5, all: { x: number; y: number; far: number }[] = [];
      for (const cx of [Math.floor(fx), Math.ceil(fx)]) for (const cy of [Math.floor(fy), Math.ceil(fy)]) if (cx >= 0 && cy >= 0 && cx < size - 1 && cy < size - 1 && !all.some((one) => one.x === cx && one.y === cy)) all.push({ x: cx, y: cy, far: Math.hypot(fx - cx, fy - cy) * step });
      return all.sort((a, b) => a.far - b.far);
    },
    /** From -1 at the left to 1 at the right. */
    pan: (x: number) => Math.min(1, Math.max(-1, x / OUTER)),
    /** One step on the board as an arrow key means it. */
    stride: (x: number, z: number) => back(x, z),
  };
}
export type QuoridorLayout = ReturnType<typeof quoridorLayout>;
export const DEEP = (OUTER + RAIL.gap + RAIL.d) * 2 + 0.06, ACROSS = OUTER * 2;
