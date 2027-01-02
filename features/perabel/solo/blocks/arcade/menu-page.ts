import { ROWS } from "@/features/perabel/solo/blocks/block-engine";

/** Small pictures for the plates, drawn with one line on a field of 24. */
export const signs = {
  play: "M7 3l14 9-14 9z", marathon: "M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8", sprint: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
  arcade: "M6 11L10 11M8 9L8 13M15 12L15.01 12M18 10L18.01 10M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z",
  sea: "M2 12q2.5 2 5 0t5 0 5 0 5 0M2 19q2.5 2 5 0t5 0 5 0 5 0M2 5q2.5 2 5 0t5 0 5 0 5 0",
  dojo: "M13 19l6-6M14.5 17.5 3.586 6.586A2 2 0 013 5.172V3h2.172a2 2 0 011.414.586L17.5 14.5M14.828 6.172l2.586-2.586A2 2 0 0118.828 3H21v2.172a2 2 0 01-.586 1.414l-2.586 2.586M16 16l4 4M19 21l2-2M5 14l4 4M5 21l-2-2M7.5 16.5 4 20",
  space: "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05",
  retro: "M21 17a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2ZM6 15v-2M12 15V9M9 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
  cafe: "M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2",
  deep: "M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6ZM18 12v.5M16 17.93a9.77 9.77 0 0 1 0-11.86M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4M16.01 17.93l-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98",
  lodge: "M10 20l-1.25-2.5L6 18M10 4 8.75 6.5 6 6M14 20l1.25-2.5L18 18M14 4l1.25 2.5L18 6M17 21l-3-6h-4M17 3l-3 6 1.5 3M2 12h6.5L10 9M20 10l-1.5 2 1.5 2M22 12h-6.5L14 15M4 10l1.5 2L4 14M7 21l3-6-1.5-3M7 3l3 6h4",
  settings: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
  theme: "M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM13 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0",
  view: "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16ZM3.3 7l8.7 5 8.7-5M12 22V12",
  keys: "M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01M2 4h20v16h-20z",
  sound: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298zM16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728",
  back: "M12 19l-7-7 7-7M19 12H5",
  guide: "M12 7v14M16 12h2M16 8h2M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3zM6 8h2M6 12h2",
  ranking: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3",
  leave: "M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4",
  again: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5",
  dig: "M14 13l-8.381 8.38a1 1 0 0 1-3.001-3L11 9.999M15.973 4.027A13 13 0 0 0 5.902 2.373c-1.398.342-1.092 2.158.277 2.601a19.9 19.9 0 0 1 5.822 3.024M16.001 11.999a19.9 19.9 0 0 1 3.024 5.824c.444 1.369 2.26 1.676 2.603.278A13 13 0 0 0 20 8.069M18.352 3.352a1.205 1.205 0 0 0-1.704 0l-5.296 5.296a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l5.296-5.296a1.205 1.205 0 0 0 0-1.704z",
  blitz: "M10 2L14 2M12 14L15 11M4 14a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
  effects: "M10 15.5A2 2 0 0 0 8.5 14l-6.1-1.6a.5.5 0 0 1 0-1L8.5 10A2 2 0 0 0 10 8.5l1.6-6.1a.5.5 0 0 1 1 0L14 8.5A2 2 0 0 0 15.5 10l6.1 1.6a.5.5 0 0 1 0 1L15.5 14a2 2 0 0 0-1.5 1.5l-1.6 6.1a.5.5 0 0 1-1 0zM20 3v4M22 5h-4M4 17v2M5 18H3",
  menu: "M4 5h16M4 12h16M4 19h16",
};
export type Sign = keyof typeof signs;
/** One plate of the menu: it is pressed, or its knob is pushed along a groove. */
export type Item = {
  name: string;
  note?: string;
  sign?: Sign;
  /** The address of a picture that fills the plate. */
  picture?: string;
  tone: string;
  /** Its height in cells when there is room. */
  tall: number;
  /** So many of its kind stand side by side. */
  of?: number;
  /** The choice that holds now. */
  on?: boolean;
  /** A line of the ranks: the place, whose it is and what was made. */
  place?: number;
  slide?: { value: number; min: number; max: number; step: number; /** Hears where the knob is, and whether it was let go. */ to: (value: number, done: boolean) => void };
  press?: () => void;
};
/** What the screen of the machine offers before a game, after it, and while it rests. */
export type Menu = {
  /** Another page turns all plates over. */
  page: string;
  title: string;
  /** The mode that was played, and a line of praise. */
  label: string;
  praise: string;
  /** The name of the game itself stands over the first page instead of a title. */
  logo?: boolean;
  /** What a game was worth, in large numbers. */
  result?: [name: string, value: string];
  stats: [name: string, value: string][];
  items: Item[];
  /** The item that is chosen now, or -1. */
  active: number;
};
/** What is pressed to open the menu, instead of the number of a plate. */
export const KEY = -2;

export const WIDE = 9.1, GAP = .32;
const EDGE = .55;
/** Height of the writing over the plates. */
export const headOf = ({ label, praise, stats, logo, result }: Pick<Menu, "label" | "praise" | "stats" | "logo" | "result">) => (label ? .95 : 0) + (logo ? 3.5 : 1.75) + (result ? 3.3 : 0) + (praise ? .85 : 0) + (stats.length ? 1.9 : 0);
/** Numbers of the items that stand side by side, from the top. */
export function rowsOf(items: readonly Pick<Item, "of">[]) {
  const rows: number[][] = [];
  items.forEach(({ of = 1 }, at) => {
    const last = rows.at(-1);
    if (last && of > 1 && items[last[0]].of === of && last.length < of) last.push(at); else rows.push([at]);
  });
  return rows;
}
/** The place of the writing and of every plate on the board, whose middle is 0. Everything shrinks until it fits. */
export function arrange(menu: Pick<Menu, "label" | "praise" | "stats" | "items" | "logo" | "result">) {
  const head = headOf(menu), rows = rowsOf(menu.items), wanted = rows.reduce((sum, row) => sum + menu.items[row[0]].tall, 0);
  const shrink = Math.min(1, (ROWS - EDGE * 2 - head - rows.length * GAP) / wanted);
  const all = head + wanted * shrink + rows.length * GAP, top = Math.min(ROWS / 2 - EDGE, all / 2 + .2);
  const plates: { x: number; y: number; w: number; h: number; row: number }[] = [];
  let y = top - head;
  rows.forEach((row, line) => {
    const { tall, of = 1 } = menu.items[row[0]], h = tall * shrink, w = (WIDE - GAP * (of - 1)) / of;
    row.forEach((at, i) => { plates[at] = { x: -WIDE / 2 + w / 2 + i * (w + GAP), y: y - h / 2, w, h, row: line }; });
    y -= h + GAP;
  });
  return { head: { y: top - head / 2, h: head }, plates };
}
/** The item to go to with an arrow key. Beside the last one the next row begins. */
export function neighbour(items: readonly Pick<Item, "of">[], at: number, dx: number, dy: number) {
  if (at < 0) return dx + dy > 0 ? 0 : items.length - 1;
  if (dx) return (at + dx + items.length) % items.length;
  const rows = rowsOf(items), line = rows.findIndex(row => row.includes(at)), next = rows[(line + dy + rows.length) % rows.length];
  const across = (rows[line].indexOf(at) + .5) / rows[line].length;
  return next[Math.floor(across * next.length)];
}
/** How far along its groove the knob stands, from 0 to 1. */
export const shareOf = ({ value, min, max }: NonNullable<Item["slide"]>) => (value - min) / (max - min);
export const valueAt = ({ min, max, step }: NonNullable<Item["slide"]>, share: number) => min + Math.round(Math.min(1, Math.max(0, share)) * (max - min) / step) * step;
/** The groove ends this far from both sides of its plate. */
export const INSET = .95;
