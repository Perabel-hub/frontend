import type { Score } from "@/features/perabel/games/skullking/sound/scores";
/** What each recipe needs, in dB, to feel as loud as its level says. Measured with many takes of each, never guessed. */
export const TRIMS: Record<Score, number> = {
  hover: 15.4, pick: 5.5, unpick: 6.2, press: 1.7, bidPick: 1.6, bidSet: 1, turn: 4.6, hurry: 3.7,
  red: 0.9, blue: 0.5, yellow: 0.9, black: 0.7, fourteen: 4.2, cut: 1.7, dealt: 2.5, shuffle: -1.4,
  gather: 0, slide: 2.9, sword: -1.3, anchor: -1.2, powder: -2.6, curse: -1.9, twin: -0.8, mermaid: 1,
  king: -5.2, flag: 1.2, loot: -0.1, kraken: -2.5, whale: -8, tigressPirate: -0.8, tigressFlag: 0.4, net: 0.5,
  claw: -0.9, clawEnd: -1.2, swirl: -3.2, siren: -4.4, swallow: -6.3, washed: -1.1, rivalWhale: -3.9, rivalKraken: -3.9,
  start: 3.3, round: 0.6, seal: 1, unseal: 1, won: 0.3, wonPirate: 1.6, wonMermaid: 2.3, wonKing: -1.5,
  wonFlag: 0.7, lost: 0.1, bonus: 2.4, purse: -3, count: 1.7, total: -0.4, hit: -0.3, zero: 0.5,
  miss: 0, pact: 0.5, pactPaid: -2.6, pactLost: 0.4, climb: 1.4, rank: 0.5, podium: 0.9, crown: -1,
  final: -1.7,
};
