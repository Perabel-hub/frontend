import * as THREE from "three";
import { createDebris } from "@/features/perabel/solo/blocks/arcade/fx/debris";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { createFeast } from "@/features/perabel/solo/blocks/arcade/hall/feast";
import { seatAt, SEATS, type Neon } from "@/features/perabel/solo/blocks/arcade/hall/neon";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { NEON } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** How fast light and news travel through the hall, in units a second */
const PACE = 170;
const GOLD = "#ffc23a", far = Array.from({ length: SEATS }, (_, seat) => { const { x, z } = seatAt(seat); return Math.hypot(x, z); });
/** The nearest machines wake up first. */
const order = far.map((way, seat) => ({ way, seat })).sort((a, b) => a.way - b.way).map(({ seat }) => seat), rank = far.map((_, seat) => order.indexOf(seat));
/** The two whose screens are best seen beside the board */
const BESIDE = [1, 5, 2, 4];

/** The whole hall plays along: machines wake up one by one while the player does well, and go back to sleep slowly. */
export function createHallShow(hall: THREE.Group, { life, neon, feast, machines, swings, lamps, floor }: { life: Life; neon: Neon; feast: ReturnType<typeof createFeast>; machines: { shake(much: number): void; play(seconds: number): void; step(seconds: number): boolean }; swings: Swings; lamps: THREE.PointLight[]; floor: number }) {
  const { lit, feast: party, uniforms } = neon, luck = createLuck(), flash = new Float32Array(SEATS), base = new Float32Array(SEATS).fill(1), until = new Float32Array(SEATS), usual = lamps.map(lamp => lamp.intensity);
  const rares = createRares([{ name: "hidden", level: 2, heat: .3, chance: .3, rest: 150 }, { name: "token", level: 3, heat: .2, chance: .4, rest: 120 }, { name: "pattern", level: 4, heat: .4, chance: .5, rest: 110 }] as const);
  const tokens = createDebris(hall.parent!, { coin: 110 }, { from: [-.35, .8, .6], sun: 0xffe6c0, sky: 0x8a6cff, ground: 0x3a1a5c }), air = { turn: { value: 0 }, gold: { value: 0 } };
  let clock = 0, hidden = 0, dark = 0, dim = 1, chase = 0, whirl = 0, drawn = 0, waiting = 0;
  const celebrate = (seat: number, seconds: number, wait = 0) => life.later(wait, () => { until[seat] = Math.max(until[seat], clock + seconds); flash[seat] = Math.max(flash[seat], .9); });
  const light = (much: number, seats: readonly number[] = order) => { for (const seat of seats) life.later(far[seat] / PACE, () => { flash[seat] = Math.max(flash[seat], much); }); };
  /** Light runs out from the machine of the player over the floor and up the walls. */
  const wave = (tone: string, much: number, wait = 0) => life.waves.send({ from: [0, floor, 2], pace: PACE, wide: 15, tail: 2.4, much, tone: new THREE.Color(tone).getHex(), life: 1.5, wait });
  const dots = (many: number, wait = 0) => {
    // Bright dots rise between the machines on both sides, never in front of the board.
    for (let i = life.count(many); i--;) { const side = luck.sign(), z = luck.span(-96, -18); life.motes.add({ look: luck.chance(.3) ? "star" : "pixelight", x: side * luck.span(26, 88), y: floor + luck.span(2, 30), z, vx: side * luck.span(-3, 6), vy: luck.span(10, 26), vz: luck.bell() * 4, drag: 1.1, swirl: 2, size: luck.small(.35, 1), color: luck.pick(NEON), life: luck.span(.9, 1.9), wait: wait + Math.abs(z) / PACE + luck.any() * .25, grown: .2, much: .8 }); }
  };
  const token = (side: number, wait: number, special = false) => {
    const x = side * luck.span(13, 15), y = floor + luck.span(20, 34), size = special ? 2.6 : luck.span(.8, 1.15);
    tokens.add({ shape: "coin", stuff: "gold", x, y, z: luck.span(-6, 6), vx: side * luck.span(10, special ? 16 : 34), vy: luck.span(16, 36), vz: luck.span(-30, 2), fall: 62, drag: .12, size, spin: luck.span(1, 3.4), color: luck.pick(special ? ["#ffdf70"] : [GOLD, "#ffcf5a", "#f5a623"]), life: luck.span(2.6, 4), wait, grown: 1, floor: { y: floor + .35 * size, bounce: luck.span(.34, .55), slide: .72, most: special ? 5 : 3 } });
  };
  function jackpot() {
    dark = .55;
    life.later(.5, () => { chase = 4.2; uniforms.chase.value.z = 0; whirl = 1; });
    wave(GOLD, 1.5, .5); wave("#3dffd8", 1.2, .85); wave(GOLD, .9, 1.5);
    for (let seat = 0; seat < SEATS; seat++) celebrate(seat, 3.8, .55);
    life.later(.5, () => { machines.play(3.2); machines.shake(1); swings.hit(1); });
    for (let i = life.count(64); i--;) token(i % 2 ? 1 : -1, .5 + luck.any() * 1.5);
    for (let i = life.count(420); i--;) { const side = luck.sign(); life.motes.add({ look: "pixel", x: side * luck.span(17, 92), y: floor + luck.span(74, 100), z: luck.span(-110, 6), vx: luck.bell() * 4, vy: -luck.span(4, 12), vz: luck.bell() * 4, fall: 16, drag: 1.15, swirl: 3, spin: luck.bell() * 5, size: luck.span(.35, .75), color: luck.pick([...NEON, GOLD, GOLD]), life: luck.span(2.8, 4.4), wait: .5 + luck.any() * 1.6, grown: .9 }); }
    dots(90, .5);
  }
  function rare(name: "hidden" | "token" | "pattern") {
    if (name === "hidden") { hidden = 9; celebrate(luck.pick(BESIDE), 8.5); }
    if (name === "pattern") { chase = Math.max(chase, 6); uniforms.chase.value.z = 1; }
    if (name === "token") { const side = luck.sign(); token(side, .1, true); for (let i = life.count(26); i--;) life.motes.add({ look: "star", x: side * luck.span(14, 34), y: floor + luck.span(3, 30), z: luck.span(-20, 4), vx: side * 3, vy: luck.span(2, 9), vz: 0, drag: 1, size: luck.small(.4, 1.3), color: GOLD, life: luck.span(.8, 1.8), wait: luck.any() * 1.5, much: .8 }); }
  }
  return {
    air,
    feel({ kind, level, rows, force, combo }: Moment) {
      const { much, still } = life;
      if (kind === "start") { wave(NEON[0], .55 * much); light(.5 * much); }
      if (kind === "drop" && !still) { machines.shake(force * .55 * much); swings.hit(force * much); }
      if (kind === "over") { flash.fill(0); until.fill(0); }
      if (level < 2 || kind === "safe") return;
      if (level === 5) return jackpot();
      if (rows === 2 || level > 2) for (const [i, seat] of BESIDE.slice(0, rows === 2 ? 2 : 4).entries()) celebrate(seat, level > 2 ? 1.1 : .55, i * .05);
      if (rows === 2) flash[1] = flash[5] = .7 * much;
      if (level === 3) { light(.75 * much); wave(NEON[combo % 5], .75 * much); }
      if (level === 4) {
        wave(NEON[0], 1.25 * much); wave(NEON[1], .9 * much, .28);
        for (let seat = 0; seat < SEATS; seat++) celebrate(seat, 2.1, far[seat] / PACE);
        if (!still) { machines.play(1.6); swings.hit(.9); }
        dots(70);
      }
      const seldom = rares.pick(level, life.heat);
      if (seldom && !still) life.later(.6, () => rare(seldom));
    },
    /** Returns whether something still answers. */
    step(seconds: number, resting: boolean) {
      clock += seconds;
      rares.step(seconds);
      const awake = life.heat * (SEATS + 1), ease = 1 - Math.exp(-seconds * 2.2);
      let any = false, busy = false;
      for (let seat = 0; seat < SEATS; seat++) {
        flash[seat] *= Math.exp(-seconds * 1.9);
        // While the menu is open the hall is seen as it is best.
        const goal = resting ? 1 : rank[seat] < awake ? 1.3 : .82;
        base[seat] += (goal - base[seat]) * ease;
        lit[seat] = base[seat] + flash[seat];
        const on = until[seat] > clock ? 1 : 0;
        party[seat] += Math.sign(on - party[seat]) * Math.min(Math.abs(on - party[seat]), seconds * 3.4);
        if (party[seat] > 0) any = true;
        if (flash[seat] > .02 || Math.abs(goal - base[seat]) > .01) busy = true;
      }
      dark = Math.max(0, dark - seconds);
      dim += ((dark > 0 ? .36 : 1) - dim) * (1 - Math.exp(-seconds * (dark > 0 ? 7 : 3.2)));
      uniforms.dim.value = dim;
      lamps.forEach((lamp, i) => { lamp.intensity = usual[i] * dim * (1 + .35 * life.heat); });
      chase = Math.max(0, chase - seconds);
      const run = uniforms.chase.value;
      run.x += ((chase > 0 ? 1 : 0) - run.x) * (1 - Math.exp(-seconds * 3)); run.y += seconds * 5.2;
      if (run.x < .003) run.x = 0;
      whirl *= Math.exp(-seconds * .55); if (whirl < .01) whirl = 0;
      air.turn.value += seconds * .31 * (1 + 7 * whirl); air.gold.value = whirl;
      hidden = Math.max(0, hidden - seconds);
      if (any && clock - drawn > .05) { drawn = clock; feast.draw(clock, hidden > 0); }
      waiting = tokens.step(seconds) ? 1 : 0;
      return [machines.step(seconds), swings.step(seconds), waiting > 0, busy, any, chase > 0, run.x > 0, whirl > 0, dark > 0].some(Boolean);
    },
  };
}
