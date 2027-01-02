/**
 * Everything of the chess shows that is a matter of taste stands here: times, heights, amounts and light. All times are in milliseconds.
 * A show follows a move that the server has confirmed. None of them holds the next move back or takes time from a player.
 */
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";

/** How long each kind is on its way: for the shortest and for the longest way it can go. `lift` is how high it is carried, in squares. */
export const moveTiming: Record<Kind, { short: number; long: number; /** The way at which the longest time is reached. */ reach: number; lift: number }> = {
  p: { short: 150, long: 200, reach: 2, lift: 0.13 },
  n: { short: 290, long: 290, reach: 2.3, lift: 1.28 },
  b: { short: 180, long: 280, reach: 8, lift: 0.1 },
  r: { short: 200, long: 300, reach: 7, lift: 0.055 },
  q: { short: 200, long: 310, reach: 8, lift: 0.12 },
  k: { short: 240, long: 280, reach: 1.5, lift: 0.3 },
};
export function moveMs(kind: Kind, way: number) {
  const { short, long, reach } = moveTiming[kind];
  return Math.round(short + (long - short) * Math.min(1, Math.max(0, (way - 1) / Math.max(0.5, reach - 1))));
}
/** What a capture looks like, by the one who takes: how long the other one needs to go, how many chips fly and how long the blow is held. */
export const captureTiming: Record<Kind, { leave: number; chips: number; hold: number; gold: number }> = {
  p: { leave: 210, chips: 5, hold: 18, gold: 0 },
  n: { leave: 260, chips: 9, hold: 30, gold: 0 },
  b: { leave: 260, chips: 8, hold: 24, gold: 0 },
  r: { leave: 300, chips: 12, hold: 42, gold: 0 },
  q: { leave: 410, chips: 13, hold: 48, gold: 8 },
  k: { leave: 300, chips: 8, hold: 40, gold: 3 },
};
export const selectTiming = { lift: 120, scale: 1.045, height: 0.17 };
export const castleTiming = { king: 290, rookAfter: 85, rook: 300, link: 430 };
export const passingTiming = { mark: 90, leave: 330, chips: 5 };
export const promotionTiming: Record<"q" | "r" | "b" | "n", { length: number; motes: number }> = { q: { length: 880, motes: 42 }, r: { length: 780, motes: 34 }, b: { length: 740, motes: 32 }, n: { length: 760, motes: 32 } };
/** The parts of a promotion, as shares of its length. */
export const promotionParts = { gone: 0.42, come: 0.3, land: 0.82 };
export const checkTiming = { length: 520, line: 220, calm: 900, fade: 200 };
/** From the last landing to the result. The board tells it in this order: the landing, the fall of the king, the light, the result. */
export const mateTiming = { dim: 250, fall: 250, glow: 700, sound: 1150, result: 2200, rise: 2350 };
/** How long the board is seen before the result covers it. */
export const resultAfter: Record<ChessEnding, number> = { mate: 2350, king: 2350, draw: 1500, resign: 1500, timeout: 1100 };
export const turnTiming = { after: 420 };
export const undoTiming = { back: 260 };
/** The clock of a turn: from when its colour changes, when a soft tick begins and when the sign grows stronger. */
export const clockTiming = { amber: 30, tick: 10, last: 5 };

/** How much of all particles each level shows. */
export const particleShare = { high: 1, medium: 0.55, low: 0.25 } as const;
/** How fast the men go. */
export const speeds = { calm: 1.35, usual: 1, quick: 0.7 } as const;
export type Speed = keyof typeof speeds;

export type ChessEnding = "mate" | "king" | "draw" | "resign" | "timeout";
/** Why a match is over. The server says it in words; nothing is decided here. */
export function chessEnding(game: { phase: string; winnerId: string | null; result: string }): ChessEnding | null {
  if (game.phase !== "finished") return null;
  if (!game.winnerId) return "draw";
  if (game.result.startsWith("체크메이트")) return "mate";
  if (game.result.startsWith("킹")) return "king";
  return game.result.includes("시간 초과") ? "timeout" : "resign";
}

/** What one move did. */
export type Deed = {
  from: number; to: number; /** The man as it left, and as it arrived. */ code: string; became: string;
  /** Who was taken and where it stood. A pawn taken in passing stands beside the square that is reached. */
  taken: { at: number; code: string } | null; passing: boolean;
  /** The way of the rook in castling. */
  rook: { from: number; to: number; code: string } | null;
};
type Position = { board: readonly string[]; moves: number; last?: number; from?: number };
/** Reads a single move from two positions, or null when the board changed in any other way, as after coming back to the page. */
export function readDeed(before: Position, next: Position): Deed | null {
  const { from, last: to } = next, was = before.board, now = next.board;
  if (next.moves !== before.moves + 1 || from === undefined || to === undefined || !was[from] || !now[to] || now[from]) return null;
  const code = was[from], rest = was.flatMap((each, i) => (each && !now[i] && i !== from ? [i] : []));
  const deed: Deed = { from, to, code, became: now[to], taken: was[to] ? { at: to, code: was[to] } : null, passing: false, rook: null };
  for (const i of rest) {
    const corner = code.toLowerCase() === "k" && was[i].toLowerCase() === "r" ? now.findIndex((each, k) => k !== to && each === was[i] && !was[k]) : -1;
    if (corner >= 0) deed.rook = { from: i, to: corner, code: was[i] };
    else if (code.toLowerCase() === "p" && !deed.taken) { deed.taken = { at: i, code: was[i] }; deed.passing = true; }
    else return null;
  }
  return deed;
}
/** How men find back after moves were taken back: who goes where, who comes again and who was not there. */
export function readReturn(was: readonly string[], now: readonly string[]) {
  const gone = was.flatMap((code, i) => (code && now[i] !== code ? [i] : [])), come = now.flatMap((code, i) => (code && was[i] !== code ? [i] : []));
  const slides: { from: number; to: number; code: string }[] = [], far = (a: number, b: number) => Math.hypot(a % 8 - b % 8, Math.floor(a / 8) - Math.floor(b / 8));
  for (const to of [...come]) {
    const [from] = gone.filter((i) => was[i] === now[to]).sort((a, b) => far(a, to) - far(b, to));
    if (from === undefined) continue;
    slides.push({ from, to, code: now[to] }); gone.splice(gone.indexOf(from), 1); come.splice(come.indexOf(to), 1);
  }
  return { slides, gone, come };
}

/**
 * How a king falls: the angle for every hundredth of a second, from the push to the last small bounce. It turns about the edge of its foot,
 * slowly at first and then faster, as anything does that loses its balance. `until` is the angle at which its crown meets something.
 */
export function fall(until: number, push = 1.5, weight = 30): number[] {
  const angles = [0]; let angle = 0, speed = push, bounces = 0;
  for (let i = 0; i < 400 && bounces < 4; i++) {
    speed += weight * Math.sin(Math.max(0.03, angle)) * 0.01 * (angle > until - 0.001 && bounces ? 0 : 1);
    if (bounces) speed += weight * 0.01 * 0.4;
    angle += speed * 0.01;
    if (angle >= until) { angle = until; speed *= bounces ? -0.2 : -0.17; bounces++; }
    angles.push(angle);
  }
  angles.push(until);
  return angles;
}
/** When the crown meets the board for the first time, in milliseconds. */
export const fallMs = (angles: number[]) => angles.findIndex((angle) => angle >= angles.at(-1)!) * 10;
/** The way a king falls: to a side on which there is room, if possible away from who attacks it. */
export function fallWay(board: readonly string[], king: number, shown: (i: number) => number, away: { x: number; z: number }) {
  const at = shown(king), x = at % 8, z = Math.floor(at / 8), taken = new Set(board.flatMap((code, i) => (code && i !== king ? [shown(i)] : [])));
  let best = { x: 1, z: 0, free: -1 }, most = -Infinity;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const long = Math.hypot(dx, dz), inside = (k: number) => x + dx * k >= 0 && x + dx * k < 8 && z + dz * k >= 0 && z + dz * k < 8, full = (k: number) => inside(k) && taken.has((z + dz * k) * 8 + x + dx * k);
    const free = full(1) ? 0 : full(2) && long < 1.2 ? 1 : 2, worth = free * 10 + (dx * away.x + dz * away.z) / long - (inside(1) ? 0 : 3) - (long > 1.2 ? 0.4 : 0) + dx * 0.05;
    if (worth > most) { most = worth; best = { x: dx / long, z: dz / long, free }; }
  }
  return best;
}

/** When the parts of one move happen, counted from the moment its state arrived. The page waits for the result by the same plan as the board. */
export function planOf(deed: Deed | null, speed = 1) {
  if (!deed) return { land: 0, settled: 0, leave: 0, promoted: 0, check: 60, end: 120 };
  const kind = deed.code.toLowerCase() as Kind, way = Math.hypot(deed.from % 8 - deed.to % 8, Math.floor(deed.from / 8) - Math.floor(deed.to / 8));
  const land = Math.round((deed.rook ? castleTiming.king : moveMs(kind, way)) * speed), { leave, hold } = captureTiming[kind];
  const settled = land + (deed.rook ? castleTiming.link + 20 - castleTiming.king : deed.passing ? passingTiming.leave * 0.45 : deed.taken ? hold + 90 : 30);
  const change = deed.became.toLowerCase(), promoted = deed.became !== deed.code && change in promotionTiming ? promotionTiming[change as keyof typeof promotionTiming].length : 0;
  const check = settled + (promoted || (deed.taken ? 70 : 30));
  return { land, settled, leave: deed.passing ? passingTiming.leave : deed.taken ? leave : 0, promoted, check, end: check + 40 };
}
