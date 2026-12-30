/** What lies on the table beside a game in 3D, and the buttons the player presses there. */
export type DeskIcon = "undo" | "draw" | "resign" | "numbers" | "watch" | "leave" | "place";
export type DeskPlayer = {
  name: string;
  /** The picture of the player, or nothing. */
  photo: string;
  /** The colour of the stone in front of the name. */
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
  /** A switch that is on. */
  on?: boolean;
  tone?: "plain" | "danger" | "main";
  /** Half as wide as the others. */
  half?: boolean;
  /** Also in the menu of a phone, which leaves no room for it on the table. */
  minor?: boolean;
  press: () => void;
};
export type DeskState = {
  title: string;
  players: DeskPlayer[];
  facts: { label: string; value: string }[];
  buttons: DeskButton[];
  /** One wide button for what matters most at the moment, such as confirming a move. */
  main: DeskButton | null;
};

/**
 * Connects the page with what lies on the table. Clocks tick every second, so the page writes here
 * instead of rendering the whole board again.
 */
export function createDesk() {
  let state: DeskState = { title: "", players: [], facts: [], buttons: [], main: null };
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
