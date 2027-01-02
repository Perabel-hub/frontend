import type { Kind } from "@/features/perabel/games/skullking/skull-duels";

/** What the shows have to know of the game, as plain data. Nothing in here tells more than the table itself does. */
export type Spot = [x: number, z: number];
/** Where points come from: a 14, the black 14, or somebody who was caught. */
export type Prize = { from: Spot; kind: "fourteen" | "black" | "mermaid" | "pirate" | "king" };
export type Scene =
  | { kind: "start" }
  | { kind: "deal"; to: Spot[]; /** Who gets the first card. */ from: number; cards: number; wait: number; /** How long it takes from one card of a player to their next. */ beat: number }
  | { kind: "round"; text: string; first: Spot; wait: number }
  | { kind: "won"; at: Spot; w: number; who: Kind; /** Where the others lie, and where all of them go. */ from: Spot[]; to: Spot; silver?: boolean }
  | { kind: "prize"; prize: Prize; to: Spot; nth: number }
  | { kind: "home"; to: Spot; rich: number }
  | { kind: "cut"; at: Spot; w: number; by: Spot; wait: number }
  | { kind: "washed"; by: Spot; at: { at: Spot; who: Kind }[]; w: number; wait: number }
  | { kind: "rival"; last: "kraken" | "whale"; at: Spot; w: number }
  | { kind: "bid"; at: Spot; result: "hit" | "zero" | "miss" }
  | { kind: "pact"; from: Spot; to: Spot; end: "made" | "paid" | "lost" }
  | { kind: "final"; winners: Spot[]; others: { at: Spot; place: number }[] };
/** The wax that closes a bid. It only says that there is one, until everybody has bid and all of them break. */
export type Seal = { seat: number; at: Spot; open: boolean };
/** A card that gold or silver light runs around as long as it is there. */
export type Rim = { card: number; w: number; look: "gold" | "black" | "silver" };
export type SkullCue = { /** The places of the show belong to one round of one game. */ id: string; scenes: (Scene & { id: string; /** Seen also by somebody who has only just come. */ fresh?: boolean })[]; seals: Seal[]; rims: Rim[]; /** Somebody wants to see the end at once. */ skip?: boolean };
