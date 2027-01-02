import * as THREE from "three";
import type { Play, Theatre } from "@/features/perabel/games/table-game/theatre";
import { bonus, type Spot } from "@/features/perabel/games/yacht/effects/combinations/bonus";
import { choice } from "@/features/perabel/games/yacht/effects/combinations/choice";
import { fourOfAKind } from "@/features/perabel/games/yacht/effects/combinations/four-of-a-kind";
import { fullHouse, parted } from "@/features/perabel/games/yacht/effects/combinations/full-house";
import { largeStraight } from "@/features/perabel/games/yacht/effects/combinations/large-straight";
import { numbers } from "@/features/perabel/games/yacht/effects/combinations/numbers";
import { runOf, smallStraight } from "@/features/perabel/games/yacht/effects/combinations/small-straight";
import { yacht } from "@/features/perabel/games/yacht/effects/combinations/yacht";
import { createCamera } from "@/features/perabel/games/yacht/effects/core/camera-controller";
import { meeting, type YachtCue } from "@/features/perabel/games/yacht/effects/core/cue";
import { createDebris } from "@/features/perabel/games/yacht/effects/core/debris";
import { createDiceRig } from "@/features/perabel/games/yacht/effects/core/dice-rig";
import { createTimeline, easeIn, easeOut, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { between, col, FLOOR, shine, spill, tail, TRAY, v3, type Combination, type Kit } from "@/features/perabel/games/yacht/effects/core/kit";
import { createLighting } from "@/features/perabel/games/yacht/effects/core/lighting-controller";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { createTitles } from "@/features/perabel/games/yacht/effects/core/titles";
import { createWarp } from "@/features/perabel/games/yacht/effects/core/warp";
import { PAIR_PINK, paletteOf, PRISM, THREE_BLUE } from "@/features/perabel/games/yacht/effects/presets/colors";
import { createLevel } from "@/features/perabel/games/yacht/effects/presets/quality";
import { FLIGHT, LEAD, leaveAt, ZERO_FALL } from "@/features/perabel/games/yacht/effects/presets/timings";
import { POINTS, TITLES } from "@/features/perabel/games/yacht/effects/presets/titles";
import { distortion } from "@/features/perabel/games/yacht/effects/shaders/distortion";
import { cellPlace } from "@/features/perabel/games/yacht/yacht-board";

const COMBINATIONS: Record<string, Combination> = { ones: numbers, twos: numbers, threes: numbers, fours: numbers, fives: numbers, sixes: numbers, choice, fourKind: fourOfAKind, fullHouse, smallStraight, largeStraight, yacht };
const FACES = ["ones", "twos", "threes", "fours", "fives", "sixes"];
/** An interrupted show is gone after this long. */
const CUT_MS = 110, TAP_MS = 260;
/** Where the button for the score sheet lies, which the points fly to when the sheet itself cannot be seen. */
const AWAY = v3(2.6, 0.75, 3.12);

/** Which dice count for a line. */
function usedFor(category: string, dice: number[]) {
  const face = FACES.indexOf(category) + 1;
  if (face) return dice.map((n) => n === face);
  const most = [...dice].sort((a, b) => dice.filter((n) => n === b).length - dice.filter((n) => n === a).length)[0];
  if (category === "fourKind") return dice.map((n) => n === most);
  const run = category === "smallStraight" ? runOf(dice, 4) : category === "largeStraight" ? runOf(dice, 5) : null;
  return dice.map((_, i) => run ? run.includes(i) : true);
}
/** The colours of the lights between the sheet and the dice. */
const strands = (category: string) => category === "fullHouse" ? [THREE_BLUE, PAIR_PINK] : category === "largeStraight" ? PRISM : category === "yacht" || category === "bonus" ? [paletteOf(category).main, paletteOf(category).pale, "#ff9d2e"] : [paletteOf(category).main, paletteOf(category).pale];

type Run = { show: NonNullable<YachtCue["show"]>; start: number; made: ReturnType<Combination>; cues: ReturnType<typeof createTimeline>; gone: number | null; stores: THREE.Vector3[][]; landed: boolean };

/** All shows of Yacht on one table. Everything they need is made once and used again. */
export function openTheatre(theatre: Theatre): Play {
  const { stage, whole } = theatre, still = stage.reducedMotion, level = createLevel(stage.graphics, stage.compact);
  const particles = createParticles(whole, level.rich ? 1300 : 620, FLOOR), debris = createDebris(whole, level.rich ? 90 : 46, FLOOR, level.rich), strips = createStrips(whole, 4200), sheets = createSheets(whole, 90);
  const camera = createCamera(still), light = createLighting(whole, level.rich, stage.mood), warp = createWarp(still), rig = createDiceRig(theatre), titles = createTitles(whole, level.letters);
  if (level.post) stage.bend(distortion, warp.uniforms);
  const kit: Kit = { level, particles, debris, strips, sheets, camera, light, warp, rig, titles, facing: new THREE.Quaternion(), eye: new THREE.Vector3(), time: 0 };
  let cue: YachtCue | null = null, run: Run | null = null, seen = "", tap: { at: number; category: string; id: string } | null = null, before = 0, warm = 3, hover = "", lifted = "", glow = 0, flying = false;
  const falls = Array.from({ length: 5 }, () => ({ high: 0, sinking: false })), ripples: { at: THREE.Vector3; start: number }[] = [];
  /** The cell of a line in somebody's column, seen from the shaken table. */
  function cell(id: string, column: number): Spot | null {
    const place = cellPlace(id, column, cue?.columns ?? 1), at = v3();
    return place && theatre.page(place.x, place.z, at) ? { at: at.setY(at.y + 0.05), w: place.w / 2, d: place.d / 2 } : null;
  }
  function begin(show: Run["show"]) {
    particles.clear(); debris.clear(); lifted = "";
    camera.begin(show.category);
    rig.numbers(show.dice); rig.begin();
    const { category, points } = show, lead = category === "bonus" ? 0 : LEAD;
    const made = category === "bonus" ? bonus(kit, (id) => cell(id, show.column)) : points ? COMBINATIONS[category]?.(kit, show) ?? choice(kit, show) : nothing(show);
    if (TITLES[category] && points) titles.write(0, TITLES[category]);
    if (points && POINTS[category]) titles.write(1, { ...POINTS[category], text: `+${points}` });
    const extra = points && !still ? [[lead + leaveAt(category), () => scatter(made.points.at, category)] as [number, () => void]] : [];
    run = { show, start: performance.now(), made, cues: createTimeline(still ? [] : [...made.cues.map(([at, go]): [number, () => void] => [at + (points ? lead : 0), go]), ...extra]), gone: null, stores: Array.from({ length: 8 }, () => []), landed: false };
  }
  /** Nothing is won: some grey dust falls from the line, and the cell is locked. */
  function nothing({ category, column }: Run["show"]): Run["made"] {
    return {
      points: { at: v3(), high: 0, from: 1e9 },
      cues: [[40, () => { const spot = cell(category, column); for (let i = 0, count = level.much(18, 10); i < count; i++) { const at = spot?.at ?? AWAY, p = particles.send(i % 3 ? "mote" : "smoke", at.x + between(-0.5, 0.5), at.y + 0.1, at.z); p.solid = true; p.velocity.set(between(-0.5, 0.5), between(0.1, 0.5), between(0.3, 1)); p.drag = 2; p.lifetime = between(0.3, 0.6); p.startScale = i % 3 ? between(0.02, 0.045) : between(0.1, 0.2); p.color.set("#8c8e96"); p.endColor.set("#55575f"); p.opacity = 0.55; p.brightness = 1; } }]],
      draw(t) {
        const spot = cell(category, column), grey = paletteOf("zero").main;
        if (!spot) return;
        const closed = easeOut(part(t, ZERO_FALL - 60, ZERO_FALL + 60)) * (1 - smooth(part(t, 330, 460)));
        sheets.draw("lock", spot.at, { size: spot.w, tall: spot.d, color: col(grey), alpha: 0.85, more: [closed * 1.02, part(t, 210, 400), 1], dark: true });
        sheets.draw("frame", spot.at, { size: spot.w, tall: spot.d, color: col(grey), alpha: held(t, 0, 80, 300, 460) * 0.5, more: [0.7, 0, 0, 0] });
      },
    };
  }
  /** The points fall apart into light just before they leave. */
  function scatter(at: THREE.Vector3, category: string) {
    const names = strands(category), count = category === "yacht" ? level.much(90, 40) : level.much(34, 16);
    for (let i = 0; i < count; i++) { const p = particles.send(i % 4 ? "mote" : "star", at.x + between(-0.8, 0.8), at.y + between(-0.2, 0.25), at.z + between(-0.1, 0.1)); p.velocity.set(between(-1.4, 1.4), between(-0.3, 1.4), between(-0.6, 0.6)); p.drag = 2.4; p.turbulence = 2.6; p.lifetime = between(0.25, 0.6); p.startScale = i % 4 ? between(0.02, 0.045) : between(0.08, 0.15); p.color.set(names[i % names.length]); p.twinkle = between(3, 7); p.brightness = 2.2; }
  }
  const from = v3(), goal = v3(), way = v3();
  /** A curve from one place to another that rises and swings out. Several strands twine round each other. */
  function curve(a: THREE.Vector3, b: THREE.Vector3, u: number, n: number, count: number, high: number, to: THREE.Vector3) {
    to.lerpVectors(a, b, u);
    const rise = Math.sin(Math.PI * u), twist = u * 9 + n / count * 6.283, off = count > 1 ? 0.2 * rise : 0;
    way.subVectors(b, a).normalize();
    to.y += rise * high + Math.sin(twist) * off;
    to.x += -way.z * (rise * 0.7 + Math.cos(twist) * off); to.z += way.x * (rise * 0.7 + Math.cos(twist) * off);
    return to;
  }
  function flight({ show: { category, points, column, dice }, made, stores }: Run, t: number) {
    if (!points) return;
    const names = strands(category), spot = cell(category, column), end = goal.copy(spot?.at ?? AWAY), lead = category === "bonus" ? 0 : LEAD;
    if (lead && t < LEAD + 40) {
      const used = usedFor(category, dice), some = rig.dice.filter((_, i) => used[i]);
      some.forEach((die, n) => { const at = tail(kit, (s, to) => curve(end, die.base, easeIn(part(s, n * 8, LEAD), 1.5), 0, 1, 1.1 + n * 0.14, to), t, 90, { color: col(names[n % names.length]), width: 0.1, alpha: 1 - part(t, LEAD, LEAD + 40), power: 1.6, steps: 12 }, stores[n]); shine(kit, "glow", at, 0.34, col(names[n % names.length]), 1 - part(t, LEAD, LEAD + 40), [], 1.6); });
    }
    const leave = lead + leaveAt(category), u = part(t, leave, leave + FLIGHT), { at, high, from: since } = made.points;
    if (high && t > lead + since) {
      const come = part(t, lead + since, lead + since + 150), swell = smooth(part(t, leave - 90, leave)), away = part(t, leave, leave + 170);
      titles.draw(1, kit.facing, { at: from.set(at.x, at.y + 0.12 * easeOut(come), at.z), high: high * (0.55 + 0.45 * easeOut(come) + 0.14 * swell - 0.3 * away), shown: easeOut(come) * 2, shine: part(t, lead + since + 120, leave), glow: 0.7 + swell * 0.5, gone: away, time: kit.time });
    }
    if (u > 0 && u < 1 + 1e-6 && t < leave + FLIGHT + 110) {
      const big = category === "yacht" ? 1.7 : 1, left = 1 - part(t, leave + FLIGHT, leave + FLIGHT + 110);
      names.forEach((name, n) => { const head = tail(kit, (s, to) => curve(at, end, easeIn(part(s, leave + n * 10, leave + FLIGHT), 1.7), n, names.length, 1.3, to), t, 190, { color: col(name), width: 0.13 * big, alpha: left, power: 1.7, steps: 18, seed: n * 0.3 }, stores[n]); if (u < 1) { shine(kit, "glow", head, 0.42 * big, col(name), 1, [], 1.7); if (!still && Math.random() < (level.rich ? 0.8 : 0.4)) { const p = particles.send("mote", head.x, head.y, head.z); p.velocity.set(between(-0.5, 0.5), between(-0.5, 0.3), between(-0.5, 0.5)); p.drag = 2; p.gravity = 0.8; p.lifetime = between(0.2, 0.55); p.startScale = between(0.02, 0.045); p.color.set(name); p.brightness = 2.2; } } });
    }
  }
  /** The line lights up when the points arrive in it. */
  function arrive(now: Run, t: number) {
    const { show: { category, points, column } } = now, lead = category === "bonus" ? 0 : LEAD, at = lead + leaveAt(category) + FLIGHT;
    if (!points || t < at) return;
    const spot = cell(category, column), total = cell("total", column), { main, pale } = paletteOf(category), fine = ["yacht", "bonus", "largeStraight", "fourKind", "fullHouse"].includes(category) ? 1.4 : 1, place = spot?.at ?? AWAY;
    if (!now.landed) {
      now.landed = true;
      for (let i = 0, count = still ? 0 : level.much(26 * fine, 12); i < count; i++) { const a = i / count * 6.283, p = particles.send(i % 4 ? "mote" : "star", place.x + Math.cos(a) * (spot?.w ?? 0.5), place.y + 0.05, place.z + Math.sin(a) * 0.25), out = between(0.3, 1.5); p.velocity.set(Math.cos(a) * out, between(0.3, 1.5), Math.sin(a) * out); p.drag = 3; p.lifetime = between(0.25, 0.65); p.startScale = i % 4 ? between(0.02, 0.04) : 0.12; p.color.set(i % 2 ? main : pale); p.twinkle = 6; p.brightness = 2.1; }
    }
    const u = part(t, at, at + 320), on = held(t, at, at + 50, at + 330, at + 640);
    if (spot) { sheets.draw("frame", spot.at, { size: spot.w + 0.06, tall: spot.d + 0.05, color: col(main), alpha: on * fine, more: [1, t / 620, 0.5 * (1 - u), 1], power: 1.2 }); if (total) sheets.draw("frame", total.at, { size: total.w, tall: total.d, color: col(pale), alpha: held(t, at + 140, at + 220, at + 420, at + 640) * 0.6, more: [0.8, t / 620, 0.15, 0.5] }); }
    sheets.draw("ring", place, { size: 0.3 + easeOut(u) * 1.3 * fine, color: col(main), alpha: (1 - u) * 0.9, power: 1.3, more: [0.78, 0.1, 0.2] });
    shine(kit, "flare", place, 1.7 * fine, col(pale), 1 - part(t, at, at + 220));
  }
  /** While the mouse is over a line, the dice that count for it are lit, and so is the line. */
  function point(seconds: number) {
    const id = !run && cue && Object.keys(cue.offers).length ? theatre.pointed()?.replace(/^line-/, "") ?? "" : "", on = cue?.offers[id] !== undefined;
    if (on) {
      const points = cue!.offers[id], text = `${id}/${points}`;
      // The number of the line is lifted from the sheet and becomes a little larger.
      if (text !== lifted && points && POINTS[id]) titles.write(1, { way: 0, low: "#5a2a00", mid: "#a34f00", high: "#c76a10", aura: paletteOf(id).main, text: String(points) });
      hover = id; lifted = text;
    }
    const last = glow;
    glow = still ? Number(on) : Math.min(1, Math.max(0, glow + (on ? 1 : -1) * seconds / 0.14));
    if (!run && (!glow || !cue?.offers[hover])) titles.hide();
    if (!cue || !glow || !hover) return glow !== last;
    const much = smooth(glow), won = !!cue.offers[hover], { main, pale } = paletteOf(won ? hover : "zero"), used = usedFor(hover, cue.dice), halves = hover === "fullHouse" && won ? parted(cue.dice) : null, spot = cell(hover, cue.column);
    if (won) rig.dice.forEach((die, i) => { if (!used[i]) return; const color = col(halves ? halves.three.includes(i) ? THREE_BLUE : PAIR_PINK : main); die.tone.copy(color); die.rim = Math.max(die.rim, much * 0.9); spill(kit, die.at.x, die.at.z, 1.45, color, much * 1.1, 1.3); });
    if (spot) sheets.draw("frame", spot.at, { size: spot.w, tall: spot.d, color: col(won ? pale : main), alpha: much * 0.9, more: [1, still ? 0 : kit.time * 0.5, 0.22, Number(won) * 0.5] });
    if (spot && won) {
      sheets.draw("frame", spot.at, { size: spot.w * 0.94, tall: spot.d * 0.9, color: col("#fff0b8"), alpha: Math.min(1, much * 1.4), more: [0, 0, 1, 0], dark: true });
      titles.draw(1, kit.facing, { at: v3(spot.at.x, spot.at.y + 0.1, spot.at.z), high: 0.62 + 0.16 * much, shown: 2, gone: 0, glow: 0.1, time: 0 });
    }
    return true;
  }
  /** The line gives way under the finger and a small wave of light runs out from it. */
  function press(now: number) {
    if (!tap) return false;
    const t = now - tap.at, spot = cell(tap.category, cue?.column ?? 0), { main, pale } = paletteOf(tap.category);
    if (t > TAP_MS) { tap = null; return true; }
    if (spot) { sheets.draw("frame", spot.at, { size: spot.w * (1 - 0.04 * Math.sin(Math.PI * part(t, 0, 100))), tall: spot.d, color: col(main), alpha: 1 - part(t, 140, TAP_MS), more: [1, t / 260, 0.3, 1] }); sheets.draw("ring", spot.at, { size: 0.2 + easeOut(part(t, 0, TAP_MS)) * 1.1, color: col(pale), alpha: 1 - part(t, 60, TAP_MS), more: [0.78, 0.08, 0] }); }
    return true;
  }
  /** Dice that come down in the tray throw up a little dust. */
  function touch(now: number) {
    let busy = false;
    rig.dice.forEach((die, i) => {
      const here = theatre.lies(`die-${i}`), fall = falls[i], y = here?.at.y ?? 0, sinking = y < fall.high - 0.02;
      if (here?.moving && fall.sinking && !sinking && y < 0.95 && !still) {
        for (let n = 0, count = level.much(5, 3); n < count; n++) { const a = n / count * 6.283 + Math.random(), p = particles.send("smoke", here.at.x + Math.cos(a) * 0.45, FLOOR + 0.05, here.at.z + Math.sin(a) * 0.45); p.solid = true; p.velocity.set(Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9); p.drag = 4; p.lifetime = between(0.2, 0.42); p.startScale = 0.1; p.endScale = 0.3; p.color.set("#d9a48e"); p.endColor.set("#a0604e"); p.opacity = 0.16; p.brightness = 1; }
        if (ripples.length < 8) ripples.push({ at: v3(here.at.x, FLOOR + 0.02, here.at.z), start: now });
      }
      fall.sinking = sinking; fall.high = y;
    });
    for (let i = ripples.length - 1; i >= 0; i--) { const u = (now - ripples[i].start) / 260; if (u >= 1) { ripples.splice(i, 1); continue; } busy = true; sheets.draw("ring", ripples[i].at, { size: 0.6 + u * 0.7, color: col("#ffd9a8"), alpha: (1 - u) * 0.2, more: [0.78, 0.1, 0] }); }
    return busy;
  }
  /** Without movement: the dice and the line light up, and that is all. */
  function calm({ show: { category, points, column, dice } }: Run, t: number) {
    const on = held(t, 0, 200, 700, 1200), { main } = paletteOf(points ? category : "zero"), used = usedFor(category, dice), halves = category === "fullHouse" ? parted(dice) : null, spot = cell(category, column);
    if (points && category !== "bonus") rig.dice.forEach((die, i) => { if (!used[i]) return; die.tone.set(halves ? halves.three.includes(i) ? THREE_BLUE : PAIR_PINK : main); die.rim = on; die.pips = on * 0.7; spill(kit, die.at.x, die.at.z, 1.5, die.tone, on * 0.7); });
    if (TITLES[category] && points) titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.4, TRAY.z), high: category === "yacht" ? 2.9 : 1.35, shown: 2, gone: 1 - on, glow: 0.6, time: 0 });
    if (spot) sheets.draw("frame", spot.at, { size: spot.w, tall: spot.d, color: col(main), alpha: on, more: [1, 0, 0.3, 0] });
  }

  for (const warming of [titles, rig]) warming.warm();
  return {
    view: camera.now,
    update(next, first) {
      cue = (next ?? null) as YachtCue | null;
      const show = cue?.show ?? null;
      if (cue && !show) rig.numbers(cue.dice);
      if (cue?.tap && cue.tap.id !== tap?.id) { if (!first) tap = { at: performance.now(), category: cue.tap.category, id: cue.tap.id }; }
      if (show && show.id !== seen) { seen = show.id; if (!first) begin(show); }
      // The next throw does not wait for the end of a show.
      else if (!show && run && run.gone === null) run.gone = performance.now();
      stage.invalidate();
    },
    step(now) {
      const gap = before ? now - before : 0, seconds = Math.min(0.05, gap / 1000), shown = stage.camera();
      before = now;
      kit.time += still ? 0 : seconds;
      if (warm > 0) { warm--; titles.write(0, TITLES.yacht); titles.warm(); rig.warm(); if (!warm) titles.hide(); stage.invalidate(); }
      kit.facing.copy(shown.quaternion);
      kit.eye.copy(shown.position); whole.worldToLocal(kit.eye);
      sheets.begin(kit.time); strips.begin(kit.eye, kit.time); light.begin(); warp.begin(shown, whole, kit.time); rig.begin();
      if (warm > 0) { sheets.draw("glow", v3(0, -5, 0), { size: 0.001, color: col("#fff") }); sheets.draw("glow", v3(0, -5, 0), { size: 0.001, color: col("#fff"), over: true }); sheets.draw("shade", v3(0, -5, 0), { size: 0.001, color: col("#000"), dark: true }); strips.draw([v3(0, -5, 0), v3(0, -5.01, 0)], { look: "line", color: col("#fff"), width: 0.001 }); if (warm === 2) { for (const solid of [true, false]) { const p = particles.send("mote", 0, -1, 0); p.solid = solid; p.startScale = 0.001; p.lifetime = 0.05; } const one = debris.send("splinter", "metal", 0, -1, 0); one.size = 0.001; one.life = 0.05; one.bounce = 0; } }
      let busy = warm > 0;
      if (run) {
        level.note(gap);
        const t = now - run.start, lead = run.show.category === "bonus" || !run.show.points ? 0 : LEAD;
        if (run.gone !== null) { if (now - run.gone > CUT_MS) { run = null; titles.hide(); camera.rest(); particles.clear(); debris.clear(); } else busy = true; }
        if (run && run.gone === null) {
          if (still) calm(run, t);
          else { run.cues.to(t); if (t >= lead) run.made.draw(t - lead); flight(run, t); arrive(run, t); }
          // The page puts an end to it; until then the last light may fade.
          busy = true;
        }
        if (run) { from.copy(run.made.points.at); if (!run.made.points.high) from.set(TRAY.x, 2, TRAY.z); const { x, y } = warp.see(from); meeting.x = x; meeting.y = 1 - y; meeting.seen = true; }
      }
      if (point(seconds)) busy = true;
      if (press(now)) busy = true;
      if (touch(now)) busy = true;
      const flow = camera.flow(seconds);
      flying = particles.step(flow); if (debris.step(flow)) flying = true;
      debris.light(light.main.position, light.main.color, light.main.intensity / 12);
      const { unit } = warp.see(v3(TRAY.x, 0, TRAY.z)), high = stage.canvas.clientHeight || 800;
      camera.step(seconds, unit * high);
      // The table grows round the middle of the tray.
      if (camera.now.scale !== 1) { camera.now.x += TRAY.x * (1 - camera.now.scale); camera.now.z += TRAY.z * (1 - camera.now.scale); }
      sheets.end(); strips.end(); light.end(); rig.end(kit.time);
      return busy || flying;
    },
    dispose() {
      run = null;
      for (const each of [particles, debris, strips, sheets, light, rig, titles]) each.dispose();
    },
  };
}
