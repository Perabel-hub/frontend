import type { LoadTheatre } from "@/features/perabel/games/table-game/theatre";
import { seatColor } from "@/features/perabel/shared/game-catalog";

/** Every table is this wide, and this deep unless its game says otherwise. The middle is 0, 0 and z grows towards the viewer. */
export const ACROSS = 10, DEEP = 11;

export type PlateText = {
  title: string;
  /** Written at the right edge, such as points. */
  value?: string;
  /** A smaller second line. */
  sub?: string;
  /** A coloured dot, the edge of an active plate and so on. */
  tone?: string;
  active?: boolean;
  /** Without a background, for writing straight on the table. */
  bare?: boolean;
  faint?: boolean;
  /** The picture of a player at its left edge: the seat, and the key of a photo that has been loaded. */
  face?: { seat: number; photo: string };
  /** Larger writing, for an announcement. */
  big?: boolean;
  /** A second row below a line: the picture of the player, and their points. */
  foot?: { seat: number; photo: string; label: string; value: string };
  /** A small red flag in place of the label of that row. */
  flag?: string;
  /** Points that were won, written on gold, or lost, written on red. */
  mood?: "good" | "bad";
};
export type Thing = {
  /** Stays the same while something moves, so that it is seen moving. */
  id: string;
  kind: "card" | "tile" | "die" | "stick" | "disc" | "pawn" | "wall" | "medal" | "board" | "plate" | "slab" | "spot" | "key";
  /** What the art of the game paints on it. */
  face?: string;
  x: number;
  z: number;
  w: number;
  d: number;
  /** Higher ones lie on top. */
  layer?: number;
  /** Degrees clockwise. */
  turn?: number;
  /** Degrees by which the far edge is lifted in 3D, for tiles and cards that stand. */
  lean?: number;
  /** Degrees clockwise in its own plane, for one card of a fan. */
  tip?: number;
  /** How far above the table it is held. */
  lift?: number;
  /** Turned over. A key that is down has sunk into its frame and cannot be pressed. */
  down?: boolean;
  tone?: string;
  text?: PlateText;
  /** Where it comes from when it first appears. */
  from?: [x: number, z: number];
  /** How many milliseconds it waits before it goes to a new place. */
  wait?: number;
  /** The number of the throw. Another one makes a die or stick tumble, unless it was kept out of that throw. */
  roll?: number;
  kept?: boolean;
  /** Lies wherever it fell in the tray; its own place is only used when nobody saw it fall. */
  loose?: boolean;
  /** Stays wherever it is now; its own place is only used when it was not there before. */
  rest?: boolean;
  /** Part of a pile that never moves on its own. */
  still?: boolean;
  /** Handed to the game when the player chooses it. */
  pick?: string;
  /** May be chosen at any time and by anyone who watches, such as a button that only shows something. */
  free?: boolean;
  label?: string;
  /** No light around it under the mouse, only for somebody who plays with the keyboard. */
  plain?: boolean;
  /** Something to tell about it while the mouse is over it or a finger rests on it. The game hears this name. */
  about?: string;
  /** Lies on the page beside the table. */
  page?: boolean;
  /** What a flat sign is about, such as a player. When it changes, the new face glides in while the old one leaves. */
  swap?: string;
  selected?: boolean;
  glow?: boolean;
  dim?: boolean;
  /** The face it was laid with. Once it lies there, that one burns away and shows its own. */
  was?: { face: string; tone: string };
  /** It does not just come flying when it is laid. */
  entry?: Entry;
  /** How many milliseconds later its entry goes on once it lies there, when it first has to turn into something else. */
  late?: number;
  /** It is beaten and makes itself a little smaller, after this many milliseconds. */
  shy?: number;
  /** It goes for these other things, one after the other. The same `id` is only seen once. */
  strike?: Strike;
};
/** A cloth of the game's art that covers the table for now, and the place from where its colour spreads. */
export type Cloth = { name: string; from?: [x: number, z: number] };

/** Slammed onto the table, rising from a dark sea and dropped, leaping out of water, or fluttering down below a white flag. A kraken lifts its card out of the sea, and a whale leaps over the table. */
export type Entry = "slam" | "abyss" | "splash" | "flag" | "kraken" | "whale";
/** How long it takes until such a card lies there. */
export const ENTRY_MS: Record<Entry, number> = { slam: 620, abyss: 1700, splash: 900, flag: 760, kraken: 1450, whale: 1500 };
/** A net is thrown over them, a blade strikes them, or a whirlpool closes over them. A siren sings to all of them at once, until her wave breaks over them. Whom a kraken swallows is gone for good. */
export type Strike = { id: string; on: string[]; look: "net" | "claw" | "swirl" | "siren" | "swallow"; /** Milliseconds until it begins. */ wait: number; /** Where the kraken drags them down. */ to?: { x: number; z: number } };
/** How long one leap takes there and back, and after which part of it the other one is hit. */
export const STRIKE_MS = 620, STRIKE_HIT = 0.46;
/** How long a siren sings and comes down again, and when her wave breaks. */
export const SIREN_MS = 2000, SIREN_HIT = 1150;
/** How long the kraken takes to drag a whole trick down. */
export const SWALLOW_MS = 1700;

/** Something that flies up from the table for a moment. The same `id` is only seen once. */
export type Burst = { id: string; x: number; z: number; y?: number; look: "sparks" | "coins" | "smoke" | "splash"; tone?: string; much?: number };

/** A clock in the middle of the table for whoever has to act, with an arrow to their seat. */
export type Dial = {
  x: number;
  z: number;
  /** How wide the clock itself is, without the arrow. */
  size: number;
  /** Where the arrow points to, or null for no arrow. */
  to: [x: number, z: number] | null;
  /** How far the arrow reaches from the middle. */
  reach: number;
  /** The colour of the arrow. */
  tone: string;
  /** How far above the table it lies. */
  lift?: number;
};

/** How large the table is and from where the player looks at it, 0 being straight above. */
export type TableShape = {
  deep?: number;
  tilt?: number;
  /** How far things reach over the far and near edge of the table, so that nothing else stands there. */
  over?: number;
  /** Where dice or sticks tumble. It has to be the same object all the time. */
  tray?: Tray;
  /**
   * A board beside the table, this large on a wide picture. A narrow one has no room for it and leaves it out.
   * It has to be the same object all the time.
   */
  page?: { w: number; d: number };
  /** On a narrow picture the name of the room has a row of its own, with the round and the play time below it. */
  stacked?: boolean;
  /** Shows of this game alone. They follow the `cue` of the table. */
  theatre?: LoadTheatre;
};
export type Tray = { x: number; z: number; w: number; d: number; /** A tray of wood into which dice are hurled from the hand, instead of a part of the table. */ rim?: boolean };
/** Tables with cards are seen from a chair, so that the hands of the others stand in front of the player. */
export const CARD_TABLE = { deep: 8.4, tilt: 0.66, over: 1.4 } satisfies TableShape;

/** The seat `rel` places after the viewer, on an oval around the middle of the table. */
export function around(count: number, rel: number, rx: number, rz: number, z = 0): [x: number, z: number] {
  const angle = Math.PI / 2 + rel * 2 * Math.PI / count;
  return [Math.cos(angle) * rx, z + Math.sin(angle) * rz];
}
export type Seat = {
  /** Where the hand is held, and how it is turned so that only its owner sees the faces. */
  at: [x: number, z: number];
  turn: number;
  name: [x: number, z: number];
};
/** Where a seat keeps its hand and its name. The viewer's own name is at the near edge. */
export function seatPlace(count: number, rel: number, deep: number = CARD_TABLE.deep): Seat {
  if (!rel) return { at: [0, deep / 2 - 0.25], turn: 0, name: [0, deep / 2 - 0.5] };
  const at = around(count, rel, ACROSS / 2 - 0.55, deep / 2 - 0.5), angle = Math.atan2(at[0], at[1]);
  // Hands at the sides are turned halfway to the viewer, who would otherwise only see the edges of the cards.
  const straight = (360 - angle * 180 / Math.PI) % 360, turn = 180 + (straight - 180) * 0.5, aside = Math.abs(at[0]) / (ACROSS / 2 - 0.55);
  return { at, turn, name: [Math.max(-3.65, Math.min(3.65, at[0])), at[1] + 0.95 + 0.45 * aside ** 2] };
}
/** From where the viewer's own cards come: the hand below the picture. */
export const ownHand = (deep: number = CARD_TABLE.deep): [number, number] => [0, deep / 2 + 1.2];
/** Where a seat plays its card. */
export const trickPlace = (count: number, rel: number): [number, number] => around(count, rel, count > 6 ? 2.05 : 1.7, count > 6 ? 1.45 : 1.2, -0.05);

/** A pile of small cards beside the name of a seat: the tricks it has taken so far. */
export function takenPlace({ name: [x, z] }: Seat, index: number, step = 0.13): [number, number] {
  return [x + (x > 0.2 ? -1 : 1) * (1.5 + index * step), z];
}
/** Points on a small golden or red plate, tilted towards the viewer. */
export function pointPlate(id: string, title: string, [x, z]: [number, number], { bad, ...more }: Partial<Thing> & { bad?: boolean } = {}): Thing {
  return { id, kind: "plate", x, z, w: 0.95, d: 0.46, lift: 0.7, lean: 24, layer: 50, text: { title, mood: bad ? "bad" : "good" }, ...more };
}
/** Where a seat spreads the same cards out to count them, towards the middle of the table. */
export function countPlace({ name: [x, z] }: Seat, index: number, count: number): [number, number] {
  const step = Math.min(0.6, 2.7 / count);
  return [x + (index - (count - 1) / 2) * step, z + (z > 2.4 ? -1.22 : 0.92)];
}

const LEAN = 104, OPEN_LEAN = 58, HOLD = 2.3;
export type OpenCard = { id: string; face: string; label: string };
/** Cards in the hand of somebody else: they stand upright in a fan and show their backs, tipped up a little, to everyone else. */
export function heldCards(id: string, count: number, { at: [x, z], turn }: Seat, { w = 1, d = 1.4, face = "back", lean: leaning = LEAN, hold = HOLD } = {}): Thing[] {
  const shown = Math.min(count, 15), step = shown > 1 ? Math.min(7, 54 / (shown - 1)) : 0, seat = -turn * Math.PI / 180, lean = leaning * Math.PI / 180;
  return Array.from({ length: shown }, (_, i) => {
    const tip = (i - (shown - 1) / 2) * step, a = tip * Math.PI / 180, along = Math.sin(a) * hold, up = (Math.cos(a) - 1) * hold;
    // Each card is held a little closer to its owner than the one before, so that they never cut through each other.
    const back = i * 0.014 - up * Math.cos(lean);
    return {
      id: `${id}-${i}`, kind: "card", face, still: true, w, d, turn, lean: leaning, tip, lift: 0.16 + up * Math.sin(lean),
      x: x + Math.cos(seat) * along + Math.sin(seat) * back, z: z - Math.sin(seat) * along + Math.cos(seat) * back,
    };
  });
}
/** The same fan with its faces to the viewer, for spectators who may see every hand. */
export function openCards(cards: OpenCard[], { at: [x, z] }: Seat, { w = 0.86, d = 1.2, deep = CARD_TABLE.deep as number } = {}): Thing[] {
  // Wholly on the table, above the name at the near edge, and over the edge of a card played next to them.
  const aside = ACROSS / 2 - 1.28 - w / 2, far = deep / 2 - d / 2 - 0.1;
  const at: [number, number] = [Math.max(-aside, Math.min(aside, x)), Math.max(-far, Math.min(far - 0.45, z))];
  return heldCards("", cards.length, { at, turn: 0, name: at }, { w, d, lean: OPEN_LEAN }).map((thing, i) => ({ ...thing, ...cards[i], still: false, layer: 14 }));
}
export function namePlate(seat: number, [x, z]: [number, number], text: PlateText, w = 2.45): Thing {
  return { id: `name-${seat}`, kind: "plate", x, z, w, d: text.foot ? 1.06 : text.sub ? 0.86 : 0.56, layer: 18, text: { tone: seatColor(seat), ...text } };
}
