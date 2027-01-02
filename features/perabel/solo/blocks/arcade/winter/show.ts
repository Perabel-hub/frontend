import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import type { Fire } from "@/features/perabel/solo/blocks/arcade/winter/fire";
import { TRAILS, type Winter } from "@/features/perabel/solo/blocks/arcade/winter/night";
import type { Pine } from "@/features/perabel/solo/blocks/arcade/winter/pines";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** The northern lights over a cleared board: how long they take to unfold, how long they stay whole, how long they take to fade, and what is left of them for a while */
export const LIGHTS = { comes: 3, until: 11, goes: 6, stays: .24, rest: 45 } as const;
/** What is lit without any reason: some windows, and the first bulbs */
export const USUAL = { homes: .34, bulbs: .12 } as const;
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); }, SNOW = ["#eef4ff", "#cfdcf8", "#b9cbf0"] as const, GLOW = ["#ffd98a", "#ffb04a", "#ff8a2c"] as const;
type Parts = { life: Life; winter: Winter; fire: Pick<Fire, "heat" | "lean" | "rising">; steam: { twist: { value: number }; stir: { value: number } }; bough: Swings; deer: { call(): void; step(seconds: number): boolean }; /** The firs near the house, from which snow falls */ pines: readonly Pine[]; /** Where the fire burns and where the roof ends */ hearth: readonly [number, number, number]; eave: { from: number; to: number; y: number; z: number }; twig: readonly [number, number, number] };

/** The house answers with its fire, the forest with its snow. What is strong runs outwards from tree to tree; a series lights the bulbs and wakes the northern lights, which fill the sky only for a cleared board. */
export function createLodgeShow({ life, winter, fire, steam, bough, deer, pines, hearth, eave, twig }: Parts) {
  const luck = createLuck(), rares = createRares([{ name: "deer", level: 2, heat: .15, chance: .35, rest: 120 }, { name: "meteors", level: 3, heat: .3, chance: .4, rest: 130 }, { name: "rose", level: 3, heat: .4, chance: .4, rest: 180 }] as const);
  let lights = Infinity, series = 0, rose = Infinity, shedding = Infinity, blow = 0, kept = 0, next = 0;
  const powder = (x: number, y: number, z: number, wide: number, many: number, fast = 1) => { for (let i = life.count(many); i--;) { const clump = luck.chance(.3); life.motes.add({ look: clump ? "foam" : "smoke", x: x + luck.bell() * wide, y: y + luck.bell() * 1.2, z: z - luck.any() * 2, vx: luck.bell() * 1.4 + winter.gust.value * 5, vy: -luck.span(.5, 3) * fast, vz: 0, fall: clump ? 15 : 3.2, drag: clump ? .3 : 1.5, swirl: clump ? 0 : .8, size: clump ? luck.span(.16, .46) : luck.span(.3, 1.3), grown: clump ? .8 : 1.9, color: luck.pick(SNOW), life: clump ? luck.span(1, 1.7) : luck.span(1.3, 2.8), wait: luck.any() * .25, much: clump ? .9 : .34 }); } };
  const roof = (many: number, share: number) => { const long = (eave.to - eave.from) * share, x = luck.span(eave.from + long / 2, eave.to - long / 2); for (let i = 0; i < 3; i++) life.later(i * .12, () => powder(x + (i - 1) * long * .3, eave.y, eave.z, long * .2, many / 3, 1.5)); };
  const sparks = (many: number, strong: number) => { for (let i = life.count(many); i--;) life.motes.add({ look: luck.chance(.75) ? "ember" : "streak", x: hearth[0] + luck.bell() * 3.4, y: hearth[1] + luck.span(0, 2), z: hearth[2] + luck.span(0, 2), vx: luck.bell() * 5 * strong - 1, vy: luck.span(4, 11) * strong, vz: luck.span(0, 5) * strong, fall: luck.span(1, 7), drag: luck.span(.8, 1.6), swirl: luck.span(.4, 1.6), size: luck.small(.08, .26), long: .03, grown: .3, color: luck.pick(GLOW), cold: "#5a0c04", life: luck.span(.7, 1.9), wait: luck.any() * .2 }); };
  const star = (left = luck.span(-.42, .02), high = luck.span(.15, .28), bright = 1) => { const one = winter.trails.value[next++ % TRAILS]; one.set(left, high, 0, bright); };
  return {
    feel({ kind, level, rows, side, force, combo }: Moment) {
      const { much, still } = life;
      if (kind === "move" && !still) fire.lean.value = Math.max(-1, Math.min(1, fire.lean.value + side * .34 * much));
      if (kind === "turn" && !still) steam.twist.value = Math.max(-1.3, Math.min(1.3, steam.twist.value + (side || 1) * .8 * much));
      if (kind === "drop") { sparks(3 + 8 * force, .55 + .35 * force); fire.heat.value = Math.max(fire.heat.value, .22 * force * much); if (!still && force > .25) roof(8 + 12 * force, .3); }
      if (kind === "start") { series = 0; if (lights < LIGHTS.until) lights = LIGHTS.until; }
      if (level < 2 || kind === "safe") return;
      fire.heat.value = Math.max(fire.heat.value, Math.min(1, .45 + rows * .16) * much); steam.stir.value = Math.min(1.2, steam.stir.value + .3 + rows * .15);
      if (level === 5) {
        if (lights > LIGHTS.until) lights = 0; else lights = Math.min(lights, LIGHTS.comes); fire.heat.value = 1.3 * Math.max(.5, much); sparks(46, 1);
        for (const wait of [1.1, 2.3, 3.7]) life.later(wait, () => sparks(26, .9)); for (const [wait, left, high] of [[2.6, -.40, .25], [4.6, .02, .23], [6.9, -.36, .2]]) life.later(wait, () => star(left, high, 1.15));
        if (!still) { shedding = 0; blow = .6 * much; }
        return;
      }
      // Each clear of a series lights some more bulbs, and from the third on the sky begins to shine.
      series = combo > 1 ? Math.min(1, Math.max(series, (combo - 1) * .17)) : series;
      if (rows === 2 && !still) { bough.hit(.8 * much, 1); powder(twig[0], twig[1], twig[2], 4, 26); blow = Math.max(blow, .3 * much); }
      if (rows > 2 && !still) { blow = (rows > 3 ? 1 : .85) * much * (luck.chance(.5) ? 1 : -1); bough.hit(much, blow); life.later(.3, () => powder(twig[0], twig[1], twig[2], 5, 30)); }
      if (rows > 3) {
        sparks(40, 1); if (!still) { shedding = 0; roof(70, 1); life.later(.5, () => roof(40, .6)); }
        // Snow comes down from one fir after another, as the front reaches it.
        if (!still) for (const [x, y, z, size] of pines) { const away = Math.hypot(x + 7, z + 40); if (away < 95) life.later(.1 + away / 62, () => { powder(x, y + size * .75, z, size * .1, 9, 1.2); powder(x, y + size * .4, z, size * .22, 15); }); }
      }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(1, () => { if (seldom === "rose") rose = 0; if (seldom === "meteors") for (let i = 0; i < 9; i++) life.later(i * .55 + luck.any() * .3, () => star(undefined, undefined, luck.span(.6, 1.1))); if (seldom === "deer" && !still) deer.call(); });
    },
    step(seconds: number) {
      rares.step(seconds); let any = deer.step(seconds); const ease = (rate: number) => Math.exp(-seconds * rate), { aurora, odd, gust, carried, shed, homes, bulbs, trails } = winter;
      fire.lean.value *= ease(2.2); fire.heat.value *= ease(.8); steam.twist.value *= ease(1.5); steam.stir.value *= ease(1); blow *= ease(.55); for (const one of [fire.lean, fire.heat, steam.twist, steam.stir]) { if (Math.abs(one.value) < .004) one.value = 0; any ||= one.value !== 0; }
      if (Math.abs(blow) < .004) blow = 0; gust.value += (blow - gust.value) * (1 - ease(3.5)); if (Math.abs(gust.value) < .003 && !blow) gust.value = 0; carried.value += gust.value * 26 * seconds; any ||= gust.value !== 0;
      // The front runs over the forest, and then snow gathers on the boughs again.
      if (shedding < 40) { shedding += seconds; any = true; shed.value.set(shedding * 62, shedding < 40 ? (1 - smooth((shedding - 14) / 26)) * .92 : 0); }
      const whole = LIGHTS.until + LIGHTS.goes + LIGHTS.rest; let sky = 0, homely = 0;
      if (lights < whole) { lights = Math.min(whole, lights + seconds); any = true; const fades = smooth((lights - LIGHTS.until) / LIGHTS.goes); sky = smooth(lights / LIGHTS.comes) * (1 - (1 - LIGHTS.stays) * fades) * (1 - smooth((lights - LIGHTS.until - LIGHTS.goes) / LIGHTS.rest)); homely = smooth((lights - .5) / 3.6) * (1 - smooth((lights - LIGHTS.until - LIGHTS.goes) / LIGHTS.rest)); }
      let colours = 0; if (rose < 13) { rose += seconds; any = true; colours = smooth(rose / 2.5) * (1 - smooth((rose - 9) / 4)); }
      series *= ease(1 / 24); if (series < .004) series = 0; any ||= series > 0;
      const faint = Math.max(0, series - .2) * .55; kept += (Math.max(sky, faint, colours * .7) - kept) * (1 - ease(2.4)); if (kept < .002) kept = 0; aurora.value = kept; odd.value = colours > 0 ? Math.max(0, colours * (1 - sky)) : 0;
      homes.value += (USUAL.homes + (1.05 - USUAL.homes) * Math.max(homely, series * .5) - homes.value) * (1 - ease(1.8)); bulbs.value += (USUAL.bulbs + (1.05 - USUAL.bulbs) * Math.max(homely, Math.min(1, series * 1.3)) - bulbs.value) * (1 - ease(1.8));
      for (const one of trails.value) if (one.z < 1) { one.z = Math.min(9, one.z + seconds * (life.still ? .6 : 1)); any = true; }
      return [bough.step(seconds), any, kept > 0].some(Boolean);
    },
  };
}
