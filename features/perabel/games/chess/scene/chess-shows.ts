import * as THREE from "three";
import { captureTiming, castleTiming, checkTiming, fall, fallMs, fallWay, mateTiming, moveTiming, passingTiming, planOf, promotionParts, promotionTiming, readDeed, readReturn, speeds, turnTiming, undoTiming, type Deed, type Kind } from "@/features/perabel/games/chess/chess-config";
import type { ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";
import { tones, type Fx } from "@/features/perabel/games/chess/scene/chess-fx";
import { isWhite, kindOf, type Man } from "@/features/perabel/games/chess/scene/chess-men";
import type { ChessState } from "@/features/perabel/games/chess/scene/chess-scene";
import type { Signs } from "@/features/perabel/games/chess/scene/chess-signs";
import type { Wood } from "@/features/perabel/games/chess/scene/chess-wood";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { clamp, createTimeline, easeOut, flash, held, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { clock } from "@/features/perabel/shared/effects/clock";

export const GOLD = 0xf2b64c, CRIMSON = 0xb3261a, IVORY = 0xfff1d2;
const axis = new THREE.Vector3(), turn = new THREE.Quaternion();
type Show = { start: number; long: number; timeline: ReturnType<typeof createTimeline>; draw: (t: number) => void };
type Parts = {
  stage: Stage; sound: ChessSound; fx: Fx; signs: Signs; wood: Wood; cell: number; shine: (seat: number) => void;
  point: (i: number, y?: number) => THREE.Vector3; shown: (i: number) => number;
  /** The men of this picture, by their squares, and those that stand nowhere any more. */
  men: Map<number, Man>; extra: Man[]; fresh: (i: number, code: string) => Man; luck: number[];
  /** Where a man was let go that had been carried by hand, if the last move began that way. */
  letGo: (from: number) => THREE.Vector3 | null;
};
/** Leans a man over by this angle towards `way`, about its foot or, with `foot`, about the edge of it. */
function lean(man: Man, way: { x: number; z: number }, angle: number, foot = 0) {
  turn.setFromAxisAngle(axis.set(way.z, 0, -way.x).normalize(), angle);
  if (foot) { const edge = new THREE.Vector3(way.x * foot, 0, way.z * foot); man.at.add(edge).add(edge.clone().negate().applyQuaternion(turn)); }
  man.turn = man.turn.clone().premultiply(turn);
}

/** Everything that happens on the board after the server has spoken. A new move ends at once what was left of the last one. */
export function createShows({ stage, sound, fx, signs, wood, cell, shine, point, shown, men, extra, fresh, luck, letGo }: Parts) {
  let shows: Show[] = [], now = 0, checkAt = 0, trayAt = 0, over = false;
  const begin = (long: number, cues: Cue[], draw: (t: number) => void, start = clock.now()) => shows.push({ start, long, timeline: createTimeline(cues), draw });
  const sideOf = (i: number) => (shown(i) % 8 - 3.5) / 3.5;
  const between = (a: number, b: number) => { const from = point(a), to = point(b), way = to.clone().sub(from), long = way.length(); return { from, to, way: long ? way.divideScalar(long) : new THREE.Vector3(1, 0, 0), long }; };
  /** The square lights softly from its middle. */
  const halo = (i: number, size: number, color: number, alpha: number) => signs.draw("halo", point(i, 0.016), cell * size, color, alpha);

  /** Where a man is on its way. Each kind is carried in its own manner. */
  function carry(man: Man, kind: Kind, from: THREE.Vector3, to: THREE.Vector3, u: number, dropped: boolean) {
    const { lift } = moveTiming[kind], way = to.clone().sub(from).setY(0).normalize();
    if (dropped) { man.at.lerpVectors(from, to, easeOut(u, 2)); man.at.y = from.y * (1 - u * u); return; }
    let along = smooth(u), high = Math.sin(Math.PI * u);
    if (kind === "n") { const v = u ** 1.12; along = smooth(u) * 0.55 + u * 0.45; high = 4 * v * (1 - v); lean(man, way, 0.2 * Math.sin(Math.PI * 2 * u) * (1 - u * 0.4)); }
    // A tower is heavy: it starts late, goes evenly and is braked softly
    else if (kind === "r") { along = u < 0.3 ? u * u / 0.3 * 0.62 : u < 0.78 ? 0.186 + (u - 0.3) * 1.24 : 1 - (1 - 0.7812) * ((1 - u) / 0.22) ** 1.9; high = Math.min(1, Math.sin(Math.PI * u) * 2.6); }
    else if (kind === "b") { lean(man, way, 0.085 * Math.sin(Math.PI * Math.min(1, u * 1.25))); man.sweep = u; }
    else if (kind === "q") { high **= 0.8; man.rim = Math.max(man.rim, 0.12 * Math.sin(Math.PI * u)); }
    // The king is lifted first, then carried, then set down without haste
    else if (kind === "k") { along = smooth(part(u, 0.12, 0.86)); high = smooth(part(u, 0, 0.3)) * (1 - smooth(part(u, 0.66, 1))); }
    else high **= 0.85;
    man.at.lerpVectors(from, to, along); man.at.y = high * lift * cell;
  }
  /** Gold light that runs out over the square, thin as a thread. */
  const thread = (i: number, t: number, long: number, much: number, far = 0.9) => { const u = part(t, 0, long); if (u > 0 && u < 1) signs.draw("alarm", point(i, 0.014), cell * far, GOLD, much * (1 - u), 0.3 + 0.62 * easeOut(u)); };

  function play(deed: Deed, next: ChessState) {
    const speed = speeds[next.speed], plan = planOf(deed, speed), { from, to, code, became, taken, rook, passing } = deed, kind = kindOf(code), white = isWhite(code);
    const grip = letGo(from), lane = between(from, to), begins = grip ?? lane.from, land = grip ? Math.round(95 * speed) : plan.land, shift = plan.land - land, settled = plan.settled - shift, check = plan.check - shift, end = plan.end - shift;
    const own = luck[from], prey = taken ? luck[taken.at] : 0, side = sideOf(to), { hold, chips, gold, leave: usual } = captureTiming[kind], leave = passing ? passingTiming.leave : usual;
    const gone = new Map<number, number>([[to, own]]);
    if (rook) gone.set(rook.to, luck[rook.from]);
    for (const [at, value] of gone) luck[at] = value;
    const cues: Cue[] = [], way = lane.way, hit = taken && !passing ? land : 0;
    if (kind === "n" && !grip) cues.push([0, () => sound.air(side)]);
    if (kind === "b" && !grip) cues.push([land * 0.12, () => sound.glide(side, land * 0.8)]);
    if (taken && !passing) cues.push([land, () => {
      sound.capture(kind, { side, major: "qr".includes(kindOf(taken.code)) || kind === "q" });
      const spot = point(to, 0.18 * cell);
      fx.chips(spot, chips, isWhite(taken.code), way, kind === "r" ? 1.2 : 1);
      if (kind === "r" || kind === "k") fx.dust(point(to), 4, cell * 0.36);
      if (gold) { fx.sparks(point(to, 0.5 * cell), gold, way); if (kind === "q") fx.gold(point(to, 0.1), 5, { spread: 0.4 }); }
    }]);
    else cues.push([land, () => { sound.land(kind, { side, white }); if (rook) fx.dust(point(to), 2, cell * 0.36, 0.6); }]);
    if (passing && taken) cues.push([land + passingTiming.mark, () => { sound.passing(sideOf(taken.at)); fx.chips(point(taken.at, 0.15 * cell), passingTiming.chips, isWhite(taken.code), way, 0.7); }]);
    if (rook) cues.push([(castleTiming.rookAfter + castleTiming.rook) * speed, () => { sound.castle(sideOf(rook.to)); fx.dust(point(rook.to), 2, cell * 0.33, 0.6); }]);
    const promotes = plan.promoted > 0, shape = became.toLowerCase() as keyof typeof promotionTiming;
    if (promotes) {
      const { motes, length } = promotionTiming[shape], start = settled, spot = point(to, 0.05);
      cues.push([start, () => { sound.promotion(shape, side); fx.gold(spot, motes * 0.45, { spread: 0.34, rise: 1.25, out: 0.5 }); }]);
      cues.push([start + length * 0.3, () => {
        if (shape === "r") fx.bricks(spot, motes * 0.5); else if (shape === "q") { fx.gold(spot, motes * 0.4, { spread: 0.42, rise: 1.5, out: 0.9 }); } else if (shape === "b") fx.gold(spot, motes * 0.4, { spread: 0.2, rise: 1.8, out: 0.25, calm: 0.3 }); else fx.gold(spot, motes * 0.4, { spread: 0.5, rise: 0.8, out: 1.4, calm: 2 });
      }]);
      cues.push([start + length * promotionParts.land, () => { fx.dust(spot, 4, cell * 0.34); if (shape === "q") fx.sparks(point(to, 1.1 * cell), 5); }]);
    }
    trayAt = taken ? clock.now() + (passing ? land + passingTiming.mark : land) + leave * 0.72 : 0;
    checkAt = clock.now() + check;
    if (next.check && !next.ending) {
      cues.push([check, () => sound.check(next.check!.attackers.length > 1, sideOf(next.check!.king))]);
      if (next.own !== null) cues.push([check, () => shine(isWhite(next.board[next.check!.king]) ? 0 : 1)]);
    } else if (next.mine && !next.ending) cues.push([Math.max(turnTiming.after, settled + 180), () => sound.turn()]);
    const long = Math.max(settled + 140, land + leave + 140, rook ? 460 * speed : 0, promotes ? settled + plan.promoted : 0, next.check ? check + checkTiming.length : 0, next.mine ? 760 : 0);

    begin(long, cues, (t) => {
      const man = men.get(to);
      if (!man) return;
      const late = t - land;
      if (promotes && t < settled + plan.promoted * promotionParts.gone) man.code = code;
      if (t < land) carry(man, kind, begins, hit ? lane.to.clone().addScaledVector(way, kind === "n" ? 0 : -0.3 * cell) : lane.to, t / land, !!grip);
      else if (hit && late < hold + 90) {
        // The blow is held for a breath, and then the one who struck takes the square
        const v = smooth(part(late, hold, hold + 90)), stop = kind === "n" ? lane.to.clone() : lane.to.clone().addScaledVector(way, -0.3 * cell);
        man.at.lerpVectors(stop, lane.to, v); man.at.y = (kind === "n" ? 0.16 : 0.05) * cell * (1 - v); lean(man, way, 0.13 * (1 - v));
      } else if (kind === "n" && late < 110) man.at.y = Math.abs(Math.sin(part(late, 0, 110) * Math.PI)) * 0.028 * cell;
      else if (kind === "r" && late < 70 && !taken) lean(man, way, 0.02 * Math.sin(part(late, 0, 70) * Math.PI));
      if (kind === "q") { man.sweep = Math.max(man.sweep, part(t, land - 40, land + 300)); if (!next.plain) thread(to, late, 260, 0.42); }
      if (kind === "k" && !next.plain) { const calm = flash(t, land, 300); man.rim = Math.max(man.rim, 0.16 * calm); halo(to, 0.9, GOLD, 0.16 * calm); }
      if (kind === "q" && taken && !passing && !next.plain) halo(to, 1.5, GOLD, 0.34 * flash(t, land, 320));
      if (taken) {
        // Its shade moves first, then it is struck, pushed over, and crumbles away
        const at = passing ? land + passingTiming.mark : land, u = part(t, at, at + leave), seconds = Math.max(0, t - at) / 1000, before = part(t, at - 55, at);
        if (passing) { const glow = held(t, land * 0.5, land, at + leave * 0.5, at + leave); signs.draw("fill", point(taken.at, 0.013), cell * 0.5, 0xc98a5a, 0.5 * glow); signs.draw("corners", point(taken.at, 0.014), cell * 0.47, 0xf0c9a0, 0.85 * glow); }
        if (u < 1) {
          const victim = fresh(taken.at, taken.code), push = passing ? new THREE.Vector3(0, 0, 0) : way, force = kind === "r" || kind === "q" ? 1.25 : 1;
          victim.luck = prey;
          if (passing) { victim.at.y = -0.02 * u; victim.scale = 1 - 0.06 * u; }
          else {
            const leanBy = u > 0 ? Math.min(1.25, 0.05 + 5.4 * force * seconds) : 0.05 * before;
            victim.at.addScaledVector(push, cell * 0.5 * force * (1 - Math.exp(-7 * seconds))); victim.at.y += Math.sin(Math.min(1, u * 1.3) * Math.PI) * 0.1 * cell;
            lean(victim, push, leanBy, 0.2 * cell);
          }
          victim.gone = smooth(part(u, passing ? 0.05 : 0.22, 1)); victim.seen = victim.gone > 0.5 ? 0.99 * (1 - part(u, 0.75, 1)) + 0.001 : 1;
          extra.push(victim);
        }
      }
      if (rook) {
        const ms = castleTiming.rook * speed, start = castleTiming.rookAfter * speed, u = part(t, start, start + ms), other = men.get(rook.to), road = between(rook.from, rook.to);
        if (other && u < 1) {
          // It goes round the king on the outer side
          other.at.lerpVectors(road.from, road.to, smooth(u)); other.at.z += Math.sign(road.from.z) * Math.sin(Math.PI * smooth(u)) * 0.74 * cell; other.at.y = Math.min(1, Math.sin(Math.PI * u) * 2.2) * 0.07 * cell;
        }
        if (!next.plain) { const link = held(t, 60, 200, 340, castleTiming.link + 110), a = point(to, 0.017), b = other?.at.clone().setY(0.017) ?? a; signs.beam(a, b, cell * 0.055, GOLD, 0.62 * link, 1.1); halo(to, 0.75, GOLD, 0.18 * link); }
      }
      if (promotes) promote(t - settled, deed, man, shape, next);
      if (next.check && !next.ending) strike(t - check, next);
    });
    if (next.ending) finish(next, end, way);
  }

  /** A pawn becomes more than it was: gold runs over its square, it dissolves from its foot, and the new man grows out of the same light. */
  function promote(t: number, { to }: Deed, man: Man, shape: keyof typeof promotionTiming, next: ChessState) {
    const { length } = promotionTiming[shape], u = t / length, spot = point(to, 0.02), { gone, come, land } = promotionParts;
    if (u < 0 || u > 1) return;
    const going = part(u, 0.08, gone), coming = part(u, come, 0.74), glow = held(u, 0, 0.2, 0.62, 1);
    if (u < gone) { man.gone = going; man.melt = 1; man.rim = 0.5 * going; }
    else { man.gone = 1 - coming; man.melt = 1; man.rim = 0.55 * (1 - part(u, 0.55, 1)); man.sweep = part(u, 0.66, 1); const down = part(u, 0.6, land); man.at.y = cell * (shape === "n" ? 0.32 : 0.15) * (1 - down * down); if (shape === "n") lean(man, { x: 1, z: 0 }, -0.16 * (1 - down)); }
    if (u >= gone && u < 0.74) { const shade = fresh(to, man.code.toLowerCase() === "p" ? man.code : man.code); shade.scale = 0; }
    signs.draw("fill", point(to, 0.013), cell * 0.5, GOLD, 0.55 * glow);
    if (next.plain) return;
    const wide = shape === "q" ? 1.5 : 1.05;
    for (const wait of shape === "q" ? [0, 0.14] : [0]) { const w = part(u, wait, wait + 0.5); if (w > 0 && w < 1) fx.sheets.draw("ring", spot, { size: cell * wide, color: tones.gold, power: 0.75, alpha: 0.5 * (1 - w), more: [0.25 + 0.7 * easeOut(w), 0.2, 0.3] }); }
    if (shape === "r") for (const [k, size] of [0.47, 0.36].entries()) signs.draw("frame", point(to, 0.02 + cell * (0.16 + k * 0.28) * easeOut(part(u, 0.15, 0.9))), cell * size, GOLD, 0.75 * held(u, 0.15 + k * 0.08, 0.35, 0.6, 0.9), 0.02);
    if (shape === "b") for (const s of [-1, 1]) { const far = cell * 0.85 * easeOut(part(u, 0.1, 0.5)); signs.beam(spot.clone().add(new THREE.Vector3(-far, 0, -far * s)), spot.clone().add(new THREE.Vector3(far, 0, far * s)), cell * 0.05, GOLD, 0.8 * held(u, 0.1, 0.35, 0.55, 0.95), 1.1); }
    if (shape === "n") { const head = part(u, 0.12, 0.72), points = Array.from({ length: 16 }, (_, i) => { const v = Math.max(0, head - (1 - i / 15) * 0.42), a = v * Math.PI * 2.4; return new THREE.Vector3(spot.x + Math.cos(a) * cell * (0.48 - 0.16 * v), 0.05 + v * cell * 0.95, spot.z + Math.sin(a) * cell * (0.48 - 0.16 * v)); }); fx.strips.draw(points, { look: "ribbon", color: tones.gold, width: (v) => cell * 0.03 * v, power: 1.1, alpha: 0.9 * (1 - part(u, 0.7, 0.95)) }); }
    if (shape === "q") halo(to, 2, GOLD, 0.3 * glow);
  }

  /** The king is attacked: light runs to it from who attacks it. A horse attacks over the heads of others, so its light leaps. */
  function strike(t: number, { check, board, plain }: ChessState) {
    if (!check || t < 0 || t > checkTiming.length + 200) return;
    const head = easeOut(part(t, 0, checkTiming.line)), left = 1 - smooth(part(t, checkTiming.line + 130, checkTiming.length + 180));
    for (const at of check.attackers) {
      const a = point(at, 0.02), b = point(check.king, 0.02);
      if (kindOf(board[at]) === "n") {
        const points = Array.from({ length: 20 }, (_, i) => { const u = i / 19 * head; return a.clone().lerp(b, u).setY(0.3 * cell + Math.sin(Math.PI * u) * cell * 1.5); });
        fx.strips.draw(points, { look: "ribbon", color: tones.crimson, width: (u) => cell * (0.02 + 0.035 * u), power: plain ? 1.1 : 1.6, alpha: left });
        signs.draw("alarm", point(at, 0.015), cell * 0.62, CRIMSON, 0.5 * left, 0.78);
      } else signs.beam(a, b, cell * 0.075, CRIMSON, 0.85 * left, head * 1.1);
      const striker = men.get(at);
      if (striker) { striker.rim = Math.max(striker.rim, 0.42 * left); striker.red = 1; }
    }
    if (!plain) { const wave = part(t, checkTiming.line * 0.7, checkTiming.length); if (wave > 0 && wave < 1) signs.draw("alarm", point(check.king, 0.017), cell * 1.15, CRIMSON, 0.7 * (1 - wave), 0.3 + 0.62 * easeOut(wave)); }
  }

  /** The end, which the server has confirmed. What the last move did is over by `wait`. */
  function finish(next: ChessState, wait: number, last: { x: number; z: number } = { x: 0, z: -1 }) {
    const { ending, winner, own, board, finale } = next, lost = own !== null && winner !== null && winner !== own, loser = winner === null ? null : 1 - winner;
    const find = (seat: number) => board.indexOf(seat ? "k" : "K"), king = loser === null ? -1 : find(loser), crowned = winner === null ? -1 : find(winner), cues: Cue[] = [];
    over = true;
    if (ending === "draw") {
      const kings = [find(0), find(1)].filter((i) => i >= 0), middle = point(27).add(point(36)).multiplyScalar(0.5).setY(0.018);
      cues.push([wait + 60, () => sound.draw()]);
      begin(wait + 1500, cues, (time) => {
        const t = time - wait, glow = held(t, 0, 320, 1050, 1480), go = smooth(part(t, 320, 950));
        for (const i of kings) {
          const man = men.get(i), at = point(i, 0.018).lerp(middle, go);
          if (man) { man.rim = Math.max(man.rim, 0.26 * glow); }
          halo(i, 0.95, IVORY, 0.42 * held(t, 0, 320, 600, 1000));
          signs.draw("halo", at, cell * (0.5 + 0.5 * go), IVORY, 0.5 * glow * (finale ? 1 : 0.4));
        }
        if (finale && !next.plain) { const w = part(t, 930, 1450); if (w > 0 && w < 1) fx.sheets.draw("ring", middle, { size: cell * 2.1, color: tones.ivory, power: 0.6, alpha: 0.4 * (1 - w), more: [0.2 + 0.7 * easeOut(w), 0.16, 0.4] }); }
      });
      return;
    }
    if (ending === "timeout") {
      cues.push([wait, () => { sound.timeout(); if (loser !== null) shine(loser); }]);
      begin(wait + 1100, cues, (time) => { const t = time - wait, man = men.get(king), much = held(t, 0, 260, 1400, 1401); if (man) man.bright = 1 - 0.3 * much; if (king >= 0) { const turnBy = part(t, 0, 900); signs.draw("ring", point(king, 0.015), cell * 0.52, 0xd48a3a, 0.9 * held(t, 0, 200, 800, 1100), 0.035, 1.05 * (1 - turnBy * 0.3)); } });
      return;
    }
    // A mate, a king that was taken, or a player who lays the king down by hand
    const quiet = ending === "resign", attackers = next.check?.attackers ?? [], from = attackers.length ? point(king < 0 ? attackers[0] : king).sub(point(attackers[0])) : new THREE.Vector3(last.x, 0, last.z), way = king < 0 ? { x: 1, z: 0, free: 2 } : fallWay(board, king, shown, from.normalize());
    const angles = fall(way.free ? 1.43 : 0.5, quiet ? 0.5 : 1.5, quiet ? 16 : 30), contact = fallMs(angles), start = wait + (quiet ? 120 : mateTiming.fall), down = start + contact;
    if (king >= 0) {
      cues.push([start, () => sound.tip(sideOf(king), quiet)], [down, () => { sound.topple(sideOf(king), quiet); fx.dust(point(king).add(new THREE.Vector3(way.x, 0, way.z).multiplyScalar(cell * 0.9)), quiet ? 2 : 6, cell * 0.2, 0.9); }]);
    }
    if (!quiet) cues.push([wait + mateTiming.sound * 0.72, () => { if (lost) sound.loss(); else sound.win(); }]);
    else cues.push([down + 90, () => { if (lost) sound.loss(true); else sound.resign(); }]);
    const proud = finale && !lost && !quiet;
    if (proud) for (const [at, count] of [[mateTiming.glow, 16], [mateTiming.glow + 260, 12], [mateTiming.glow + 620, 10]]) cues.push([wait + at, () => { if (crowned >= 0) fx.gold(point(crowned, 0.1), count, { spread: 0.7, rise: 1.1, out: 0.7, life: 1.35 }); fx.gold(new THREE.Vector3(0, 0.1, 0), count, { spread: 3.6, rise: 0.75, out: 0.3, life: 1.6 }); }]);
    begin(wait + (quiet ? 1700 : mateTiming.rise + 420), cues, (time) => {
      const t = time - wait, man = men.get(king), rise = smooth(part(time, wait + (quiet ? 1350 : mateTiming.rise), wait + (quiet ? 1700 : mateTiming.rise + 400)));
      if (man && time > start) {
        // Looked at afterwards, every man stands where the match ended
        const angle = angles[Math.min(angles.length - 1, Math.floor((time - start) / 10))] * (1 - rise);
        lean(man, way, angle, 0.36 * cell);
        if (angle > 1) man.at.y += 0.012;
        man.bright = 1 - 0.22 * held(t, 200, 700, quiet ? 1200 : mateTiming.rise, quiet ? 1600 : mateTiming.rise + 300);
      }
      if (!next.plain && !quiet) stage.mood.dim = (lost ? 0.3 : 0.26) * held(t, 0, mateTiming.dim, mateTiming.glow + 250, mateTiming.result) ;
      if (proud) {
        const glow = held(t, mateTiming.glow - 120, mateTiming.glow + 260, 1900, mateTiming.rise + 300), hero = men.get(crowned);
        if (hero) { hero.rim = Math.max(hero.rim, 0.5 * glow); hero.sweep = part(t, mateTiming.glow, mateTiming.glow + 700); halo(crowned, 1.5, GOLD, 0.34 * glow); }
        wood.uniforms.sweep.value = -1.6 + 3.2 * part(t, mateTiming.glow, mateTiming.glow + 950); wood.uniforms.sweepPower.value = next.plain ? 0 : 0.55 * glow;
      } else if (quiet && crowned >= 0) { const hero = men.get(crowned); if (hero) hero.rim = Math.max(hero.rim, 0.22 * held(t, 500, 900, 1300, 1700)); }
    });
  }

  /** Moves were taken back: everybody walks home, quietly and without blame. */
  function back(before: ChessState, next: ChessState) {
    const { slides, gone, come } = readReturn(before.board, next.board), long = undoTiming.back * speeds[next.speed], old = [...luck];
    for (const { from, to } of slides) luck[to] = old[from];
    for (const i of come) luck[i] = i + 64;
    checkAt = clock.now();
    begin(long + 160, [[0, () => sound.undo()], [long, () => sound.home(slides.length ? sideOf(slides[0].to) : 0)]], (t) => {
      const u = part(t, 0, long);
      for (const { from, to, code } of slides) { const man = men.get(to); if (man && u < 1) { man.at.lerpVectors(point(from), point(to), smooth(u)); man.at.y = Math.sin(Math.PI * u) * cell * ("nN".includes(code) ? 0.75 : 0.09); } }
      for (const i of come) { const man = men.get(i), v = smooth(part(t, 60, long + 120)); if (man && v < 1) { man.seen = Math.min(0.99, v); man.at.y = (1 - v) * 0.16 * cell; } }
      for (const i of gone) if (u < 1) { const man = fresh(i, before.board[i]); man.luck = old[i]; man.seen = 0.99 * (1 - u); extra.push(man); }
    });
  }

  return {
    get busy() { return shows.length > 0; },
    /** Whether the sign of a check may be seen yet, from 0 to 1. */
    warned: () => clamp((now - checkAt) / 120),
    /** When the man that was taken last is laid beside the board. */
    laid: () => !trayAt || now >= trayAt,
    /** Reads what has changed. `still` leaves out everything that moves. */
    change(before: ChessState | undefined, next: ChessState, still: boolean) {
      now = clock.now();
      if (!before) { over = !!next.ending; return; }
      const moved = before.moves !== next.moves, ended = !!next.ending && !before.ending, same = !moved && before.board.every((code, i) => code === next.board[i]);
      if (same && !ended) return;
      shows = []; trayAt = 0; checkAt = now; stage.mood.dim = 0; wood.uniforms.sweepPower.value = 0;
      if (moved || !same) fx.clear();
      const deed = readDeed(before, next);
      // Nobody has seen it: everything is where it belongs when the page is looked at again
      if (document.hidden) { sound.hush(); settleLuck(deed); return; }
      if (still) {
        const kind = deed && kindOf(deed.code);
        settleLuck(deed);
        if (deed && kind) { const side = sideOf(deed.to); if (deed.taken) sound.capture(kind, { side, major: kind === "q" }); else sound.land(kind, { side, white: isWhite(deed.code) }); }
        if (next.ending) { over = true; if (next.ending === "draw") sound.draw(); else if (next.ending === "timeout") sound.timeout(); else if (next.own !== null && next.winner !== next.own) sound.loss(next.ending === "resign"); else if (next.ending === "resign") sound.resign(); else sound.win(); }
        else if (next.check) sound.check(next.check.attackers.length > 1, 0); else if (next.mine) sound.turn();
        return;
      }
      if (deed) play(deed, next);
      else if (ended && same) finish(next, 0);
      else if (next.moves < before.moves) { sound.hush(); back(before, next); }
      else { sound.hush(); luck.forEach((_, i) => { luck[i] = i; }); }
      if (!next.ending) over = false;
    },
    step(at: number) {
      now = at;
      shows = shows.filter(({ start, long, timeline }) => { timeline.to(at - start); return at - start < long; });
      if (!shows.length) { stage.mood.dim = 0; wood.uniforms.sweepPower.value = 0; }
      return shows.length > 0 || (trayAt > 0 && at < trayAt + 40) || at < checkAt + 140;
    },
    draw(at: number) { now = at; for (const show of [...shows]) show.draw(at - show.start); },
    /** The page was away. What should have happened meanwhile is over. */
    skip() { shows = []; fx.clear(); trayAt = 0; stage.mood.dim = 0; },
    get over() { return over; },
  };
  function settleLuck(deed: Deed | null) { if (!deed) return; luck[deed.to] = luck[deed.from]; if (deed.rook) luck[deed.rook.to] = luck[deed.rook.from]; }
}
export type Shows = ReturnType<typeof createShows>;
