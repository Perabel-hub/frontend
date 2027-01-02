import * as THREE from "three";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import { edgeAt, SAND, WATER, type Swell } from "@/features/perabel/solo/blocks/arcade/ocean";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";
import { createSpring } from "@/features/perabel/shared/effects/spring";

/** A wave on its way: how high it is, where it rises, how long it takes to the shore, and how far it runs up. */
type Roller = { high: number; from: number; time: number; up: number };
const ROLLERS: Record<number, Roller> = { 1: { high: 1, from: 44, time: 1.5, up: .45 }, 2: { high: 1.9, from: 60, time: 1.7, up: .8 }, 3: { high: 2.6, from: 74, time: 1.8, up: 1 }, 4: { high: 11, from: 150, time: 2.7, up: 1.9 } };
type Calls = { dolphins: { show(now: number, many: number, family?: boolean): void }; whale: { call(): void }; brig: { call(now: number): void }; flock: { rise(now: number, scatter: number): void } };

/** The sea plays along: everything small moves the water a little, rows send waves to the beach, and what hardly ever happens brings the animals. */
export function createSeaShow(life: Life, { flood, breaker, push, sparkle, bow }: Swell, gale: { value: number }, time: { value: number }, { dolphins, whale, brig, flock }: Calls) {
  const luck = createLuck(), ripple = createSpring(60, 7), rares = createRares([{ name: "family", level: 2, heat: .35, chance: .3, rest: 130 }, { name: "ship", level: 2, heat: .2, chance: .25, rest: 220 }, { name: "rainbow", level: 3, heat: .3, chance: .4, rest: 150 }, { name: "whale", level: 4, heat: .5, chance: .5, rest: 160 }] as const);
  let roller: Roller | null = null, t = 0, shore = 0, run = 0, glint = 0, arch = 0, wind = 0, wet = 0, sprayed = 0;
  /** The greater wave swallows the smaller one; a small one never stops a great one. */
  function send(size: number) {
    const next = ROLLERS[size], much = .45 + .55 * life.much;
    if (roller && t < roller.time && roller.high > next.high) return;
    roller = { ...next, high: next.high * much, up: next.up * much }; t = 0; breaker.value.w = luck.any() * 40;
  }
  const ring = (x: number, much: number) => life.waves.send({ from: [x, WATER, edgeAt(x) - 7], pace: 13, wide: 2.2, tail: 1.3, much, life: 1.3 });
  function sand(side: number, force: number) {
    for (let i = life.count(10 + 22 * force); i--;) { const s = luck.chance(.5 + side * .3) ? 1 : -1; life.motes.add({ look: "dot", x: s * luck.span(11, 15), y: SAND + .2, z: luck.span(-1, 2.5), vx: s * luck.span(-1, 4), vy: luck.span(2, 5 + 6 * force), vz: luck.span(-1, 3), fall: 30, drag: .3, size: luck.small(.08, .26), color: luck.pick(["#e9cf9c", "#d8b67c", "#fff0cc"]), life: luck.span(.35, .7), much: .9 }); }
  }
  /** What the crest of a wave throws up is carried on by the wind. */
  function spray(front: number, high: number, seconds: number) {
    sprayed += life.count(high * 46) * seconds;
    for (; sprayed >= 1; sprayed--) { const x = luck.span(-88, 88); life.motes.add({ look: luck.chance(.55) ? "foam" : "drop", x, y: WATER + high * luck.span(.6, .95), z: edgeAt(x) - front - luck.span(0, 3), vx: luck.span(-2, 5), vy: luck.span(3, 7 + high), vz: luck.span(6, 20), fall: 17, drag: .5, swirl: 1.5, size: luck.small(.16, .3 + high * .09), color: luck.pick(["#ffffff", "#e4f7fb", "#bfe9ef"]), life: luck.span(.7, 1.6), grown: 1.5, much: .75 }); }
  }
  return {
    feel({ kind, level, rows, side, force }: Moment) {
      const { much, still } = life, now = time.value;
      if (kind === "move" && !still) ripple.hit(side * 7 * much);
      if (kind === "turn") for (let i = life.count(6); i--;) { const s = luck.sign(), x = s * luck.span(15, 30); life.motes.add({ look: "drop", x, y: WATER + .4, z: edgeAt(x) - luck.span(1, 5), vx: side * luck.span(3, 7), vy: luck.span(5, 9), vz: 0, fall: 20, size: luck.span(.1, .2), color: "#dff6fb", life: .8, much: .8 }); }
      if (kind === "drop") { sand(side, force); ring(side * 12 + luck.bell() * 8, .5 * force * much); }
      if (kind === "start") send(1);
      if (level < 2 || kind === "safe") return;
      send(Math.min(4, Math.max(1, level === 5 ? 3 : level === 4 && rows < 4 ? 3 : Math.max(rows, level - 1))));
      if (level > 2) { glint = Math.max(glint, .55 + .15 * level); flock.rise(now, level > 4 ? 1 : 0); }
      if (rows > 3 && !still) life.later(.9, () => { wind = .9; });
      if (level === 5) {
        arch = 11; if (!still) { dolphins.show(now + .5, 6); wind = .35; }
        for (const wait of [1.1, 1.9, 2.7]) life.later(wait, () => ring(luck.span(-30, 30), .6));
        return;
      }
      const seldom = rares.pick(level, life.heat);
      if (seldom === "rainbow") arch = 16;
      if (seldom && !still) life.later(1, () => { if (seldom === "family") dolphins.show(time.value, 4, true); if (seldom === "ship") brig.call(time.value); if (seldom === "whale") whale.call(); });
    },
    step(seconds: number) {
      rares.step(seconds);
      ripple.step(seconds); push.value = ripple.at * 1.2;
      if (roller) {
        t += seconds;
        const u = Math.min(1, t / roller.time), { from, high, time: lasts, up } = roller;
        shore = from * (1 - u) ** 1.25;
        const grows = Math.min(1, u * 3.2), falls = Math.min(1, shore / 20), broken = THREE.MathUtils.smoothstep(-shore, -Math.min(70, from * .62), -from * .14);
        breaker.value.set(shore, high * grows * (.25 + .75 * falls), broken, breaker.value.w);
        if (broken > .2 && u < 1 && high > 1.5) spray(shore, breaker.value.y, seconds);
        // It rushes up the sand and runs off far more slowly.
        run = Math.max(0, t - lasts * .86);
        const climb = run < .7 ? Math.sin(run / .7 * Math.PI / 2) : Math.max(0, 1 - (run - .7) / (1.6 + up)) ** 1.5;
        flood.value.x = up * climb;
        wet = Math.max(wet, flood.value.x);
        if (u >= 1) breaker.value.y = Math.max(0, breaker.value.y - seconds * 9);
        if (run > 2.4 + up) { roller = null; breaker.value.y = flood.value.x = 0; }
      }
      wet *= Math.exp(-seconds / 9); flood.value.y = wet < .01 ? 0 : wet;
      glint *= Math.exp(-seconds / 2.6); sparkle.value += (Math.min(1.4, glint + life.heat * .75) - sparkle.value) * (1 - Math.exp(-seconds * 2.5));
      arch = Math.max(0, arch - seconds); bow.value += ((arch > 0 ? 1 : 0) - bow.value) * (1 - Math.exp(-seconds * .9)); if (bow.value < .004) bow.value = 0;
      wind *= Math.exp(-seconds * .75); gale.value += (wind - gale.value) * (1 - Math.exp(-seconds * 3));
    },
  };
}
