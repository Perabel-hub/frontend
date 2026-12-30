/** What lies on the table beside a game in 3D. */
export type DeskPlayer = {
  name: string;
  /** The picture of the player. Without one the usual face of the site is painted. */
  photo: string;
  /** The colour of the small stone or dot in front of the side: "b", "w" or a CSS colour. */
  tone: string;
  /** The side of the player, or what the game says about them. */
  side: string;
  status: string;
  /** The large number of a player: the time that is left, or the points. */
  value: string;
  /** How much of the time for this turn is left, from 0 to 1, or null when it is shown elsewhere. */
  left: number | null;
  active: boolean;
  urgent: boolean;
};
export type DeskState = {
  title: string;
  players: DeskPlayer[];
  /** The desk clock, which shows how long the match has taken. `seconds` is null until the server has said so. */
  clock: { label: string; text: string; seconds: number | null };
  /** The counter with three cards. They fall over when `flips` is set and the text changes. */
  counter: { label: string; text: string; flips: boolean; urgent?: boolean };
  /** The notebook: the last move on a small board, or a few lines about the round. */
  note: { label: string; text: string; board: DeskBoard | null; lines: [label: string, value: string][] };
};
export type DeskBoard = {
  width: number;
  height: number;
  /** The board is played on its squares and not on its crossings. */
  squares: boolean;
  tone: string;
  at: [x: number, y: number] | null;
  from: [x: number, y: number] | null;
};

/**
 * Connects the page with what lies on the table. Clocks tick every second, so the page writes here
 * instead of rendering the whole table again.
 */
export function createDesk() {
  let state: DeskState = {
    title: "", players: [], clock: { label: "", text: "", seconds: null }, counter: { label: "", text: "", flips: false }, note: { label: "", text: "", board: null, lines: [] },
  };
  const listeners = new Set<() => void>();
  let looks: (() => void) | null = null;
  return {
    get: () => state,
    put(next: DeskState) {
      if (JSON.stringify(state) === JSON.stringify(next)) return;
      state = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    /** The 3D table says how to return to the player's place; without one there is nothing to return from. */
    seat(reset: (() => void) | null) { looks = reset; },
    resetView() { looks?.(); },
  };
}
export type Desk = ReturnType<typeof createDesk>;
