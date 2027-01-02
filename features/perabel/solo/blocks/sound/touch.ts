import type { Luck, Recipe } from "@/features/perabel/solo/blocks/sound/recipes";
import type { Tape } from "@/features/perabel/solo/blocks/sound/tape";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** What a block sounds like under the hand of the player. These are heard thousands of times, so they are short, small, and never sharp. */
export const touches = ["move", "turn", "counter", "flip", "hold", "land", "near", "mid", "far", "deny", "slide"] as const;
export type Touch = (typeof touches)[number];
type Parts = Parameters<Tape["struck"]>[2];
/** What the blocks of a place are made of: pitch, parts that ring, the first contact, and above which pitch nothing is left */
type Matter = { pitch: number; parts: Parts; contact: readonly [hz: number, loud: number]; soft: number; /** How heavy a block is */ weight: number; /** What else belongs to the place when something lands */ more?: (t: Tape, l: Luck, at: number, loud: number) => void };
const WOOD: Parts = [[1, .05, 1], [2.58, .026, .36], [4.3, .012, .14]];
const matter: Record<Theme, Matter> = {
  // The button of a good machine: a spring, a cap of plastic, a switch
  arcade: { pitch: 430, parts: [[1, .03, 1], [2.3, .018, .5], [3.7, .01, .2]], contact: [2300, .5], soft: 4600, weight: 1, more: (t, l, at, loud) => t.struck(at + .012, l.span(820, 900), [[1, .03, 1], [2.1, .016, .3]], loud * .22, 0, 0) },
  // Light wood that is wet
  sea: { pitch: 520, parts: WOOD, contact: [1900, .3], soft: 4200, weight: .8, more: (t, l, at, loud) => { t.bubble(at + .008, l.span(520, 760), loud * .34, l.side() * .3, .7); t.air(at, .07, [1900, 900], .9, loud * .22, { rise: .006 }); } },
  // Hard old oak, and the hollow of bamboo
  dojo: { pitch: 360, parts: [[1, .06, 1], [1.51, .04, .5], [2.9, .022, .3], [4.6, .01, .12]], contact: [1700, .38], soft: 3900, weight: 1.15, more: (t, l, at, loud) => t.struck(at, l.span(172, 184), [[1, .11, 1], [2.02, .05, .3]], loud * .42, 0, 0) },
  // A magnet that lets go and takes hold
  space: { pitch: 560, parts: [[1, .05, 1], [1.98, .03, .24]], contact: [1500, .16], soft: 4000, weight: .85, more: (t, l, at, loud) => t.tone(at, .11, [l.span(700, 760), 430], loud * .2, { rise: .004, rough: .25 }) },
  // A cartridge that clicks in, and a chip behind a warm amplifier
  retro: { pitch: 392, parts: [[1, .032, 1], [3, .018, .28], [5, .01, .1]], contact: [1600, .3], soft: 3600, weight: .85, more: (t, l, at, loud) => t.tone(at, .06, [l.span(390, 410), 196], loud * .3, { rise: .002, rough: 1 }) },
  // A table of good wood, with china somewhere on it
  cafe: { pitch: 410, parts: WOOD, contact: [1700, .28], soft: 4400, weight: .7, more: (t, l, at, loud) => t.struck(at + .009, l.span(1480, 1720), [[1, .07, 1], [2.7, .035, .25]], loud * .1, l.side() * .4, 0) },
  // Everything under water is round
  deep: { pitch: 300, parts: [[1, .07, 1], [1.7, .03, .24]], contact: [700, .2], soft: 2100, weight: .8, more: (t, l, at, loud) => { t.bubble(at + .01, l.span(260, 380), loud * .5, l.side() * .3, .9); t.bubble(at + .035, l.span(420, 600), loud * .22, l.side() * .5, .9); } },
  // Warm logs, and the snow on them
  lodge: { pitch: 310, parts: [[1, .06, 1], [2.35, .03, .4], [3.9, .014, .16]], contact: [1500, .26], soft: 3800, weight: 1, more: (t, l, at, loud) => { for (let i = 0; i < 3; i++) t.air(at + .006 + i * .012, .02, l.span(1500, 2300), 1, loud * .16, { rise: .003, side: l.side() * .4 }); } },
};
/** Seconds of each: a move is a click, and only what falls from high above has a little room. */
const lengths: Record<Touch, number> = { move: .042, turn: .072, counter: .072, flip: .09, hold: .135, land: .08, near: .11, mid: .14, far: .17, deny: .07, slide: 1.2 };
/** How loud each is against the others */
const peaks: Record<Touch, number> = { move: .13, turn: .19, counter: .19, flip: .2, hold: .2, land: .24, near: .44, mid: .5, far: .56, deny: .09, slide: .1 };

export function touchOf(theme: Theme, touch: Touch): Recipe {
  const { pitch, parts, contact, soft, weight, more } = matter[theme], long = lengths[touch];
  return { long, peak: peaks[touch], soft, play(t, l) {
    // No two are quite alike: pitch, length, contact and strength all change a little.
    const at = (from: number, hz: number, loud: number, ring = 1) => { const own = l.span(.975, 1.025), last = l.span(.88, 1.12) * ring; t.struck(from, pitch * hz * own, parts.map(([part, time, much]) => [part * l.span(.994, 1.006), time * last, much * l.span(.85, 1.15)] as const), loud, 0, 0); t.air(from, l.span(.006, .01), contact[0] * l.span(.9, 1.1), 1.3, loud * contact[1] * l.span(.8, 1.2), { rise: .0015 }); };
    const fall = (far: number) => { const hit = .007 + far * .006; t.air(0, hit + .016, [2300 - far * 250, 800], 1, .1 + far * .07, { rise: hit * .8 }); t.tone(hit, .16 + far * .05, [190, 76], .66 * weight * (.85 + far * .1), { rise: .0025 }); at(hit, .82, .8, 2 + far * .6); at(hit + .019 + far * .003, 1.3, .13 + far * .03); more?.(t, l, hit, .6 + far * .12); };
    switch (touch) {
      case "move": at(.0005, 1.22, .8, 1.5); break;
      // Small gears: one tooth slides off, the next one catches. The other way round it is the other way round.
      case "turn": at(.0005, 1.5, .42, .9); at(.016, 1.14, .8, 1.4); break;
      case "counter": at(.0005, 1.12, .5, .9); at(.017, 1.4, .72, 1.4); break;
      case "flip": at(.0005, 1.45, .4, .5); at(.015, 1.2, .6, .6); at(.032, 1.55, .75, .7); break;
      // Away it goes, and a small lock closes.
      case "hold": t.air(0, .085, [650, 1700], .9, .3, { rise: .035, side: [-.1, -.35] }); at(.07, .96, .7); at(.088, 1.42, .34, .7); break;
      case "land": t.tone(0, .055, [168, 96], .5 * weight, { rise: .002 }); at(.0005, .78, .7, 1.8); more?.(t, l, 0, .3); break;
      case "near": fall(0); break;
      case "mid": fall(1); break;
      case "far": fall(2); break;
      case "deny": t.tone(0, .065, [188, 148], .7, { rise: .006 }); t.tone(0, .04, [376, 300], .12, { rise: .006 }); break;
      // Something that glides along; it goes round for as long as a block is pushed down.
      case "slide": t.air(0, long, share => pitch * (1.9 + .25 * Math.sin(share * Math.PI * 2)), .9, .6, { rise: .001, swell: share => .9 + .1 * Math.sin(share * Math.PI * 6) }); break;
    }
  } };
}

/** What a place plays its tunes on: how high each part is, how long it rings, and how loud it is */
const bodies: Record<Theme, { parts: Parts; rough?: number; rise?: number; soft: number }> = {
  arcade: { parts: [[1, .5, .8], [2, .3, .26], [3, .16, .1]], rough: .35, rise: .005, soft: 4200 },
  sea: { parts: [[1, .5, 1], [3.93, .09, .2]], soft: 4600 },
  dojo: { parts: [[1, .8, .8], [2, .45, .36], [3.01, .22, .2], [4.02, .1, .1]], soft: 4200 },
  space: { parts: [[1, 1.1, .8], [2, .6, .2], [3.01, .3, .08]], rise: .008, soft: 4000 },
  retro: { parts: [[1, .22, 1]], rough: 1.1, rise: .003, soft: 3200 },
  cafe: { parts: [[1, .9, .9], [2, .4, .2], [4, .14, .1]], rise: .003, soft: 3800 },
  deep: { parts: [[1, .9, .9], [1.5, .5, .1], [2, .4, .14]], rise: .01, soft: 2600 },
  lodge: { parts: [[1, .9, .9], [2, .5, .26], [3, .25, .1]], rise: .004, soft: 3600 },
};
/** One note in each of these keys; what lies between is played a little faster or slower. */
export const KEYS = [57, 63, 69, 75, 81];
export function noteOf(theme: Theme, kind: number): Recipe {
  const { parts, rough = 0, rise = .0025, soft } = bodies[theme], hz = 440 * 2 ** ((KEYS[kind] - 69) / 12), long = Math.max(...parts.map(part => part[1]));
  return { long: long + .1, peak: .5, soft, play(t, l) { for (const [part, time, loud] of parts) { t.tone(0, time, hz * part, loud, { rise, rough: part === 1 ? rough : 0, side: -.12 }); t.tone(0, time * .9, hz * part * 1.0016, loud * .6, { rise, rough: part === 1 ? rough : 0, side: .18 }); } t.air(0, .012, hz * 2.5, 1, .05 + l.random() * .02, { rise: .002 }); } };
}
