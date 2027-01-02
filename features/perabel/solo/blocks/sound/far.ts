import type { Heard } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Recipe } from "@/features/perabel/solo/blocks/sound/recipes";

/** What is heard of things that happen far away in a place by themselves. */
export const heard: Record<Heard, Recipe> = {
  splash: { long: 1.1, peak: .09, soft: 3600, play(t, l) { t.air(0, .5, [800, 2200], .8, .8, { rise: .03 }); t.air(.06, .9, [2600, 1300], .7, .4, { rise: .1 }); for (let i = 0; i < 6; i++) t.bubble(.08 + l.few(0, .5), l.span(500, 1300), .2, l.side() * .4, .6); } },
  // The sea swells, the whale calls in long glides, and water streams off it
  breach: { long: 4, peak: .42, soft: 3800, play(t) { t.air(0, 1.5, [90, 460], .7, .9, { rise: .7 }); t.tone(0, 1.3, [38, 66], .8, { rise: .4 }); t.air(.8, 1.2, [700, 2600], .6, .9, { rise: .2 }); t.air(.9, 2.6, [2800, 1600], .6, .36, { rise: .3, side: [-.3, .3] }); t.tone(.75, 1.5, [176, 340], .5, { rise: .3, shake: [5, .01] }); t.tone(1.9, 1.9, [330, 150], .46, { rise: .25, shake: [4.4, .01] }); } },
  // Tons of whale fall on the water: a blow that is felt, a wall of water, and rain that comes down for a long time
  crash: { long: 3.6, peak: .7, soft: 3800, play(t, l) { t.tone(0, 1.5, [92, 27], 1.4, { rise: .008 }); t.air(0, 1.9, [1500, 240], 1.3, 1.3, { rise: .03 }); t.air(.1, 3.1, [2900, 1500], .8, .5, { rise: .12, side: [-.5, .5] }); for (let i = 0; i < 46; i++) t.bubble(.6 + l.few(0, 2.3), l.span(360, 1500), l.span(.06, .2), l.side(), .6); t.tone(1.1, 2.3, [240, 128], .16, { rise: .5 }); } },
  // The great bell of a temple, struck once: a soft blow of wood, a deep hum that beats slowly, and overtones that leave one by one
  bell: { long: 7, peak: .34, soft: 1900, play(t) { t.air(0, .22, [420, 160], .8, .5, { rise: .004 }); for (const [hz, long, loud, beat] of [[62, 6.8, 1, .35], [124.5, 5.6, .7, .6], [149, 4.4, .42, .9], [187, 3.4, .3, 1.3], [251, 2.4, .2, 1.9], [333, 1.5, .12, 2.6]]) { t.tone(0, long, hz, loud, { rise: .006 }); t.tone(0, long, hz + beat, loud * .6, { rise: .006 }); } } },
  // An engine that passes, and sinks as it goes
  ship: { long: 3, peak: .14, soft: 1500, play(t) { t.air(0, 2.9, [420, 160], .7, .9, { rise: .9 }); t.tone(0, 2.9, [96, 62], .7, { rise: .9, rough: .8 }); t.tone(.1, 2.6, [145, 93], .2, { rise: .9 }); } },
};
