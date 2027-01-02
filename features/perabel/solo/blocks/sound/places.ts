import type { Luck, Recipe } from "@/features/perabel/solo/blocks/sound/recipes";
import type { Tape } from "@/features/perabel/solo/blocks/sound/tape";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** The air of every place, which goes round for a long time, and what happens somewhere in it now and then. All of it is far quieter than the music. */
type Happening = { /** How long it is quiet before it, in seconds */ rest: readonly [number, number]; loud: number; /** How often it is chosen */ often: number; /** Where it is heard: the same place every time, or anywhere */ side?: number; long: number; soft: number; play: Recipe["play"] };
type Place = { bed: { long: number; loud: number; soft: number; play: Recipe["play"] }; happens: readonly Happening[] };
const swell = (share: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, share)));
/** Slow changes that come round with the tape, but never in step with each other */
const drift = (a: number, b: number) => (share: number) => .72 + .16 * Math.sin(share * Math.PI * 2 * a + 1) + .12 * Math.sin(share * Math.PI * 2 * b + 4);
/** Rain or a brook: many small drops over the whole tape */
function patter(t: Tape, l: Luck, many: number, long: number, low: number, high: number, loud: number) { for (let i = 0; i < many; i++) t.bubble(l.random() * (long - .3), low * (high / low) ** l.random(), loud * l.few(.15, 1), l.side(), .4); }
const LOG = [[1, .07, 1], [2.3, .04, .5], [3.7, .02, .3]] as const, CUP = [[1, .22, .8], [2.71, .1, .3]] as const, PIPE = [[1, .12, 1], [1.5, .07, .4], [2.9, .03, .2]] as const;

export const places: Record<Theme, Place> = {
  // Fans, and machines at the other end of the hall
  arcade: {
    bed: { long: 11, loud: .05, soft: 1500, play(t) { t.air(0, 11, 210, .7, .8, { rise: .001, swell: drift(3, 7) }); t.air(0, 11, 620, .5, .16, { rise: .001, swell: drift(5, 2), side: .4 }); t.tone(0, 11, 120, .1, { rise: .001, swell: drift(2, 5) }); } },
    happens: [
      { rest: [5, 11], loud: .045, often: 3, long: 1.3, soft: 1700, play(t, l) { const first = l.span(330, 440); for (let i = 0; i < 6; i++) t.tone(i * .12, .16, first * 2 ** ([0, 4, 7, 9, 12, 7][(i * (l.random() > .5 ? 1 : 5)) % 6] / 12), .5, { rise: .008, rough: .8 }); } },
      { rest: [7, 14], loud: .04, often: 1, long: .8, soft: 2600, play(t, l) { for (let i = 0; i < 4; i++) t.struck(l.few(0, .5), l.span(1100, 1500), [[1, .12, 1], [1.62, .08, .5]], .5, 0, .1); } },
      { rest: [4, 9], loud: .035, often: 2, long: .9, soft: 2000, play(t, l) { for (let i = 0; i < 7; i++) t.struck(.05 + i * .1 + l.span(0, .05), l.span(330, 520), [[1, .03, 1], [2.3, .015, .4]], l.span(.3, .8), 0, .3); } },
    ],
  },
  // Waves that are never the same, wind, and very rarely a gull far out
  sea: {
    bed: { long: 13, loud: .05, soft: 2200, play(t) { t.air(0, 13, 320, .8, .7, { rise: .001, swell: drift(1, 3) }); t.air(0, 13, 900, .5, .2, { rise: .001, swell: drift(2, 5), side: -.3 }); } },
    happens: [
      { rest: [1.5, 5], loud: .1, often: 6, long: 6.4, soft: 2800, play(t, l) { const top = l.span(.34, .5), side = l.side() * .5; t.air(0, 6.3, share => 260 + 900 * swell(share / (top * 2)) ** 2, .9, 1, { rise: .001, side, swell: share => (share < top ? (share / top) ** 2 : ((1 - share) / (1 - top)) ** 1.7) }); t.air(6.3 * top - .3, 3.2, [2100, 1200], .8, .32, { rise: .6, side: [side, -side] }); } },
      { rest: [14, 30], loud: .022, often: 1, long: 2.2, soft: 2400, play(t, l) { const hz = l.span(980, 1120); for (let i = 0; i < 2 + l.random() * 2; i++) t.tone(i * .42, .34, share => hz * (1 - .3 * share + .08 * swell(share)), .6, { rise: .05, rough: .3, side: [-.4, .1] }); } },
    ],
  },
  // A brook, leaves, a bamboo pipe that tips, and a wind bell
  dojo: {
    bed: { long: 12, loud: .042, soft: 2600, play(t, l) { t.air(0, 12, 420, .8, .5, { rise: .001, swell: drift(1, 3) }); t.air(0, 12, 1100, .7, .14, { rise: .001, swell: drift(3, 4), side: .5 }); patter(t, l, 260, 12, 420, 1300, .1); } },
    happens: [
      { rest: [5, 12], loud: .05, often: 4, long: 3.4, soft: 3000, play(t, l) { const side = l.side() * .7; t.air(0, 3.3, share => 1100 + 900 * swell(share), .9, .8, { rise: .001, swell: share => swell(share) ** 1.6 * (.75 + .25 * Math.sin(share * 46 + Math.sin(share * 17) * 3)), side: [side, side * .2] }); } },
      { rest: [12, 24], loud: .06, often: 2, side: .6, long: 1, soft: 2200, play(t, l) { t.struck(.02, l.span(430, 470), PIPE, 1, 0, .15); t.struck(.2, l.span(420, 450), PIPE, .2, 0, 0); } },
      { rest: [14, 28], loud: .03, often: 1, side: -.5, long: 2.6, soft: 2600, play(t, l) { const hz = l.span(780, 880); for (const at of [0, l.span(.3, .7)]) t.struck(at, hz, [[1, 1.8, 1], [2.4, .8, .24]], .6, 0, 0); } },
    ],
  },
  // The ship around the player: a low chord that breathes
  space: {
    bed: { long: 14, loud: .05, soft: 900, play(t) { [82.41, 123.47, 164.81].forEach((hz, i) => t.tone(0, 14, hz, [.5, .34, .16][i], { rise: .001, swell: drift(1 + i, 2 + i * 2), side: (i - 1) * .5 })); t.air(0, 14, 260, .6, .3, { rise: .001, swell: drift(2, 3) }); } },
    happens: [
      { rest: [7, 15], loud: .03, often: 3, long: 2.6, soft: 1800, play(t, l) { const hz = [494, 587.33, 659.25, 740][Math.floor(l.random() * 4)]; t.tone(0, 2.4, hz, .6, { rise: .1, side: [-.5, .5] }); t.tone(.02, 1.8, hz * 1.5, .16, { rise: .2 }); } },
      { rest: [9, 18], loud: .035, often: 2, long: 1.6, soft: 1200, play(t, l) { t.air(0, 1.4, [l.span(180, 260), 420], .5, .8, { rise: .5 }); t.struck(.9, l.span(210, 260), [[1, .3, 1], [2.3, .15, .3]], .3, 0, 0); } },
    ],
  },
  // A fan, an old set that is warm, and the street at night
  retro: {
    bed: { long: 11, loud: .04, soft: 1300, play(t) { t.air(0, 11, 240, .7, .7, { rise: .001, swell: share => .8 + .2 * Math.sin(share * Math.PI * 2 * 9) }); t.tone(0, 11, 120, .14, { rise: .001, swell: drift(2, 3) }); t.tone(0, 11, 240, .05, { rise: .001, swell: drift(3, 5) }); } },
    happens: [
      { rest: [8, 16], loud: .035, often: 2, long: 4.2, soft: 700, play(t, l) { const side = l.random() > .5 ? 1 : -1; t.air(0, 4, share => 190 + 150 * swell(share), .8, .9, { rise: .001, swell: share => swell(share) ** 2, side: [-.8 * side, .8 * side] }); } },
      { rest: [6, 14], loud: .035, often: 2, long: .5, soft: 2000, play(t, l) { t.struck(.01, l.span(290, 340), LOG, .8, 0, .2); t.struck(.09, l.span(420, 480), LOG, .5, 0, .2); } },
      { rest: [9, 18], loud: .025, often: 1, long: .8, soft: 1500, play(t, l) { [0, 7, 12].forEach((step, i) => t.tone(i * .11, .12, l.span(390, 396) * 2 ** (step / 12), .5, { rise: .006, rough: .9 })); } },
    ],
  },
  // Rain on the window, cups, and the machine at work
  cafe: {
    bed: { long: 13, loud: .05, soft: 3000, play(t, l) { t.air(0, 13, 700, .9, .42, { rise: .001, swell: drift(1, 4) }); t.air(0, 13, 1900, .9, .12, { rise: .001, swell: drift(3, 2), side: -.5 }); for (let i = 0; i < 330; i++) t.air(l.random() * 12.8, l.span(.006, .018), l.span(900, 2600), .8, l.few(.08, .55), { rise: .001, side: -.3 + l.side() * .6 }); } },
    happens: [
      { rest: [5, 12], loud: .035, often: 4, side: .6, long: .9, soft: 3200, play(t, l) { t.struck(.01, l.span(1250, 1700), CUP, .7, 0, .1); if (l.random() > .4) t.struck(l.span(.09, .2), l.span(1500, 1900), CUP, .4, 0, .1); if (l.random() > .6) t.struck(l.span(.3, .5), l.span(1300, 1700), CUP, .25, 0, .1); } },
      { rest: [16, 32], loud: .045, often: 1, side: .7, long: 3.4, soft: 2600, play(t) { t.air(0, 3.2, share => 1500 + 500 * swell(share), .7, .6, { rise: .001, swell: share => swell(share) ** .7 }); t.tone(0, 3.2, 98, .4, { rise: .1, rough: .6, swell: share => swell(share) ** .5 * .8 }); t.air(0, 3.2, 360, .7, .4, { rise: .2, swell: share => swell(share) }); } },
      { rest: [10, 22], loud: .03, often: 1, side: -.7, long: 4, soft: 800, play(t, l) { const side = l.random() > .5 ? 1 : -1; t.air(0, 3.9, share => 260 + 260 * swell(share), .9, .9, { rise: .001, swell: share => swell(share) ** 2, side: [-.9 * side, .2 * side] }); } },
    ],
  },
  // Water that moves, air that rises, and something large that calls from very far
  deep: {
    bed: { long: 14, loud: .055, soft: 900, play(t) { t.air(0, 14, share => 260 + 90 * Math.sin(share * Math.PI * 2), .7, .9, { rise: .001, swell: drift(1, 3) }); t.air(0, 14, 520, .6, .3, { rise: .001, swell: drift(2, 5), side: .5 }); } },
    happens: [
      { rest: [2.5, 7], loud: .055, often: 6, long: 1.4, soft: 1900, play(t, l) { const many = 4 + Math.floor(l.random() * 6), first = l.span(260, 420); for (let i = 0; i < many; i++) t.bubble(.02 + i * l.span(.06, .12), first * (1 + i * .09) * l.span(.9, 1.1), l.span(.3, .8), l.side() * .4, 1); } },
      { rest: [18, 36], loud: .045, often: 1, long: 4.6, soft: 900, play(t, l) { const hz = l.span(150, 190); t.tone(0, 2.2, [hz, hz * 1.7], .6, { rise: .7, shake: [4, .01], side: [-.6, -.1] }); t.tone(2, 2.3, [hz * 1.66, hz * .8], .5, { rise: .6, shake: [4.6, .012], side: [-.1, .4] }); } },
    ],
  },
  // The fire, the house that settles, and the wind outside
  lodge: {
    bed: { long: 12, loud: .05, soft: 1800, play(t, l) { t.air(0, 12, 190, .9, .8, { rise: .001, swell: share => drift(2, 5)(share) * (.82 + .18 * Math.sin(share * 210 + Math.sin(share * 77) * 4)) }); t.air(0, 12, 520, .8, .2, { rise: .001, swell: drift(7, 3), side: .2 }); for (let i = 0; i < 90; i++) t.snap(l.random() * 11.8, l.span(700, 2000), l.span(.004, .016), l.few(.1, .8), .1 + l.side() * .3); } },
    happens: [
      { rest: [1.5, 5], loud: .06, often: 7, side: .3, long: .5, soft: 2800, play(t, l) { for (let i = 0; i < 1 + l.random() * 4; i++) { const at = l.few(0, .3); t.snap(at, l.span(900, 1800), l.span(.01, .03), l.span(.4, 1)); t.struck(at, l.span(240, 420), LOG, l.span(.2, .6), 0, 0); } } },
      { rest: [8, 16], loud: .05, often: 2, side: -.6, long: 5, soft: 1200, play(t, l) { const hz = l.span(300, 420); t.air(0, 4.9, share => hz * (1 + .5 * swell(share) + .08 * Math.sin(share * 31)), .28, .9, { rise: .001, swell: share => swell(share) ** 1.8, side: [-.6, -.1] }); } },
      { rest: [14, 28], loud: .03, often: 1, long: .9, soft: 1300, play(t, l) { t.tone(0, .5, share => l.span(150, 153) * (1 + .12 * share), .5, { rise: .1, rough: 1.6, swell: share => swell(share) * (.6 + .4 * Math.sin(share * 90)) }); t.struck(.55, l.span(180, 220), LOG, .4, 0, 0); } },
    ],
  },
};

