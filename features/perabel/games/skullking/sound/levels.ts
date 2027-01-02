import type { Score } from "@/features/perabel/games/skullking/sound/scores";
/** What each recipe needs, in dB, to feel as loud as its level says. Measured with many takes of each, never guessed. */
export const TRIMS: Record<Score, number> = {
  hover: 15.4, pick: 5.6, unpick: 6.1, press: 1.8, bidPick: 1.5, bidSet: 0.6, turn: 4.8, hurry: 4.1,
  red: 0.3, blue: 0.5, yellow: 0.3, black: 0.3, fourteen: 3.7, cut: 1.4, dealt: 2.5, shuffle: -1.6,
  gather: 0, slide: 2.7, sword: -1.5, anchor: -1.4, powder: -2.8, curse: -2.2, twin: -0.7, mermaid: 0.7,
  king: -4.7, flag: 1.2, loot: -0.6, kraken: -2.4, whale: -8.3, tigressPirate: -0.8, tigressFlag: 0, net: 0.1,
  claw: -0.1, clawEnd: -1.8, swirl: -3.3, siren: -4.5, swallow: -6, washed: -1.3, rivalWhale: -3.6, rivalKraken: -4.9,
  start: 3, round: 0.3, seal: 1.1, unseal: 1.3, won: 0.7, wonPirate: 2.1, wonMermaid: 1.9, wonKing: 0.1,
  wonFlag: 0.6, lost: 0.1, bonus: 2.9, purse: -2.5, count: 1.6, total: -0.6, hit: 0.5, zero: -0.1,
  miss: -0.1, pact: 0.7, pactPaid: -2.3, pactLost: 1.7, climb: 1.7, rank: 0.3, podium: 0.3, crown: -0.5,
  final: -1.9,
};
