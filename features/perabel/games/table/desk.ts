/** What lies on the table beside a game in 3D, and the buttons the player presses there. */
export type DeskIcon = "undo" | "draw" | "resign" | "leave" | "place";
export type DeskPlayer = {
  name: string;
  /** The picture of the player. Without one the usual face of the site is painted. */
  photo: string;
  /** The colour of the small stone in front of the side. */
  stone: string;
  side: string;
  status: string;
  clock: string;
  /** How much of the time for this turn is left, from 0 to 1, or null without a limit. */
  left: number | null;
  active: boolean;
  urgent: boolean;
};
export type DeskButton = {
  id: string;
  label: string;
  icon: DeskIcon;
  disabled?: boolean;
  tone?: "plain" | "danger" | "main";
  press: () => void;
};
export type DeskState = {
  title: string;
  players: DeskPlayer[];
  /** The desk clock, which shows how long the match has taken. `seconds` is null until the server has said so. */
  clock: { label: string; text: string; seconds: number | null };
  /** The flip counter. */
  moves: { label: string; count: number };
  /** The notebook with the last move on a small board of `size` lines. */
  last: { label: string; text: string; stone: string; at: [x: number, y: number] | null; size: number };
  buttons: DeskButton[];
  /** One wide button for what matters most at the moment, such as confirming a move. */
  main: DeskButton | null;
};

/**
 * Connects the page with what lies on the table. Clocks tick every second, so the page writes here
 * instead of rendering the whole board again.
 */
export function createDesk() {
  let state: DeskState = {
    title: "", players: [], buttons: [], main: null,
    clock: { label: "", text: "", seconds: null }, moves: { label: "", count: 0 }, last: { label: "", text: "", stone: "", at: null, size: 15 },
  };
  const listeners = new Set<() => void>();
  let looks: (() => void) | null = null;
  return {
    get: () => state,
    put(part: Partial<DeskState>) {
      const before = JSON.stringify(state);
      state = { ...state, ...part };
      // What a button does may change without changing how it looks.
      if (JSON.stringify(state) !== before) for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    press(id: string) {
      const button = [...state.buttons, state.main].find(each => each?.id === id);
      if (button && !button.disabled) button.press();
    },
    /** The 3D table says how to return to the player's place; without one there is nothing to return from. */
    seat(reset: (() => void) | null) { looks = reset; },
    resetView() { looks?.(); },
  };
}
export type Desk = ReturnType<typeof createDesk>;
