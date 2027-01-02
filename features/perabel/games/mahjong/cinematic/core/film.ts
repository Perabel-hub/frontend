import type { Shape, Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Act, Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";

/** What a film is told about the hand. The server has judged it; nothing is added to it here. */
export type GreatHand = { /** All great hands of one winner. The first one gives the film its place. */ names: string[]; labels: string[]; tiles: number[]; yaku: { name: string; han: number }[]; han: number; /** How often the points of a great hand are counted, and how that is called. */ times?: { much: number; label: string } };
export type Film = { /** The sculpted models it needs. */ shapes: Shape[]; /** In seconds. */ length: number; make: (cine: Cine, hand: GreatHand, stock: Stock) => Act };
