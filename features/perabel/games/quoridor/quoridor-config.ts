import { SEAT_COLORS } from "@/features/perabel/shared/game-catalog";

/** How much is shown: everything, without what only decorates, or hardly more than the moves themselves. */
export const shows = ["basic", "simple", "fancy"] as const;
export type Shows = (typeof shows)[number];
/** What each step leaves of the small things that fly, and of the light. */
export const showShare: Record<Shows, { dots: number; lights: number }> = { basic: { dots: 0.25, lights: 0.35 }, simple: { dots: 0.6, lights: 0.8 }, fancy: { dots: 1, lights: 1 } };

/** The colours of the seats as a coat of lacquer on wood: the same hues, a little deeper. */
export const coats = ["#a93420", "#275b94", "#cf9322", "#2f7549"];
export const seatTone = (seat: number) => SEAT_COLORS[seat % SEAT_COLORS.length];
export const GOLD = 0xe2b155;

/** Every moment of every show, in milliseconds. Nothing else in the game knows one. */
export const moveTiming = {
  /** A step to the next cell. */
  step: { lift: 60, land: 232, rest: 320, high: 0.21, lean: 0.055 },
  /** Over another pawn. */
  jump: { lift: 95, land: 395, rest: 500, high: 1.34, lean: 0.075 },
  /** Past the shoulder of another pawn. */
  diagonal: { lift: 75, land: 330, rest: 420, high: 0.6, lean: 0.065 },
} as const;
export const wallTiming = { lift: 105, carry: 315, sink: 462, settle: 515, light: 720, /** Longer ways may take so much more. */ far: 70, high: 1.5 } as const;
export const previewTiming = { come: 130, turn: 200, refuse: 320, raise: 180, high: 0.13 } as const;
export const undoTiming = { pawn: 320, wall: 390 } as const;
export const openTiming = { sweep: 650, pawns: 300, pawnApart: 80, pawnFall: 260, walls: 550, wallsEnd: 1100, first: 1100, end: 1550 } as const;
export const turnTiming = { breath: 2800, fade: 320, /** After so long without input the ring rests, and a phone may too. */ tires: 40_000 } as const;
export const winTiming = { slow: 1.28, line: 450, apart: 65, air: 1050, rise: 1180, fall: 1750, plate: 2050, shown: 2450, fade: 3000, end: 3250 } as const;
export const calmEndTiming = { lift: 150, plate: 500, shown: 850, end: 2100 } as const;

/** How many small things a show may use on a strong device. Others get a share of it. */
export const counts = { move: [3, 6], jump: [6, 10], wall: [5, 12], lastWall: [8, 14], dust: [30, 60], flecks: [12, 24] } as const;
