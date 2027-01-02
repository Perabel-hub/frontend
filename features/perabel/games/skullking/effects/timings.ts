/** How long everything takes, in milliseconds. The server waits as long as the shows of a trick need, so these belong together with its `dramaTime`. */
export const FLY_MS = 380;
/** How a card comes onto the table, and how long it takes until it lies there. A number just flies. */
export const ENTRY_MS = { number: FLY_MS, slam: 620, abyss: 1700, splash: 900, flag: 760, chest: FLY_MS, kraken: 1450, whale: 1500, burn: 1250, furl: 1250 } as const;
export type Entry = keyof typeof ENTRY_MS;
/** How long one leap takes there and back, and after which part of it the other one is hit. */
export const STRIKE_MS = 620, STRIKE_HIT = 0.46;
/** How long the judgement of the sea lasts, and when its wave breaks. */
export const SIREN_MS = 2000, SIREN_HIT = 1150;
/** How long the kraken takes to drag a whole trick down. */
export const SWALLOW_MS = 1700;
/** When the Tigress begins to burn, and for how long. */
export const BURN = { wait: 330, ms: 620 };
/** How long the shows of the table take: the opening, a deal, the sign of a new round, and the treasure at the end. */
export const START_MS = 1900, ROUND_MS = 1500, FINAL_MS = 4200;
/** In a deal the packets are squared after so long, and then a card needs so long to a player. */
export const DEAL_SQUARE = 560, DEAL_FLY = 330;
