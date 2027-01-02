import * as THREE from "three";
import { branchTiming, catchTiming, CENTRE, DONE, doneTiming, endTiming, FRAME, GOLD, hopTiming, MIDDLE, moveMs, resultTiming, sides, stackTiming, THROW_MS, throwTiming } from "@/features/perabel/games/yutnori/yut-config";
import type { Show } from "@/features/perabel/games/yutnori/yut-queue";
import type { Moved, Thrown, YutState } from "@/features/perabel/games/yutnori/yut-state";
import type { Board } from "@/features/perabel/games/yutnori/scene/yut-board";
import type { Dragon } from "@/features/perabel/games/yutnori/scene/yut-dragon";
import { tones, type Fx } from "@/features/perabel/games/yutnori/scene/yut-fx";
import { arc, createWay, floorAt, placeOf, restOf, standAt } from "@/features/perabel/games/yutnori/scene/yut-motion";
import { LEVEL, SMALL, TALL, type Piece } from "@/features/perabel/games/yutnori/scene/yut-pieces";
import type { Signs } from "@/features/perabel/games/yutnori/scene/yut-signs";
import type { Stick } from "@/features/perabel/games/yutnori/scene/yut-sticks";
import { chooseThrow, hitAt, poseOf, type Recorded } from "@/features/perabel/games/yutnori/scene/yut-throws";
import type { YutSound } from "@/features/perabel/games/yutnori/sound/yut-sound";
import type { Strokes } from "@/features/perabel/games/janggi/scene/janggi-signs";
import type { Brush, Ink } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { clamp, easeIn, easeOut, flash, held, overshoot, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** What is on the table in this picture. A show changes it before it is drawn. */
export type Picture = {
  sticks: Stick[]; piece: (side: number, i: number) => Piece;
  /** How far the room is darkened, how bright the golden light above the board is and where it stands. */
  dim: number; light: number; lightAt: THREE.Vector3; shake: THREE.Vector3; lean: number;
};
export type Tools = { stage: Stage; board: Board; fx: Fx; signs: Signs; brush: Brush; strokes: Strokes; dragon: Dragon; sound: YutSound; throws: () => readonly Recorded[] | null; state: () => YutState; picture: Picture; seconds: () => number; lights: () => number; /** A place where a fast stick has just been. */ ghost: (at: THREE.Vector3, turn: THREE.Quaternion, alpha: number) => void };

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
const mid = (x = 0, y = 0.02, z = 0) => new THREE.Vector3(x, y, MIDDLE + z);
const panOf = (x: number) => clamp(x / FRAME, -1, 1);
/** A curve from one place to another that swings out on its way. */
function bow(from: THREE.Vector3, to: THREE.Vector3, side: number, high: number, u0: number, u1: number, count = 18) {
  return Array.from({ length: count }, (_, i) => arc(from, to, high, side, u0 + (u1 - u0) * i / (count - 1), new THREE.Vector3()));
}

export function createShows(tools: Tools) {
  const { stage, board, fx, signs, brush, strokes, dragon, sound, picture, seconds } = tools, { uniforms } = board;
  const facing = () => stage.camera().getWorldQuaternion(q), steps = (n: number) => tools.state().words.steps[n] ?? "", calm = () => tools.state().look.calm, shaking = () => tools.state().look.shake && !calm();
  /** A word that pops up before the board, stands for a moment and turns to dust. */
  function word(text: string, ink: Ink, at: THREE.Vector3, high: number, t: number, { from = 0, until, out = 260, pop = 190, glow = 0.55, back = 0, over = 1.5, drawn = 0, band = false }: { from?: number; until: number; out?: number; pop?: number; glow?: number; back?: number; over?: number; /** A stroke of ink lies behind it. */ band?: boolean; /** Written with a brush for so long instead of popping up. */ drawn?: number }) {
    if (t < from || t > until + out) return; const u = part(t, from, from + pop), scale = drawn ? 1.14 - 0.14 * easeOut(part(t, from, from + drawn)) : 0.45 + 0.55 * overshoot(u, over), turn = facing();
    v.copy(at).addScaledVector(w.set(0, 0, 1).applyQuaternion(turn), -back); v.y += 0.1 * smooth(part(t, until, until + out));
    if (band) { const wide = brush.write(text, ink).wide; signs.draw("swipe", v, { size: high * (0.42 + wide * 0.5), color: ink === "red" ? 0xe9dcc0 : 0x0d0705, alpha: 0.965 * (1 - part(t, until, until + out)), turn: q.clone(), shown: easeOut(part(t, from, from + (drawn || pop) * 0.8)), line: 0.3, over: true }); }
    brush.draw(text, ink, { at: v, high: high * scale, turn, shown: drawn ? easeOut(part(t, from, from + drawn), 1.6) : 1, gone: easeIn(part(t, until, until + out), 1.5), sweep: part(t, from + pop * 0.7, until), glow: glow * tools.lights(), alpha: drawn ? 1 : clamp(u * 2.5) });
  }
  /** Clouds of good fortune that drift in from both sides and out again. */
  function clouds(t: number, from: number, full: number, until: number, end: number, size: number, high = 0.5, z = -0.6, wide = 2.9) {
    const a = held(t, from, full, until, end) * 0.9 * tools.lights(); if (a < 0.01) return; const turn = facing().clone();
    for (const s of [-1, 1]) for (const k of [0, 1]) { const slide = 1.1 * (1 - easeOut(part(t, from, full + 200))) - 0.24 * part(t, until, end); signs.draw("art", mid(s * (wide + slide + k * 0.5), high + k * 0.5, z + k * 0.95 - 0.3), { art: "cloud", size: size * (1 - k * 0.3), color: 0xffe2a8, alpha: a * (1 - k * 0.25), turn, shown: easeOut(part(t, from, full)), gone: 0.6 * part(t, until, end), dark: 0.55, flip: false, over: true }); }
  }
  function wave(t: number, from: number, length: number, at: { x: number; z: number }, power: number, far = 7, tone = 0xffc968) {
    const u = part(t, from, from + length); if (u <= 0 || u >= 1) return; uniforms.waveAt.value.set(at.x, at.z); uniforms.waveFar.value = far * easeOut(u, 1.7); uniforms.wavePower.value = power * (1 - u) ** 1.2 * tools.lights(); uniforms.waveTone.value.set(tone);
  }
  function edge(t: number, from: number, length: number, power: number, turns = 1) { const u = part(t, from, from + length); if (u <= 0 || u >= 1) return; uniforms.edgeAt.value = u * turns; uniforms.edgePower.value = Math.max(uniforms.edgePower.value, power * Math.sin(Math.PI * u) ** 0.6 * tools.lights()); }
  function shake(t: number, at: number, much: number, length = 240) { if (!shaking()) return; const a = t < at ? 0 : much * (1 - part(t, at, at + length)) ** 2; if (a) picture.shake.add(w.set(Math.sin(t * 0.11) * a, Math.sin(t * 0.17 + 1) * a * 0.5, Math.cos(t * 0.13) * a)); }
  /** The room grows darker, and ink washes over the paper so that gold stands out on it. */
  const dim = (much: number) => { if (much <= picture.dim) return; picture.dim = much; };
  const wash = () => { if (picture.dim > 0.02) signs.draw("wash", mid(0, 0.012), { size: FRAME - 0.3, color: 0x120906, alpha: Math.min(0.72, picture.dim * 1.45) }); };
  function light(power: number, x = 0, y = 2.2, z = 0) { if (power <= picture.light) return; picture.light = power; picture.lightAt.set(x, y, MIDDLE + z); }
  function ripple(t: number, from: number, length: number, at: THREE.Vector3, size: number, color: number, alpha = 0.9, line = 0.09, inward = false) { const u = part(t, from, from + length); if (u <= 0 || u >= 1) return; signs.draw("ripple", at, { size: size * (inward ? 1 - 0.85 * easeOut(u, 1.8) : 0.18 + 0.82 * easeOut(u, 1.8)), color, alpha: alpha * (inward ? Math.sin(Math.PI * u) : 1 - u) , line: line * (1 - 0.6 * u) }); }
  /** Light that flies from here to the button below the board. */
  function toButton(t: number, from: number, length: number, at: THREE.Vector3) {
    const u = part(t, from, from + length); if (u <= 0 || u >= 1) return; const to = v.set(0, 0.25, FRAME + 1.5).clone(), head = easeIn(u, 1.6), tail = Math.max(0, head - 0.34);
    for (const s of [-1, 0, 1]) fx.strips.draw(bow(at, to, s * 1.1, 1.1, tail, head), { look: "comet", color: tones.gold, width: 0.055 - Math.abs(s) * 0.02, power: 1.5, alpha: 0.9 * tools.lights(), seed: s + 2 });
  }

  // ---------------------------------------------------------------- the throw

  type Result = { cues: Cue[]; draw: (t: number, mid: THREE.Vector3, lies: THREE.Vector3[]) => void };
  /** What is shown once the faces can be read. Times count from that moment. */
  function resultOf({ steps: n, sticks, streak }: Thrown, lies: THREE.Vector3[], centre: THREE.Vector3): Result {
    const flats = sticks.flatMap((flat, i) => (flat ? [i] : [])), { hold, end } = resultTiming[n], above = new THREE.Vector3(clamp(centre.x, -1, 1), 1.15, clamp(centre.z, MIDDLE - 1, MIDDLE + 1) - 0.95), low = (at: THREE.Vector3) => w.set(at.x, 0.016, at.z).clone(), pan = panOf(centre.x), cues: Cue[] = [];
    const glow = (i: number, much: number) => { const stick = picture.sticks[i]; stick.rim = Math.max(stick.rim, much * tools.lights()); };
    const tip = (i: number) => lies[i] ?? centre;
    if (n === 0) {
      cues.push([0, () => { sound.play("nak", { side: pan }); fx.wind("leaf", 3, 0.2); }]);
      return { cues, draw(t) { ripple(t, 0, 420, low(centre), 0.9, 0x9a8f80, 0.5); word(steps(0), "grey", above, 1.2, t, { from: 30, until: hold, out: end - hold, glow: 0.1, back: 0.5 * smooth(part(t, 60, 300)) }); } };
    }
    if (n === 1) {
      cues.push([0, () => { sound.play("do", { side: pan }); fx.motes(tip(flats[0]), 6, { rise: 0.9 }); }]);
      return { cues, draw(t) { glow(flats[0], 0.9 * flash(t, 40, 420)); ripple(t, 0, 430, low(tip(flats[0])), 1.05, 0xf4cf85); word(steps(1), "ivory", above, 1.3, t, { band: true, from: 20, until: hold, out: end - hold }); } };
    }
    if (n === 2) {
      flats.forEach((i, k) => cues.push([k * 120, () => { sound.play(k ? "gae2" : "gae1", { side: panOf(tip(i).x) }); fx.motes(tip(i), 5, { rise: 0.8 }); }]));
      return { cues, draw(t) { flats.forEach((i, k) => { glow(i, 0.95 * flash(t, 40 + k * 120, 420)); ripple(t, k * 120, 420, low(tip(i)), 1, 0xf4cf85); }); signs.draw("art", low(centre), { art: "scroll", size: 1.15, color: 0xf0c674, alpha: 0.85 * held(t, 100, 300, hold, end - 60), shown: easeOut(part(t, 90, 380)), gone: 0.7 * part(t, hold, end) }); word(steps(2), "ivory", above, 1.45, t, { band: true, from: 110, until: hold, out: end - hold, over: 1.9 }); } };
    }
    if (n === 3) {
      const knot = above.clone().add(w.set(0, 0.05, 0));
      flats.forEach((i, k) => cues.push([k * 95, () => { sound.play(k === 0 ? "geol1" : k === 1 ? "geol2" : "geol3", { side: panOf(tip(i).x) }); fx.motes(tip(i), 5); }]));
      cues.push([330, () => { sound.play("geol", { side: pan }); fx.hanji(above, 16, { power: 0.62 }); fx.foil(above, 12, { power: 0.8, rise: 0.7 }); fx.wind("leaf", 6, 0.5); }]);
      return { cues, draw(t) {
        flats.forEach((i, k) => { glow(i, flash(t, 40 + k * 95, 460)); ripple(t, k * 95, 420, low(tip(i)), 1, 0xf4cf85); const head = easeOut(part(t, 40 + k * 95, 350), 1.6), fade = 1 - part(t, 400, 620); if (head > 0.02) fx.strips.draw(bow(tip(i), knot, (k - 1) * 0.9 + 0.3, 0.5, 0, head), { look: "line", color: tones.gold, width: 0.022, power: 1.5, alpha: fade * tools.lights(), seed: k }); });
        signs.draw("art", v.copy(knot).add(w.set(0, 0.5, -0.75)).clone(), { art: "knot", size: 0.72 * (0.7 + 0.3 * overshoot(part(t, 300, 480))), color: 0xd0442c, alpha: held(t, 290, 380, hold, end), turn: facing(), shown: part(t, 290, 470), gone: part(t, hold, end), dark: 0.7, over: true }); light(9 * flash(t, 330, 380), centre.x, 1.6, centre.z - MIDDLE);
        word(steps(3), "foil", above, 1.6, t, { band: true, from: 340, until: hold + 60, out: end - hold - 60, over: 2 });
      } };
    }
    if (n === -1) {
      const marked = tip(0);
      cues.push([0, () => { sound.play("back", { side: pan }); fx.ink(marked, 9, { size: 0.34, opacity: 0.16 }); }], [300, () => { fx.wind("leaf", 1, 0.1); sound.play("leaf"); }]);
      return { cues, draw(t) {
        glow(0, 1.1 * flash(t, 30, 700)); ripple(t, 0, 460, low(marked), 1.35, 0xc9553a, 0.95, 0.09, true); ripple(t, 200, 420, low(marked), 1.1, 0xc9553a, 0.7, 0.08, true);
        // It shows itself and is then pushed back, as if it had run against something.
        word(steps(-1), "red", above, 1.45, t, { band: true, from: 60, until: hold + 60, out: end - hold - 60, glow: 0.3, back: 0.95 * overshoot(part(t, 300, 560), 1.2) });
        for (const way of tools.state().ways) if (way.length > 1 && way[0] >= 0 && way[1] !== DONE) { const a = placeOf(way[0], 0.02), b = placeOf(way[1], 0.02); strokes.draw(a, b, { tone: 0xc9553a, grown: 1.2 * smooth(part(t, 340, 700)), gone: part(t, end - 160, end), alpha: 0.9, wide: 0.17, wet: 0.5, seed: way[0] * 0.13, time: seconds() }); }
      } };
    }
    const many = Math.min(streak, 4), more = many > 1, late = mid(0, 1.5, -1.05), sign = many > 1 ? `${streak}${tools.state().words.streak}` : "";
    if (more) cues.push([n === 4 ? 420 : 900, () => { sound.play("streak", { loud: 0.7 + many * 0.1 }); fx.foil(late, 8 * many, { power: 1.1 }); if (many > 2) fx.hanji(late, 20, { power: 1 }); if (many > 3) fx.rain(70, tones.gold, 0.5); }]);
    /** Several in a row: a sign that counts them, clouds, light round the frame and at last a short feast. It never takes longer than the throw itself. */
    const row = (t: number, from: number, until: number) => {
      if (!more) return; word(sign, "red", mid(0, 1.2, 1.55), 0.8, t, { band: true, from: from + 120, until, out: 280, glow: 0.3 });
      if (many === 2) clouds(t, from, from + 300, until - 100, until + 300, 0.72, 0.3, 0.9, 3.1); if (many > 2) { edge(t, from, 900, 1.5, 2); for (const s of [-1, 1]) signs.draw("art", mid(s * 2.35, 1.2, -0.9), { art: "knot", size: 0.66, color: 0xd0442c, alpha: held(t, from, from + 200, until, until + 280), turn: facing(), shown: part(t, from, from + 300), gone: part(t, until, until + 280), over: true }); }
    };
    if (n === 4) {
      cues.push([0, () => { sound.play("yut"); fx.gather(centre, 34, 2.6, 0.34); }], [330, () => { fx.foil(above, 46, { power: 1.25 }); fx.motes(above, 14, { power: 1.2 }); fx.dust(low(centre), 10, 1.5, 0.5); }], [640, () => sound.play("fly")], [980, () => sound.play("again")]);
      return { cues, draw(t) {
        dim(0.34 * held(t, 0, 240, hold - 200, end - 200)); const beat = flash(t, 330, 620); light(15 * beat + 6 * held(t, 0, 300, 700, end - 200), 0, 2, 0); flats.forEach((i) => { glow(i, 0.45 + 0.9 * beat); picture.sticks[i].gold = Math.max(picture.sticks[i].gold, 0.45 * held(t, 60, 330, 700, 1300) * tools.lights()); });
        signs.draw("art", mid(0, 0.022), { art: "roundel", size: 2.75 * (0.84 + 0.16 * easeOut(part(t, 120, 700))), color: 0xffcf7a, alpha: held(t, 100, 360, hold, end - 150), shown: easeOut(part(t, 110, 640), 1.7), gone: part(t, hold, end - 150), spin: 0.25 * t / 1000, dark: 0.45 });
        wave(t, 320, 700, mid(), 1.1); clouds(t, 260, 620, hold, end, 0.95); shake(t, 335, 0.035); picture.lean = Math.max(picture.lean, 0.035 * held(t, 0, 330, 700, 1300));
        word(`${steps(4)}!`, "foil", late, 2.4, t, { from: 250, until: hold + 120, out: 420, drawn: 300, glow: 0.6, band: true }); toButton(t, 640, 380, mid(0, 0.9)); row(t, 420, hold + 100);
      } };
    }
    // Mo: all hold their breath, then the golden dragon rises round the sticks.
    const falling = Array.from({ length: 9 }, (_, k): Cue => [1560 + k * 55, () => { dragon.at(0.15 + k * 0.1, v); fx.foil({ x: v.x, y: v.y, z: v.z }, 8, { power: 0.5, rise: 0.25 }); }]);
    cues.push([0, () => { sound.play("mo"); sound.hush("ambience", 1.6); fx.gather(mid(0, 0.25), 60, 3.4, 0.55, { vortex: 4 }); }], [300, () => { for (const s of [-1, 1]) fx.ink(mid(s * 1.5, 0.15, 0.3), 9, { size: 0.9, opacity: 0.17, drift: { x: s * 0.9, z: 0.1 }, life: 1.5 }); }], [620, () => { fx.foil(mid(0, 0.5), 70, { power: 1.75, rise: 1.15 }); fx.motes(mid(0, 0.4), 26, { power: 2 }); fx.dust(mid(), 18, 2.3, 0.7); fx.wind("gold", 34, 0.9); fx.wind("petal", 16, 1); fx.wind("leaf", 7, 0.9); }], [1560, () => sound.play("fly")], ...falling, [1900, () => sound.play("again")]);
    return { cues, draw(t) {
      dim(0.52 * held(t, 0, 420, 1250, end - 350)); const burst = flash(t, 620, 700, 60), pressed = smooth(part(t, 120, 590)) * (1 - part(t, 590, 640)); light(20 * burst + 8 * held(t, 200, 560, 1400, end - 200), 0, 2.3, 0);
      picture.sticks.forEach((stick, i) => { stick.rim = Math.max(stick.rim, (0.5 * held(t, 60, 420, 1300, 2100) + burst * 0.3) * tools.lights()); stick.gold = Math.max(stick.gold, 0.3 * held(t, 420, 640, 1300, 2100) * tools.lights()); stick.at.y += 0.05 * pressed * (1 + 0.4 * Math.sin(t * 0.09 + i)); });
      signs.draw("art", mid(0, 0.02), { art: "roundel", size: 3.05 * (1 - 0.16 * pressed), color: 0xffcf7a, alpha: held(t, 160, 440, 1500, end - 200) * (1 - 0.62 * part(t, 660, 1000)), shown: easeOut(part(t, 160, 720), 1.5), gone: part(t, 1560, end - 200), spin: 0.9 * t / 1000, dark: 0.5 }); signs.draw("art", mid(0, 0.024), { art: "beads", size: 3.75, color: 0xffcf7a, alpha: 0.8 * held(t, 500, 760, 1400, end - 300) * (1 - 0.55 * part(t, 760, 1100)), shown: part(t, 500, 900), gone: part(t, 1560, end - 300), spin: -0.7 * t / 1000, dark: 0.3 });
      if (burst > 0.02) signs.draw("rays", mid(0, 0.03), { size: 4.6, color: 0xffd98f, alpha: 0.65 * burst * tools.lights() });
      dragon.draw(stage.camera(), signs, { head: easeOut(part(t, 640, 1480), 1.7), tail: 0.62 * smooth(part(t, 980, 1900)), gone: part(t, 1540, 2180), seconds: seconds() });
      wave(t, 620, 950, mid(), 1.7, 8); edge(t, 1280, 900, 1.9, 2); clouds(t, 760, 1150, 1700, end, 1.05, 0.35, -0.2, 3.1); shake(t, 625, 0.055, 320); picture.lean = Math.max(picture.lean, 0.06 * held(t, 0, 560, 1200, 1900));
      word(`${steps(5)}!`, "foil", mid(0, 1.9, -0.55), 2.9, t, { from: 860, until: 1680, out: 480, drawn: 330, glow: 0.8, band: true }); toButton(t, 1560, 380, mid(0, 1)); row(t, 980, 1650);
    } };
  }

  /** The sticks are gathered, thrown, and lie as the server said. */
  function thrown(event: Thrown): Show {
    const { steps: n, sticks: faces } = event, all = tools.throws(), busy = tools.state().pieces.flat(), cast = all && chooseThrow(all, faces, n === 0, event.thrown * 97 + [...tools.state().run].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 99991, 7), busy);
    const fast = cast ? cast.play.length / throwTiming.fly : 1, from: Stick[] = [], first: Stick[] = [], lies = faces.map(() => new THREE.Vector3()), turns = faces.map(() => new THREE.Quaternion()), rest = restOf(0, true, { at: new THREE.Vector3(), turn: new THREE.Quaternion(), rim: 0, gold: 0, floor: 0, seen: 1 }), centre = new THREE.Vector3(), ready = throwTiming.prepare, down = ready + throwTiming.fly;
    faces.forEach((flat, i) => {
      if (cast) poseOf(cast, i, cast.play.length, lies[i], turns[i]); else { const pose = restOf(i, flat, { ...rest, at: new THREE.Vector3(), turn: new THREE.Quaternion() }); lies[i].copy(pose.at).setZ(MIDDLE + 0.2); turns[i].copy(pose.turn); }
      first[i] = { at: new THREE.Vector3((i - 1.5) * 0.3, 0.95, 1.5), turn: new THREE.Quaternion().setFromAxisAngle(UP, (i - 1.5) * 0.08), rim: 0, gold: 0, floor: 0, seen: 1 }; if (cast) poseOf(cast, i, 0, first[i].at, first[i].turn);
    });
    const inside = lies.filter((at) => Math.abs(at.x) < FRAME); for (const at of inside) centre.addScaledVector(at, 1 / inside.length);
    const result = resultOf(event, lies, centre), { hold, end } = resultTiming[n], cues: Cue[] = [[0, () => sound.play("gather")], [ready - 30, () => sound.play("whoosh")], ...result.cues.map(([at, run]): Cue => [at + THROW_MS, run])];
    if (cast) for (const hit of cast.play.hits) { const at = ready + hit.at / fast, where = hitAt(cast, hit), pan = panOf(where.x), off = floorAt(where.x, where.z) < 0; cues.push([Math.max(0, at - 24), () => { if (hit.mate >= 0) sound.play("clack", { side: pan, loud: 0.25 + 0.75 * hit.power }); else if (hit.power > 0.05) sound.play(off ? "fallen" : hit.power > 0.4 ? "floor" : hit.power > 0.16 ? "bounce" : "settle", { side: pan, loud: 0.3 + 0.7 * hit.power }); }]); if (hit.mate < 0 && hit.power > 0.2 && !off) cues.push([at, () => fx.dust({ x: where.x, y: 0, z: where.z }, 2 + hit.power * 8, 0.5 + hit.power)]); }
    else cues.push([down, () => sound.play("floor")]);
    cues.push([THROW_MS + hold, () => sound.play("slide")]);
    const before = new THREE.Vector3(), was = new THREE.Quaternion(), turned = new THREE.Quaternion();
    return {
      name: "throw", hold: THROW_MS + hold, cut: THROW_MS + hold * 0.6, end: THROW_MS + Math.max(end, hold + throwTiming.gather + 120), cues,
      begin() { picture.sticks.forEach((stick, i) => { from[i] = { ...stick, at: stick.at.clone(), turn: stick.turn.clone() }; }); },
      draw(t) {
        picture.sticks.forEach((stick, i) => {
          stick.rim = stick.gold = 0; stick.seen = 1;
          if (t < ready) {
            // Taken up at once, knocked together and lowered for the swing
            const u = part(t, i * 12, ready - 10), near = smooth(u), a = from[i] ?? first[i]; stick.at.lerpVectors(a.at, first[i].at, near); stick.at.y += 0.22 * Math.sin(Math.PI * near) - 0.2 * smooth(part(t, 110, 175)) * (1 - part(t, 175, ready)); stick.at.x += Math.sin(t * 0.1 + i * 2) * 0.022 * part(t, 70, 120); stick.turn.slerpQuaternions(a.turn, first[i].turn, near);
          } else if (t < THROW_MS + hold) {
            if (!cast) { const u = easeOut(part(t, ready, down)); stick.at.lerpVectors(first[i].at, lies[i], u); stick.at.y += Math.sin(Math.PI * part(t, ready, down)) * 1.6; stick.turn.slerpQuaternions(first[i].turn, turns[i], smooth(part(t, ready, down))); return; }
            const ms = (t - ready) * fast; poseOf(cast, i, ms, stick.at, stick.turn);
            if (ms < cast.play.length * 0.86 && stick.at.y > 0.35) for (const k of [1, 2, 3]) { poseOf(cast, i, ms - k * 11, before, was); const fast_ = was.angleTo(stick.turn) / k; if (fast_ > 0.1) tools.ghost(before, turned.copy(was), Math.min(0.3, (fast_ - 0.08) * 1.1) / k); }
            const shown = part(t, down, THROW_MS + 60); if (faces[i]) stick.rim = 0.35 * shown * (1 - part(t, THROW_MS + 200, THROW_MS + hold)) * tools.lights();
          } else { const pose = restOf(i, faces[i], rest, event.thrown), u = smooth(part(t, THROW_MS + hold + i * 35, THROW_MS + hold + throwTiming.gather - 60 + i * 20)); stick.at.lerpVectors(lies[i], pose.at, u); stick.at.y += 0.42 * Math.sin(Math.PI * u); stick.turn.slerpQuaternions(turns[i], pose.turn, u); }
          stick.floor = floorAt(stick.at.x, stick.at.z);
        });
        if (t >= THROW_MS) result.draw(t - THROW_MS, centre, lies);
      },
    };
  }

  // ---------------------------------------------------------------- the move

  /** A piece that left the board flies back to where it waits, or the way it came home. */
  function moved(event: Moved): Show {
    const { side, group, path, caught, joined, done, before, after } = event, tone = sides[side % 4], count = group.length, size = count + joined.length, heavy = 0.5 + 0.2 * count, start = standAt(before, side, group[0]).at.setY(0.004), home = path.at(-1) === DONE, board_ = home ? path.slice(0, -1) : path;
    // Who goes out first gathers itself once more on the last spot it stands on.
    const spots = board_.map((spot) => placeOf(spot)), last = spots.at(-1) ?? start.clone().setY(0.004); if (home) spots.push(last.clone());
    const way = createWay(start, spots, caught.length > 0 || home, heavy), T = way.end, hold = moveMs(path.length, { caught: caught.length, joined: joined.length > 0, done: done ? count : 0 }), low = last.clone().setY(0.02), above = new THREE.Vector3(clamp(last.x, -2.5, 2.5), 1.35, last.z < MIDDLE - 2 ? last.z + 1.45 : last.z - 1.05), pan = panOf(last.x), N = caught.length, tail = N ? catchTiming.end + catchTiming.apart * N : done ? doneTiming.end + doneTiming.apart * count : joined.length ? stackTiming.end : 420;
    const cues: Cue[] = [[0, () => sound.play("press", { side: panOf(start.x), loud: 0.7 })]], lift = heavy * 0.7 + 0.3;
    way.lands.forEach((at, k) => { const end = k === way.lands.length - 1; cues.push([Math.max(0, at - 24), () => { if (!(end && (N || home))) sound.play(count > 1 ? "heavy" : "hop", { side: panOf(spots[k].x), loud: end ? 1 : 0.62 + 0.03 * Math.min(k, 6) }); }], [at, () => { if (!end || !N) fx.dust(spots[k], end ? 5 : 3, 0.45 * lift, 0.3); }]); });
    if (event.branch || event.shortcut) cues.push([hopTiming.press, () => sound.play("branch", { side: panOf(start.x) })]);
    const centreAt = path.indexOf(CENTRE); if (centreAt >= 0) cues.push([way.lands[centreAt], () => { sound.play("centre"); fx.motes(placeOf(CENTRE, 0.1), 10, { rise: 1.2, spread: 0.3 }); }]);
    const first = T + catchTiming.stop;
    if (N) {
      cues.push([Math.max(0, T - 190), () => sound.play("warn", { side: pan })]);
      caught.forEach((_, k) => cues.push([Math.max(0, T + k * catchTiming.apart - 24), () => sound.play("catch", { side: pan, loud: 0.85 + 0.1 * Math.min(k, 2) })], [T + k * catchTiming.apart, () => { fx.dust(low, 9, 1.5, 0.35); if (k) fx.foil(low, 8, { power: 0.9 }); }]));
      cues.push([first, () => { sound.play("sent", { side: pan }); fx.foil(above, 8 + N * 5, { power: 0.9, side: tones.side[side % 4] }); if (N > 2) fx.hanji(low, 18, { power: 0.9 }); }], [first + catchTiming.back, () => sound.play("drop", { loud: 0.7 })]); if (N > 1) cues.push([T + 40, () => sound.play(N > 2 ? "manygrand" : "many")]);
    } else if (done) {
      cues.push([T, () => { sound.play("home", { side: pan }); fx.foil(low, 14, { power: 0.8, side: tones.side[side % 4] }); fx.motes(low, 8); }]);
      group.forEach((_, k) => cues.push([T + k * doneTiming.apart + doneTiming.fly, () => { const at = standAt(after, side, group[k]).at; sound.play("slot", { side: panOf(at.x), loud: 0.8 + k * 0.07 }); fx.foil(at, 9, { power: 0.5, rise: 0.6 }); }]));
    } else if (joined.length) cues.push([T, () => { sound.play(size > 3 ? "stack4" : size > 2 ? "stack3" : "stack2", { side: pan }); fx.motes(low, 4 + size * 3, { rise: 1.2, spread: 0.3 }); if (size > 3) fx.foil(above, 18, { power: 0.9 }); }]);
    const victims = caught.map((one) => ({ one, from: standAt(before, one.side, one.piece).at, to: standAt(after, one.side, one.piece).at, spin: 0 })), homes = group.map((i) => standAt(after, side, i).at);
    let dots = 0;
    return {
      name: "move", hold, end: T + tail, cues,
      begin() { dots = 0; },
      draw(t) {
        const hop = way.at(t), levels = joined.length * smooth(part(t, way.lands.at(-2) ?? hopTiming.press, T)), flying = done && t > T;
        group.forEach((i, k) => {
          const piece = picture.piece(side, i), wait = T + k * doneTiming.apart;
          piece.shade = 1; piece.dull = piece.gold = 0;
          if (flying) {
            // Each goes along an arc of gold to its own place beside the board.
            const u = part(t, wait, wait + doneTiming.fly), from = v.copy(last).setY(0.004 + k * LEVEL).clone(); arc(from, homes[k], 1.9, 0.5, smooth(u), piece.at); piece.scale = 1 - (1 - SMALL) * smooth(u); piece.spin = TAU * easeOut(u); piece.gold = smooth(part(u, 0.1, 0.8)); piece.leanX = 0.5 * Math.sin(Math.PI * u); piece.rim = (1 - u) * 0.9 * tools.lights(); piece.floor = floorAt(piece.at.x, piece.at.z);
            if (u > 0.02 && u < 1) fx.strips.draw(bow(from, homes[k], 0.5, 1.9, smooth(Math.max(0, u - 0.3)), smooth(u)), { look: "ribbon", color: tones.gold, width: (a) => 0.1 * a, power: 1.3, alpha: 0.8 * tools.lights(), seed: k });
            if (u >= 1) { piece.press = 1 - 0.14 * flash(t, wait + doneTiming.fly, 180); piece.flash = 0.6 * flash(t, wait + doneTiming.fly, 340); ripple(t, wait + doneTiming.fly, 420, v.copy(homes[k]).setY(0.016).clone(), 0.6, GOLD); }
            return;
          }
          const sway = k * 0.05 * (1 - part(t, T, T + 120)); piece.at.copy(hop.at); piece.at.y += (k * (t < hopTiming.press ? hop.press : 1) + levels) * LEVEL; piece.at.x -= hop.leanZ * sway * 4; piece.leanX = hop.leanX; piece.leanZ = hop.leanZ; piece.press = hop.press; piece.scale = event.from < 0 ? SMALL + (1 - SMALL) * smooth(part(t, hopTiming.press, way.lands[0])) : 1; piece.floor = 0;
          piece.rim = (0.3 * clamp(hop.high * 3) + 0.35 * part(t, T - 80, T) * (1 - part(t, T, T + 420))) * tools.lights();
        });
        if (hop.high > 0.1 && t < T && t - dots > 26) { dots = t; fx.trail(hop.at, tones.side[side % 4]); }
        // What it has passed shines for a moment.
        way.lands.forEach((at, k) => { const a = flash(t, at, 380, 10); if (a > 0.02 && t >= at && k < path.length) signs.draw("ripple", v.copy(spots[k]).setY(0.014).clone(), { size: 0.52 + 0.14 * (1 - a), color: tone.glow, alpha: 0.75 * a, line: 0.09 }); });
        if (event.branch || event.shortcut) {
          const a = placeOf(event.from < 0 ? path[0] : event.from, 0.018), b = placeOf(board_.findLast((spot) => spot > 19 || spot % 5 === 0) ?? board_.at(-1) ?? 0, 0.018), grown = 1.1 * smooth(part(t, hopTiming.press, Math.max(T, 260)));
          if (a.distanceTo(b) > 0.4) strokes.draw(a, b, { tone: tone.glow, grown, gone: part(t, T, T + 380), alpha: 0.85, wide: 0.19, wet: 0.7, seed: 0.3, time: seconds() });
          if (event.branch) for (const [k, x] of [-0.5, 0, 0.5].entries()) signs.draw("dot", v.copy(a).add(w.set(x * 0.5, 0.01, -0.62 - Math.abs(x) * -0.1)).clone(), { size: 0.06, color: 0xffd98f, alpha: held(t, k * branchTiming.light, k * branchTiming.light + 80, 480, 760) });
        }
        if (centreAt >= 0) { const at = way.lands[centreAt]; signs.draw("art", placeOf(CENTRE, 0.02), { art: "centre", size: 0.5 + 0.55 * easeOut(part(t, at, at + 500)), color: 0xffcf7a, alpha: 0.9 * held(t, at, at + 90, at + 260, at + 620), spin: (t - at) * 0.001, dark: 0.2 }); light(8 * flash(t, at, 420)); }
        if (N) {
          // A warning on the one who stands there, and one breath of stillness when it is hit
          for (const { from } of victims) signs.draw("ring", v.copy(from).setY(0.02).clone(), { size: 0.62 + 0.1 * Math.sin(t * 0.03), color: 0xe0512f, alpha: held(t, T - 260, T - 160, T - 20, T + 40), line: 0.07 });
          const hit = flash(t, T, 260, 8); light(14 * hit, last.x, 1.3, last.z - MIDDLE); dim(N > 3 ? 0.3 * held(t, T - 80, T + 60, T + 420, T + 800) : 0);
          for (let k = 0; k < Math.min(3, N + 1); k++) ripple(t, T + k * 82, 420 + N * 40, low, 1.25 + 0.35 * N + k * 0.2, k % 2 ? 0xe0512f : 0xffd98f, 1, 0.1);
          shake(t, T, 0.022 + 0.012 * N, 200); if (N > 1) picture.lean = Math.max(picture.lean, 0.03 * held(t, T - 60, T + 80, T + 380, T + 800));
          if (N > 2) signs.draw("art", low.clone().setY(0.024), { art: N > 3 ? "roundel" : "beads", size: 1.75, color: 0xffcf7a, alpha: held(t, T, T + 160, hold - 100, T + tail), shown: easeOut(part(t, T, T + 380)), gone: part(t, hold - 100, T + tail), spin: t * 0.0012 }); if (N > 3) { wave(t, T, 800, low, 1.6); clouds(t, T + 60, T + 380, hold, T + tail, 0.85); }
          victims.forEach(({ one, from, to }, k) => {
            const piece = picture.piece(one.side, one.piece), since = first + k * catchTiming.apart, u = part(t, since, since + catchTiming.back), turn = k % 2 ? -1 : 1, hitAt_ = clamp((t - T) / catchTiming.stop);
            piece.shade = 1; piece.gold = 0;
            if (t < T) { piece.at.copy(from); piece.scale = 1; piece.rim = 0.25 * part(t, T - 260, T - 100); return; }
            if (u <= 0) { piece.at.copy(from); piece.scale = 1; piece.press = 1 - 0.34 * hitAt_; piece.flash = 0.8 * (1 - hitAt_ * 0.5); piece.at.x += turn * 0.1 * hitAt_; return; }
            arc(from, to, 2.1 + k * 0.28, turn * (0.8 + k * 0.3), easeOut(u, 1.45), piece.at); piece.scale = 1 - (1 - SMALL) * smooth(u); piece.leanX = turn * TAU * (1 + k % 2) * u; piece.leanZ = 0.6 * Math.sin(Math.PI * u) * turn; piece.spin = TAU * 1.5 * u * turn; piece.flash = 0.5 * (1 - part(u, 0, 0.25)); piece.floor = floorAt(piece.at.x, piece.at.z); if (u >= 1) piece.press = 1 - 0.15 * flash(t, since + catchTiming.back, 180);
            if (u < 1) fx.strips.draw(bow(from, to, turn * (0.8 + k * 0.3), 2.1 + k * 0.28, easeOut(Math.max(0, u - 0.24), 1.45), easeOut(u, 1.45)).map((p) => p.setY(p.y + TALL * 0.4)), { look: "ribbon", color: tones.side[one.side % 4], width: (a) => 0.13 * a, power: 0.9, alpha: 0.7 * (1 - u) * tools.lights(), seed: k });
          });
          const text = tools.state().words.caught; word(N > 1 ? `${text} ×${N}` : text, "red", above, 0.95 + 0.08 * N, t, { band: true, from: T + 30, until: Math.max(hold - 60, T + 620), out: 300, over: 2.4, glow: 0.4 });
        } else if (done) {
          signs.draw("art", low.clone().setY(0.024), { art: "roundel", size: 1.3, color: 0xffcf7a, alpha: held(t, T - 120, T + 60, T + 460, T + 900), shown: easeOut(part(t, T - 120, T + 260)), gone: part(t, T + 460, T + 900), spin: t * 0.001 }); edge(t, T, 900, 1.4); light(13 * flash(t, T, 520), last.x, 1.4, last.z - MIDDLE);
          word(count > 1 ? `${tools.state().words.home} ×${count}` : tools.state().words.home, "foil", above, 1.05, t, { band: true, from: T + 60, until: Math.max(hold - 40, T + 760), out: 320 });
        } else if (joined.length) {
          for (const i of joined) { const piece = picture.piece(side, i); piece.press = Math.min(piece.press, 1 - 0.2 * flash(t, T, 210, 6)); piece.rim = Math.max(piece.rim, 0.5 * flash(t, T, 420) * tools.lights()); }
          ripple(t, T, 480, low, 1.1 + size * 0.12, 0xffd98f); if (size > 2) ripple(t, T + 90, 480, low, 1.3, tone.glow);
          const shown = easeOut(part(t, T + 20, T + 320)), fade = held(t, T + 20, T + 160, T + 430, T + tail); if (size === 2) signs.draw("art", low.clone(), { art: "flower", size: 0.9, color: 0xffcf7a, alpha: 0.7 * fade, shown, gone: part(t, T + 430, T + tail) });
          if (size > 2) { signs.draw("art", low.clone(), { art: size > 3 ? "roundel" : "lattice", size: size > 3 ? 1.55 : 1.15, color: 0xffcf7a, alpha: fade, shown, gone: part(t, T + 430, T + tail), spin: t * 0.001 }); for (let k = 0; k < 3; k++) { const a = t * 0.008 + k * TAU / 3, high = 0.3 + 0.9 * part(t, T, T + 700); signs.draw("dot", w.set(last.x + Math.cos(a) * 0.55, high, last.z + Math.sin(a) * 0.55).clone(), { size: 0.055, color: 0xffe2a0, alpha: fade, turn: facing(), over: true }); } }
          if (size > 3) clouds(t, T, T + 260, T + 430, T + tail, 0.7); light(8 * flash(t, T, 420), last.x, 1.3, last.z - MIDDLE);
        }
      },
    };
  }

  // ---------------------------------------------------------------- beginning and end

  const begin = (): Show => ({
    name: "start", hold: 0, end: 1700, cues: [[120, () => { sound.play("begin"); fx.wind("petal", 10, 0.7); }]],
    draw(t) { uniforms.sweep.value = -1.6 + 3.2 * smooth(part(t, 150, 1250)); uniforms.sweepPower.value = 0.55 * Math.sin(Math.PI * part(t, 150, 1250)) * tools.lights(); word(tools.state().words.begin, "foil", mid(0, 1.3, -0.7), 1.25, t, { from: 260, until: 1150, out: 420, drawn: 380, glow: 0.7 }); },
  });
  /** The last piece is home: light runs over every way, the hall celebrates, and the name of the winner is written. */
  function won(side: number, mine: boolean): Show {
    const { spread, party, word: written, end, result } = endTiming, tone = sides[side % 4], text = tools.state().words.won, wide = [...text].length, big = wide <= 3 ? 1.75 : Math.min(1.3, 8 / wide), rest = mine ? 1 : 0.55;
    return {
      name: "end", hold: result, end, cues: [
        [0, () => sound.play(mine ? "won" : "lost")], [spread - 200, () => { fx.gather(mid(0, 0.2), 40, 3.6, 0.3); }],
        [spread, () => { fx.foil(mid(0, 0.4), 60 * rest, { power: 1.6, side: tones.side[side % 4] }); for (const s of [-1, 1]) fx.hanji({ x: s * FRAME, y: 0.3, z: MIDDLE + 2.4 }, 42 * rest, { power: 1.25, side: tones.side[side % 4], along: { x: -s, z: -0.8 } }); fx.wind("petal", 30 * rest, 2); }],
        [spread + 260, () => fx.rain(90 * rest, tones.side[side % 4], 1.6)], [spread + party, () => { sound.play("seal"); if (mine) for (const s of [-1, 1]) fx.hanji({ x: s * FRAME, y: 0.3, z: MIDDLE - 2 }, 24, { power: 1.1, side: tones.side[side % 4], along: { x: -s, z: 0.6 } }); }],
      ],
      draw(t) {
        const on = smooth(part(t, 0, spread)), fade = 1 - smooth(part(t, end - 900, end)); uniforms.waveTone.value.set(mine ? 0xffc968 : tone.glow); uniforms.spread.value = on * fade * tools.lights() * (mine ? 1 : 0.7); uniforms.warm.value = on * fade;
        dim((mine ? 0.4 : 0.3) * held(t, 0, spread, end - 1100, end)); light((mine ? 24 : 12) * held(t, spread - 120, spread + 160, end - 1200, end) + 16 * flash(t, spread, 700), 0, 2.4, 0); edge(t, spread, 1600, 1.5, 3);
        signs.draw("art", mid(0, 0.026), { art: "roundel", size: 3, color: 0xffcf7a, alpha: 0.95 * held(t, spread - 300, spread, end - 900, end), shown: easeOut(part(t, spread - 320, spread + 500)), gone: part(t, end - 900, end), spin: t * 0.0003, dark: 0.45 }); if (mine) signs.draw("rays", mid(0, 0.03), { size: 5, color: 0xffd98f, alpha: 0.5 * held(t, spread, spread + 300, end - 1200, end - 200) * tools.lights(), spin: t * 0.0001 });
        const seal = part(t, spread + 100, spread + 420), turn = facing().clone(); signs.draw("art", mid(0, 1.25, -1.75), { art: tone.emblem, size: 0.95 * (0.6 + 0.4 * overshoot(seal)), color: tone.glow, alpha: held(t, spread + 90, spread + 260, end - 800, end), turn, gone: part(t, end - 800, end), shown: seal, dark: 0.85, over: true });
        clouds(t, spread, spread + 600, end - 900, end, 1.1, 0.5, -0.6, 3);
        word(text, mine ? "foil" : "ivory", mid(0, 1.35, 0.15), big, t, { from: spread + 260, until: end - 620, out: 560, drawn: written - 300, glow: mine ? 0.8 : 0.25, band: true }); picture.lean = Math.max(picture.lean, 0.045 * held(t, 200, spread + 400, end - 900, end));
      },
    };
  }
  return { thrown, moved, begin, won, wash };
}
export type Shows = ReturnType<typeof createShows>;
