/** A mouse that only passes by asks nothing: it has to stay this long over something that is explained. */
export const HOVER_MS = 1000;
/** What lies on the table beside a game in 3D. */
export type DeskPlayer = {
  name: string;
  /** The picture of the player. Without one the usual face of the site is painted. */
  photo: string;
  /** The colour of the small stone or dot in front of the side: "b", "w" or a CSS colour. */
  tone: string;
  /** The side of the player, or what the game says about them. */
  side: string;
  /** The points, or nothing for a game without them. */
  value: string;
  /** Whether everyone waits for this player. */
  active: boolean;
};
/** The turn timer: what is happening and how long is left. The card shows whose turn it is. */
export type DeskTurn = {
  text: string;
  time: string;
  /** How much of the time for this turn is left, from 0 to 1. The ring is full without a limit. */
  left: number;
  mine: boolean;
  urgent: boolean;
  /** The colour of the time that is left, for a game that lets it change little by little. */
  tone?: string;
  /** The time has run out and ended the match: what was left of the ring goes out. */
  spent?: boolean;
};
/** What a player can ask for or do besides choosing a place on the table. */
export type ActionKind = "place" | "undo" | "pass" | "draw" | "score" | "resign";
/** A button that lies on the 3D table. */
export type DeskButton = {
  kind: ActionKind;
  label: string;
  /** The player asked and waits for an answer. */
  asked: boolean;
  disabled: boolean;
};
export type DeskState = {
  /** The name of the room, written on a small blackboard. */
  title: string;
  players: DeskPlayer[];
  turn: DeskTurn;
  /** The clock with lit digits, which shows how long the match has taken. */
  clock: { label: string; text: string };
  /** The counter with three cards, which fall over when the number changes. Games without moves to count have none. */
  counter: { label: string; text: string } | null;
  /** The notebook: the last move on a small board, or a few lines about the round. A game that shows its players on the board has neither it nor the card. */
  note: { label: string; text: string; board: DeskBoard | null; lines: [label: string, value: string][] } | null;
  /** A small sign below the clock that says whose turn it is, or without a `tone` anything else, such as the round. A game has either this or the notebook. */
  whose: { label: string; name: string; tone: string; mine: boolean } | null;
  /** False when the game has the clock for the turn on its own table. */
  timed: boolean;
  buttons: DeskButton[];
};
export type DeskBoard = {
  width: number;
  height: number;
  /** The board is played on its squares and not on its crossings. */
  squares: boolean;
  tone: string;
  /** Paints the board like the real one. Without it the board is plain wood with lines. */
  look?: "chess" | "janggi" | "othello";
  /** The letter of the piece that moved, for boards on which pieces differ. */
  piece?: string;
  at: [x: number, y: number] | null;
  from: [x: number, y: number] | null;
};

/**
 * Connects the page with what lies on the table. Clocks tick every second, so the page writes here
 * instead of rendering the whole table again.
 */
export function createDesk() {
  let state: DeskState = {
    title: "", players: [], turn: { text: "", time: "", left: 1, mine: false, urgent: false }, clock: { label: "", text: "" }, counter: null, note: { label: "", text: "", board: null, lines: [] }, whose: null, timed: true, buttons: [],
  };
  const listeners = new Set<() => void>();
  let wide = false;
  let looks: (() => void) | null = null, lamp: ((seat: number) => void) | null = null, act: ((kind: ActionKind) => void) | null = null;
  function change(next: DeskState) {
    if (JSON.stringify(state) === JSON.stringify(next)) return;
    state = next;
    for (const listener of listeners) listener();
  }
  return {
    get: () => state,
    put(next: Omit<DeskState, "buttons" | "whose" | "timed"> & Partial<Pick<DeskState, "whose" | "timed">>) { change({ whose: null, timed: true, ...next, buttons: state.buttons }); },
    /** Lays these buttons on the table; `press` hears about the ones that are pressed. */
    arm(buttons: DeskButton[], press: (kind: ActionKind) => void) {
      act = press;
      change({ ...state, buttons });
    },
    /** Whether the table shows what lies beside the game together with it. */
    wide: () => wide,
    spread(next: boolean) {
      if (wide === next) return;
      wide = next;
      for (const listener of listeners) listener();
    },
    press(kind: ActionKind) { act?.(kind); },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    /** The table says how to return to the player's place; without one there is nothing to return from. */
    seat(reset: (() => void) | null) { looks = reset; },
    resetView() { looks?.(); },
    light(run: ((seat: number) => void) | null) { lamp = run; },
    /** Lets a light run once round this player. */
    shine(seat: number) { lamp?.(seat); },
  };
}
export type Desk = ReturnType<typeof createDesk>;
