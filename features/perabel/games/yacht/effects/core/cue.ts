/** What the page tells the shows on the table. Plain data only. */
export type YachtCue = {
  dice: number[];
  /** How many players there are, which says how wide a column of the score sheet is. */
  columns: number;
  /** The column of the player whose turn it is, and what each open line would give them. Empty while nobody can choose. */
  column: number;
  offers: Record<string, number>;
  /** A line that the viewer has just pressed. */
  tap: { id: string; category: string } | null;
  /** A line that has been confirmed. The same `id` is only played once. */
  show: { id: string; category: string; points: number; dice: number[]; column: number } | null;
};
/** Where the middle of the dice and the points are in the window, for the score sheet of a phone. */
export const meeting = { x: 0, y: 0, seen: false };
