/** Every number with which the shows of Janggi can be tuned. Times are milliseconds, lengths are cells of the board. */

export type PieceKind = "k" | "r" | "c" | "n" | "e" | "a" | "p";
export type Feel = {
  /** How long the piece is on its way, for the shortest and the longest way it can go. */
  move: [number, number];
  /** The same from the first movement to the moment at which it stands where another piece stood. */
  take: [number, number];
  /** How high it is carried, and how high it jumps back once it has landed. */
  high: number; bounce: number;
  /** How heavy the blow is, from 0 to 1. It sets the dust, the wave and how long everything holds its breath. */
  weight: number;
  /** Dust under an ordinary landing, and what flies when it captures. */
  dust: number; burst: number;
  /** How long nothing moves when it hits. */
  stop: number;
};
export const feels: Record<PieceKind, Feel> = {
  r: { move: [310, 440], take: [360, 470], high: 0.07, bounce: 0.035, weight: 0.85, dust: 14, burst: 60, stop: 48 },
  c: { move: [420, 540], take: [500, 620], high: 1.15, bounce: 0.05, weight: 0.9, dust: 12, burst: 64, stop: 46 },
  n: { move: [340, 420], take: [360, 440], high: 0.42, bounce: 0.06, weight: 0.55, dust: 9, burst: 38, stop: 34 },
  e: { move: [420, 510], take: [430, 520], high: 0.24, bounce: 0.02, weight: 0.72, dust: 16, burst: 46, stop: 44 },
  a: { move: [240, 290], take: [290, 340], high: 0.14, bounce: 0.045, weight: 0.45, dust: 7, burst: 34, stop: 32 },
  p: { move: [230, 290], take: [270, 320], high: 0.12, bounce: 0.055, weight: 0.34, dust: 6, burst: 26, stop: 30 },
  k: { move: [430, 540], take: [520, 620], high: 0.16, bounce: 0.018, weight: 0.8, dust: 12, burst: 56, stop: 50 },
};
/** Ways at least this long take the longest time. Nothing ever takes longer. */
export const FAR = 7;
/** What a captured piece goes through after the blow: it is pushed, lifted and laid beside the board. */
export const takenTiming = { push: 110, lift: 430, pushed: 0.42, high: 1.5 };
/** A landing springs back once within this time, and everything that flew has settled after it. */
export const landTiming = { bounce: 120, dust: 420 };
/** A piece that is picked up, and how the places it can go to appear one after the other. */
export const pickTiming = { lift: 95, settle: 230, drop: 130, hint: 110, wave: 26, high: 0.15, held: 0.085, scale: 1.045 };

/** An attacked king. The times begin when the attacker has landed. */
export const checkTiming = { dim: 120, path: 130, reach: 400, word: 400, hold: 850, end: 1400, dark: 0.11 };
/** The attack is over. */
export const freeTiming = { shrink: 260, end: 540 };
/** The end of a decided match, from the landing of the last move on. */
export const mateTiming = { tense: 0, hit: 500, stop: 80, break: 950, fallen: 2000, spread: 1900, word: 2100, calm: 3500, result: 3600, end: 4500 };
/** Ends that nobody fought for. */
export const calmTiming = { resign: 1900, timeout: 1900, draw: 2300 };
export const startTiming = { board: 260, rows: 1180, drop: 330, swap: 520, word: 200, end: 1500 };
export const undoTiming = { one: 420, back: 380 };

/** How much of every show a player gets to see. */
export const shows = ["basic", "simple", "fancy"] as const;
export type Shows = (typeof shows)[number];
export const showShare: Record<Shows, { dots: number; signs: number; lights: number }> = {
  basic: { dots: 0.35, signs: 0.7, lights: 0.55 },
  simple: { dots: 0.7, signs: 0.9, lights: 0.8 },
  fancy: { dots: 1.25, signs: 1, lights: 1 },
};
/** Everything that is not a landing goes this much faster in a fast match. */
export const FAST = 0.62;
/** What flies at most at the same time, on a computer and on a phone. */
export const budget = { wide: 360, small: 160 };

/** The colours of the two sides and of what both share. Cho goes first. */
export const sideTones = [
  { ink: 0x06382f, glow: 0x3f9d86, pale: 0x8fd0bd },
  { ink: 0x7c150f, glow: 0xc8503c, pale: 0xeaa08c },
] as const;
export const GOLD = 0xe7b65a;

/** How much one kind of piece is worth in a show. Taking a chariot or a cannon is heard and seen more than taking a soldier. */
export const rankOf = (code: string): 0 | 1 | 2 => { const kind = code.toLowerCase(); return kind === "r" || kind === "c" || kind === "k" ? 2 : kind === "p" ? 0 : 1; };
export const kindOf = (code: string) => code.toLowerCase() as PieceKind;
export const sideOf = (code: string): 0 | 1 => (code === code.toUpperCase() ? 0 : 1);

/** How long a piece of this kind needs for a way of so many cells. */
export function timeFor(kind: PieceKind, cells: number, takes: boolean) {
  const [low, high] = feels[kind][takes ? "take" : "move"];
  return low + (high - low) * Math.min(1, Math.max(0, (cells - 1) / (FAR - 1)));
}
