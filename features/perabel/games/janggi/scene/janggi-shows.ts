import * as THREE from "three";
import { calmTiming, checkTiming, FAST, freeTiming, GOLD, kindOf, landTiming, mateTiming, rankOf, sideOf, sideTones, startTiming, takenTiming, undoTiming, type PieceKind } from "@/features/perabel/games/janggi/janggi-config";
import type { Fx } from "@/features/perabel/games/janggi/scene/janggi-fx";
import { tones } from "@/features/perabel/games/janggi/scene/janggi-fx";
import type { JanggiLayout } from "@/features/perabel/games/janggi/scene/janggi-layout";
import { blow, carried, rebound, travel, type Travel } from "@/features/perabel/games/janggi/scene/janggi-motion";
import type { Piece, Pieces } from "@/features/perabel/games/janggi/scene/janggi-pieces";
import type { Signs, Strokes } from "@/features/perabel/games/janggi/scene/janggi-signs";
import type { Wood } from "@/features/perabel/games/janggi/scene/janggi-wood";
import { screenOf, wayOf, whatHappened, type JanggiState, type Step } from "@/features/perabel/games/janggi/janggi-state";
import type { JanggiSound } from "@/features/perabel/games/janggi/sound/janggi-sound";
import type { Brush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { clamp, createTimeline, easeOut, held, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { clock } from "@/features/perabel/shared/effects/clock";

/** Everything of this picture that a show may change. It is laid out anew for each of them. */
export type Scene = {
  /** The pieces on the board by their place, those beside it by player and number, and those that are neither. */
  seen: Map<number, Piece>; trays: [Piece[], Piece[]]; loose: Piece[];
  /** How much of the last mark is seen, how strongly the king is warned, how far a lost match shows on the pieces, and how dark it is. */
  mark: number; alarm: number; fallen: number; dim: number; shake: THREE.Vector3;
};
type Kit = {
  stage: Stage; sound: JanggiSound; shine: (seat: number) => void; fx: Fx; signs: Signs; strokes: Strokes; brush: Brush; wood: Wood; pieces: Pieces; layout: JanggiLayout;
  /** Who sits on the near side. */
  near: () => number;
};
type Show = { start: number; end: number; cues: ReturnType<typeof createTimeline>; draw: (t: number, scene: Scene) => void; cells: number[] };
const CRIMSON = 0xc03a26, IVORY = 0xfff0d0, lying = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
/** How a flash dies away. */
const fall = (t: number, at: number, ms: number) => (t < at ? 0 : Math.exp(-(t - at) / ms));
const LEAD = 30;

/** What happens on the board, told over time. Each show only says how things look at its moment; none of them changes the match. */
export function createShows({ stage, sound, shine, fx, signs, strokes, brush, wood, pieces, layout, near }: Kit) {
  const shows = new Map<string, Show>(), { cell, point, place, tray, small, side } = layout, { compact } = stage;
  const middle = point(0).add(point(layout.total - 1)).multiplyScalar(0.5);
  let look: JanggiState["look"] = { shows: "fancy", shake: true, fast: false, check: true, calm: false };
  const fancy = () => look.shows === "fancy", basic = () => look.shows === "basic";
  function play(key: string, start: number, length: number, cues: Cue[], draw: Show["draw"], cells: number[] = []) { shows.set(key, { start, end: start + length, cues: createTimeline(cues), draw, cells }); }
  /** A sound that is heard exactly when something lands: it is asked for a moment ahead. */
  const hear = (at: number, name: Parameters<JanggiSound["play"]>[0], options: Parameters<JanggiSound["play"]>[1] = {}): Cue => [Math.max(0, at - LEAD), () => sound.play(name, { delay: Math.min(at, LEAD), ...options })];
  const up = (i: number, y = 0.02) => point(i, y);
  const quake = (scene: Scene, t: number, at: number, power: number) => {
    if (!look.shake || t < at || t > at + 320 || basic()) return;
    const u = (t - at) / 1000, much = power * cell * 0.022 * Math.exp(-u * 15);
    scene.shake.x += much * Math.sin(u * 190); scene.shake.y -= Math.abs(much) * 0.9 * Math.exp(-u * 20); scene.shake.z += much * 0.6 * Math.cos(u * 157);
  };
  /** The row in the middle of the board that lies furthest from what has to stay in sight. */
  function clearOf(cells: number[]) {
    if (!cells.length) return middle.z;
    const rows = [0, -1.5, 1.5, -2.5, 2.5].map((k) => middle.z + k * cell), far = (z: number) => Math.min(...cells.map((i) => { const at = point(i); return Math.hypot((at.x - middle.x) * 0.55, at.z - z); }), cell * 1.7);
    return rows.reduce((best, z) => (far(z) > far(best) + 0.01 ? z : best));
  }
  /** Lets a word be written over the board by a brush. */
  function write(text: string, ink: Parameters<Brush["draw"]>[1], t: number, { from, shown, until, end, high = 1.5, glow = 0.5, alpha = 1, slam = true, avoid = [] }: { from: number; shown: number; until: number; end: number; high?: number; glow?: number; alpha?: number; slam?: boolean; avoid?: number[] }) {
    if (t < from || t > end || !text) return;
    const { wide } = brush.write(text, ink), size = Math.min(high * cell, layout.across * (compact ? 0.66 : 0.62) / wide), u = part(t, from, shown), gone = part(t, until, end), z = clearOf(avoid), half = size * (wide - 0.84) / 2 + cell * 0.75;
    // Ink is swept over the wood first, so that the word is readable on light grain and between pieces.
    const back = part(t, from - 90, shown - 40);
    strokes.draw(new THREE.Vector3(middle.x - half, 0.58, z + cell * 0.1), new THREE.Vector3(middle.x + half, 0.58, z - cell * 0.1), { tone: 0x4a2312, grown: easeOut(back) * 1.06, gone: part(t, until - 40, end), alpha: alpha, seed: 0.43, wet: 1, wide: size * 0.82 / cell });
    brush.draw(text, ink, { at: new THREE.Vector3(middle.x, 0.62 + gone * 0.3, z), high: size * (slam ? 1 + 0.16 * (1 - easeOut(u)) : 1) * (1 + 0.05 * gone), turn: lying, shown: smooth(u), gone: gone ** 1.2, sweep: part(t, shown, shown + 620), glow, alpha });
  }

  /** Lays the pose of a moving piece over the piece of this picture. */
  function pose(piece: Piece, go: Travel, u: number) {
    const now = go.pose(u), { ahead } = go, nod = look.calm ? 0 : now.nod, roll = look.calm ? 0 : now.roll;
    piece.at.copy(now.at); piece.at.y = now.high + Math.abs(nod) * cell * 0.3 + Math.abs(roll) * cell * 0.26;
    piece.leanX = nod * ahead.z + roll * ahead.x; piece.leanZ = -nod * ahead.x + roll * ahead.z;
    piece.scale = now.scale * (1 + 0.03 * Math.min(1, now.high / cell));
    return now;
  }
  const trail = Array.from({ length: 14 }, () => new THREE.Vector3());
  /** A thin trace of air or light behind a piece. */
  function trace(go: Travel, u: number, { color, width, alpha, long, seed, high = 0.1, aside = 0, look: of = "ribbon" as "ribbon" | "comet" | "line" }: { color: THREE.Color; width: number; alpha: number; long: number; seed: number; high?: number; aside?: number; look?: "ribbon" | "comet" | "line" }) {
    if (u <= 0.02 || alpha <= 0.01) return;
    trail.forEach((to, k) => { const now = go.pose(Math.max(0, u - long * (1 - k / (trail.length - 1)))); to.copy(now.at); to.y = now.high + high * cell; to.x += -go.ahead.z * aside * cell; to.z += go.ahead.x * aside * cell; });
    fx.strips.draw(trail, { look: of, color, width: (s) => cell * width * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.1)), alpha: alpha * fx.soft, seed });
  }
  /** What each kind leaves behind on its way, besides its own movement. */
  function wake(go: Travel, u: number, sway: number, quiet: number) {
    const { kind } = go, run = Math.sin(Math.PI * clamp(u)) * quiet, tone = tones.pale_[sway];
    if (basic()) return;
    if (kind === "r") for (const s of [-1, 1]) trace(go, u, { color: tones.ivory, width: 0.085, alpha: 0.34 * run, long: 0.26, seed: s + 2, aside: s * 0.36, high: 0.12 });
    else if (kind === "c") trace(go, u, { color: tones.mist, width: 0.15, alpha: 0.24 * run, long: 0.34, seed: 3, high: 0.04 });
    else if (kind === "n") trace(go, u, { color: tone, width: 0.1, alpha: 0.3 * run, long: 0.4, seed: 5, aside: 0.16 });
    else if (kind === "a") trace(go, u, { color: tone, width: 0.05, alpha: 0.55 * run, long: 0.5, seed: 1, look: "line", high: 0.05 });
    else if (kind === "k") trace(go, u, { color: tones.gold, width: 0.16, alpha: 0.24 * run, long: 0.5, seed: 7, high: 0.03 });
  }
  /** Dust where a piece has come down, each kind in its own way. */
  function touchDown(go: Travel, at: THREE.Vector3, much = 1) {
    const { kind, ahead, feel } = go, { dust } = feel, across = { x: -ahead.z, z: ahead.x };
    if (kind === "r") { for (const s of [-1, 1]) fx.woodDust(at, dust * 0.5 * much, { along: { x: ahead.x * 0.8 + across.x * s, z: ahead.z * 0.8 + across.z * s }, spread: 0.4, power: 1.35 }); }
    else if (kind === "e") { fx.woodDust(at, dust * much, { power: 1.35, wide: 0.46 }); fx.groundMist(at, 7 * much, { far: 1, life: 0.5, opacity: 0.1, from: tones.pale }); }
    else if (kind === "c") { fx.woodDust(at, dust * much, { power: 1.1 }); fx.groundMist(at, 6 * much, { far: 0.9, life: 0.45, opacity: 0.1 }); }
    else if (kind === "k") { fx.woodDust(at, dust * 0.7 * much, { power: 0.9 }); fx.gold({ ...at, y: 0.06 }, 5 * much, { rise: 0.35, life: 0.7, spread: 0.45 }); }
    else if (kind === "a") fx.woodDust(at, dust * much, { along: ahead, spread: 0.8, power: 0.9 });
    else fx.woodDust(at, dust * much, { power: kind === "n" ? 1.05 : 0.75 });
  }
  /** The ring that the first landing of a king or a heavy piece leaves. */
  function landed(kind: PieceKind, at: THREE.Vector3, t: number, sway: number) {
    if (t < 0) return;
    const u = part(t, 0, kind === "e" ? 360 : 280), fade = 1 - u;
    if (u >= 1) return;
    if (kind === "k") signs.draw("ring", { ...at, y: 0.012 }, cell * (0.6 + 0.5 * easeOut(u)), GOLD, 0.75 * fade, 0.024);
    else if (kind === "e" || kind === "r") signs.draw("ring", { ...at, y: 0.012 }, cell * (0.52 + 0.62 * easeOut(u)), IVORY, 0.26 * fade * fade, 0.03);
    else if (kind === "a") signs.draw("ring", { ...at, y: 0.012 }, cell * (0.5 + 0.3 * easeOut(u)), sideTones[sway].glow, 0.4 * fade, 0.02);
  }

  /** The blow itself, for each kind that strikes. */
  function strike(go: Travel, at: THREE.Vector3, tier: number, sway: number, victim: string) {
    const { kind, ahead } = go, { burst } = go.feel, tone = tones.side[sway], hit = { x: at.x, y: cell * 0.14, z: at.z }, much = [0.72, 0.9, 1.15][tier], n = burst * much;
    fx.woodDust(at, n * 0.3, { power: 1.3 + go.feel.weight * 0.7, wide: 0.3 });
    if (kind === "r") { fx.woodChip(hit, n * 0.34, { along: ahead, spread: 0.85, power: 1.15 }); fx.spark(hit, n * 0.14, { along: ahead, spread: 0.6 }); fx.woodDust(at, n * 0.24, { along: ahead, spread: 0.45, power: 2.1 }); }
    else if (kind === "c") { fx.groundMist(at, 16 * much, { far: 1.7, life: 0.72, opacity: 0.17 }); fx.smoke({ ...hit, y: 0.12 }, 7 * much, { from: tones.ink, size: 0.85, life: 0.9, opacity: 0.17, rise: 0.8 }); fx.woodChip(hit, n * 0.2, { power: 1.05 }); fx.spark(hit, n * 0.1, { from: tones.gold }); }
    else if (kind === "n") { const across = { x: ahead.x * 0.6 - ahead.z, z: ahead.z * 0.6 + ahead.x }; fx.woodChip(hit, n * 0.3, { along: across, spread: 0.45 }); fx.spark(hit, n * 0.2, { along: across, spread: 0.4, from: tones.pale_[sway] }); }
    else if (kind === "e") { fx.groundMist(at, 15 * much, { far: 2, life: 0.66, opacity: 0.15, from: tones.pale }); fx.woodDust(at, n * 0.42, { power: 2.1, wide: 0.5 }); fx.woodChip(hit, n * 0.16, { power: 0.8 }); }
    else if (kind === "a") { fx.spark(hit, n * 0.42, { along: { x: -ahead.z, z: ahead.x }, spread: 0.5, from: tones.pale_[sway], power: 0.85 }); fx.woodChip(hit, n * 0.14); }
    else if (kind === "p") { fx.woodChip(hit, n * 0.24, { power: 0.8 }); if (tier === 2) fx.gold(hit, 18, { from: tone, rise: 1.1, life: 0.9, spread: 0.2 }); else fx.spark(hit, n * 0.16, { power: 0.7 }); }
    else { fx.gold(hit, n * 0.5, { rise: 1.2, life: 1, spread: 0.35 }); fx.spark(hit, n * 0.2, { from: tones.gold, power: 0.8 }); }
    // What remains of the strength of the captured one: a little smoke in its own dark colour
    fx.smoke({ ...hit, y: 0.1 }, 2 + tier * 2, { from: tones.deep[sideOf(victim)], size: 0.6, life: 0.75, opacity: 0.16, rise: 0.5 });
  }
  function strikeLight(go: Travel, at: THREE.Vector3, t: number, tier: number, sway: number) {
    if (t < 0) return;
    const { kind, ahead } = go, flash = fall(t, 0, 70), u = part(t, 0, 340), much = [0.5, 0.72, 1][tier] * (basic() ? 0.5 : 1);
    fx.sheets.draw("glow", { x: at.x, y: 0.1, z: at.z }, { size: cell * (0.9 + 0.5 * much), color: kind === "k" ? tones.gold : kind === "a" || kind === "p" ? tones.pale_[sway] : tones.ivory, alpha: 0.62 * flash * much });
    if (u >= 1) return;
    if (kind === "a") signs.draw("blade", { x: at.x, y: cell * 0.34, z: at.z }, cell * 0.95, tones.pale_[sway], 0.95 * (1 - part(t, 130, 320)), 0, part(t, 0, 150), Math.atan2(ahead.z, ahead.x) + 1.2);
    else if (kind !== "n" || tier > 0) {
      const wide = kind === "e" ? 2.3 : kind === "r" || kind === "c" ? 1.75 : 1.2;
      fx.sheets.draw("ring", { x: at.x, y: 0.03, z: at.z }, { size: cell * wide, color: kind === "k" ? tones.gold : tones.pale, alpha: 0.5 * (1 - u) ** 1.5 * much, more: [0.18 + 0.7 * easeOut(u), kind === "e" ? 0.3 : 0.16, sway * 0.4 + 0.2] });
    }
  }

  /** One move from beginning to end. Returns when the piece has landed. */
  function move({ from, to, code, taken }: Step, before: JanggiState, now: number, last: boolean) {
    const kind = kindOf(code), sway = sideOf(code), corners = wayOf(code, from, to).map(at => place(at)), quick = look.fast ? FAST : 1, go = travel(code, corners, cell, quick), end = go.to, pan = side(to), { feel } = go;
    const over = screenOf(before.board, code, from, to), key = `move ${to}`, settle = landTiming.bounce * quick;
    if (!taken) {
      const long = go.long;
      const cues: Cue[] = [hear(long, `land-${kind}`, { side: pan }), [long, () => touchDown(go, end)]];
      if (kind === "r") cues.push(hear(long * 0.14, "go-r", { side: side(from), loud: 0.7 + go.far * 0.06 }), [long * 0.3, () => fx.woodDust(go.from, 5, { along: { x: -go.ahead.x, z: -go.ahead.z }, spread: 0.7, power: 1.2 })], [long * 0.62, () => fx.woodDust(go.pose(0.62).at, 5, { power: 0.9 })]);
      if (kind === "c") cues.push(hear(0, "go-c", { side: side(from) }), [long * 0.2, () => { fx.woodDust(go.from, 6, { power: 1 }); fx.smoke({ ...go.from, y: 0.06 }, 2, { from: tones.mist, size: 0.5, opacity: 0.1, life: 0.6 }); }]);
      if (kind === "n") cues.push(hear(long * 0.42, "hop", { side: (side(from) + pan) / 2 }), [long * 0.42, () => fx.woodDust(go.pose(0.42).at, 4, { power: 0.8 })]);
      if (kind === "e") cues.push(hear(long * 0.1, "go-e", { side: side(from) }));
      play(key, now, long + landTiming.dust, cues, (t, scene) => {
        const piece = scene.seen.get(to), u = part(t, 0, long);
        if (last) scene.mark = smooth(part(t, long - 20, long + 160));
        if (!piece) return;
        if (u < 1) { pose(piece, go, u); wake(go, u, sway, 1); } else piece.at.y = rebound(t - long, feel.bounce * cell, settle);
        if (kind === "k") piece.rim = Math.max(piece.rim, 0.5 * Math.sin(Math.PI * part(t, 0, long + 200)));
        if (over !== null) { const at = part(t, long * 0.12, long * 0.95), seen = Math.sin(Math.PI * at); scene.seen.get(over)!.rim = 0.55 * seen; fx.sheets.draw("glow", up(over), { size: cell * 0.95, color: tones.pale_[sway], alpha: 0.26 * seen }); }
        landed(kind, end, t - long, sway);
      }, [from, to]);
      return long;
    }
    // A piece is captured: it holds its breath, strikes, and the other one is carried away.
    const tier = rankOf(taken), time = blow(go.touch * go.strike, feel.weight, look.calm ? 0 : feel.stop), land = go.strike + time.over, { hit } = time, gone = hit + feel.stop, captor = sway, prize = kind === "p" && tier === 2;
    const k = before.board.reduce((n, piece) => n + Number(!!piece && sideOf(piece) !== captor), 0), held_ = 16 - k, spot = tray(captor, Math.min(15, held_), near()), away = gone + takenTiming.push + takenTiming.lift * (look.fast ? 0.8 : 1);
    const cues: Cue[] = [
      hear(hit, `hit-${kind}`, { side: pan, loud: [0.84, 1, 1.18][tier] }), [hit, () => strike(go, end, tier, sway, taken)],
      hear(land, `land-${kind}`, { side: pan, loud: 0.55 }), [land, () => touchDown(go, end, 0.7)],
      hear(away, "tray", { side: captor === near() ? 0.3 : -0.3 }), [away, () => fx.woodDust(spot, 3, { power: 0.6 })],
    ];
    if (kind === "r") cues.push(hear(go.strike * 0.14, "go-r", { side: side(from) }), [go.strike * 0.3, () => fx.woodDust(go.from, 7, { along: { x: -go.ahead.x, z: -go.ahead.z }, spread: 0.7, power: 1.4 })]);
    if (kind === "c") cues.push(hear(0, "go-c", { side: side(from) }), [go.strike * 0.18, () => { fx.woodDust(go.from, 8, { power: 1.1 }); fx.smoke({ ...go.from, y: 0.06 }, 3, { from: tones.mist, size: 0.7, opacity: 0.13, life: 0.7 }); if (over !== null) fx.gather({ ...up(over), y: 0.1 }, 8, 1.1, 0.2, { from: tones.pale_[sway] }); }]);
    if (kind === "n") cues.push(hear(go.strike * 0.3, "hop", { side: side(from) }));
    if (kind === "e") cues.push(hear(go.strike * 0.1, "go-e", { side: side(from) }));
    if (kind === "k") cues.push([0, () => fx.gather({ ...go.from, y: 0.1 }, 16, 1.5, 0.3)]);
    if (prize) cues.push(hear(hit + 90, "prize", { side: pan }));
    play(key, now, Math.max(land + landTiming.dust, away + 90), cues, (t, scene) => {
      const piece = scene.seen.get(to), slow = time.at(t), u = clamp(slow / go.strike), rested = t >= land;
      if (last) scene.mark = smooth(part(t, land - 10, land + 170));
      if (piece) {
        if (!rested) { pose(piece, go, u); wake(go, u, sway, 1.25); } else piece.at.y = rebound(t - land, feel.bounce * cell * 1.15, settle);
        // Its edge lights up in the moment before the blow and goes out after it.
        piece.rim = Math.max(piece.rim, (kind === "k" ? 0.8 : 0.5) * held(t, 0, hit * 0.8, hit, hit + 260));
        piece.flash = 0.5 * fall(t, hit, 60) * (basic() ? 0.5 : 1);
        if (t >= hit && t < gone && !look.calm) { const shiver = Math.sin(t * 0.9) * cell * 0.008 * feel.weight; piece.at.x += shiver; piece.at.z -= shiver; }
      }
      if (over !== null) { const seen = Math.sin(Math.PI * part(t, 0, hit)); const screen = scene.seen.get(over); if (screen) screen.rim = 0.8 * seen; fx.sheets.draw("glow", up(over), { size: cell * 1.15, color: tones.pale_[sway], alpha: 0.4 * seen }); }
      strikeLight(go, end, t - hit, tier, sway);
      // The captured piece waits where it is until the blow, and is then pushed in its direction.
      const own = scene.trays[captor], kept = own.findIndex((each) => each.code === taken && each.at.distanceToSquared(spot) < 1e-4);
      if (t < away) {
        const victim = kept >= 0 ? own.splice(kept, 1)[0] : pieces.fresh(taken, end.clone()), pushed = easeOut(part(t, gone - 12, gone + takenTiming.push)), u_ = part(t, gone + takenTiming.push * 0.55, away), back = kind === "c" ? 0.55 : 1;
        const from_ = end.clone(); victim.at = carried(from_, go.ahead, spot, takenTiming.high, u_, takenTiming.pushed * cell * pushed * back * (0.7 + feel.weight * 0.45));
        victim.at.y = Math.max(victim.at.y, cell * 0.02 * pushed);
        const tremble = kind === "e" && t > hit - 60 && t < gone + 40 ? Math.sin(t * 0.7) * 0.05 : 0, toppled = (0.34 * Math.sin(Math.PI * Math.min(1, pushed * 0.6 + u_ * 0.5))) * (look.calm ? 0 : 1);
        victim.leanX = toppled * go.ahead.z + tremble; victim.leanZ = -toppled * go.ahead.x; victim.scale = 1 - (1 - small) * smooth(u_) - 0.16 * Math.sin(Math.PI * u_); victim.dull = 0.5 * (1 - u_) * pushed; victim.flash = 0.45 * fall(t, hit, 50);
        victim.shade = 1 - 0.5 * Math.sin(Math.PI * u_);
        scene.loose.push(victim);
      }
      quake(scene, t, hit, feel.weight * [0.4, 0.75, 1.15][tier]);
      landed(kind, end, t - land, sway);
    }, [from, to]);
    return land;
  }

  /** The king is attacked. It is told after the attacker has landed. */
  function check(state: JanggiState, at: number) {
    const { threat } = state;
    if (!threat) return;
    const { king, attackers } = threat, sway = (1 - threat.side) as 0 | 1, spot = up(king), seen = look.check && !look.calm, { dark, path, reach, word, hold, end } = checkTiming;
    const ways = attackers.map((i) => { const all = wayOf(state.board[i], i, king).map((each) => place(each, 0.02)); return all.slice(1).map((to, n) => [all[n], to] as const); });
    play("check", at, seen ? end : 420, [
      hear(seen ? reach - 240 : 0, "check", { side: side(king), loud: seen ? 1 : 0.6 }),
      ...(seen ? [[path, () => attackers.forEach((i) => fx.smoke({ ...up(i), y: 0.08 }, 3, { from: tones.ink, size: 0.6, opacity: 0.16, rise: 0.3, life: 0.7 }))] as Cue,
        [reach, () => { fx.groundMist(spot, 14, { far: 1.5, life: 0.62, opacity: 0.16, from: tones.blood }); fx.spark({ ...spot, y: cell * 0.2 }, 14, { from: tones.side[sway], power: 0.75 }); fx.gold({ ...spot, y: cell * 0.2 }, 14, { rise: 0.9, life: 0.8, spread: 0.5 }); fx.woodDust(spot, 18, { power: 1.5, wide: 0.5 }); }] as Cue,
        [hold, () => { fx.smoke({ x: middle.x, y: 0.55, z: middle.z }, 9, { from: tones.ink, size: 1.2, opacity: 0.1, life: 1, spread: 1.6, rise: 0.4 }); }] as Cue] : []),
    ], (t, scene) => {
      scene.alarm = seen ? smooth(part(t, reach - 40, reach + 110)) : smooth(part(t, 0, 260));
      if (!seen) return;
      scene.dim = Math.max(scene.dim, dark * held(t, 0, checkTiming.dim, hold, end));
      const flash = fall(t, 0, 90), grown = part(t, path, reach);
      for (const i of attackers) { const piece = scene.seen.get(i); if (piece) piece.rim = Math.max(piece.rim, 0.85 * held(t, 0, 90, reach, hold + 200)); fx.sheets.draw("glow", up(i), { size: cell * 1.3, color: tones.side[sway], alpha: 0.5 * flash }); }
      for (const [n, way] of ways.entries()) way.forEach(([from, to], m) => strokes.draw(from, to, { tone: sideTones[sway].glow, grown: part(grown, m / way.length, (m + 1) / way.length) * 1.06, gone: part(t, hold - 80, end - 60), alpha: 0.95, seed: n * 0.37 + m * 0.2 + 0.1, time: t / 1000, wide: 0.24 }));
      const wave = part(t, reach, reach + 420);
      if (wave > 0 && wave < 1) fx.sheets.draw("ring", spot, { size: cell * 2, color: tones.side[1], alpha: 0.55 * (1 - wave), more: [0.25 + 0.6 * easeOut(wave), 0.18, 0.4] });
      const piece = scene.seen.get(king); if (piece) { piece.gold = 1; piece.rim = Math.max(piece.rim, 0.7 * held(t, reach, reach + 90, hold, end)); }
      quake(scene, t, reach, 0.6);
      write(state.words.check, "red", t, { from: word, shown: word + 240, until: hold, end, high: compact ? 2 : 1.85, glow: 0.08, avoid: [king, ...attackers] });
    });
  }
  /** The attack is over: the king has stepped aside, the attacker was captured, or something stands in between. */
  function free(before: JanggiState, next: JanggiState, step: Step, at: number) {
    const threat = before.threat!, code = step.code, king = next.board.indexOf(threat.side ? "k" : "K"), own = kindOf(code) === "k", took = !!step.taken && threat.attackers.includes(step.to), sway = threat.side, spot = up(king), seen = look.check && !look.calm, guard = up(step.to);
    play("free", at, freeTiming.end, [hear(20, "free", { side: side(king) }), ...(seen ? [[60, () => {
      fx.smoke({ ...up(threat.king), y: 0.06 }, 6, { from: tones.blood, size: 0.7, opacity: 0.17, rise: 0.7, life: 0.75, spread: 0.4 });
      if (took) fx.spark({ ...guard, y: cell * 0.2 }, 10, { from: tones.pale_[sway], power: 0.6 });
      else if (!own) fx.woodDust(guard, 8, { power: 1.1 });
      else fx.gold({ ...spot, y: 0.08 }, 8, { rise: 0.6, life: 0.7, spread: 0.4 });
    }] as Cue] : [])], (t, scene) => {
      const u = part(t, 0, freeTiming.shrink), wave = part(t, 110, freeTiming.end);
      // The warning draws together and turns into smoke.
      if (u < 1) signs.draw("alarm", up(threat.king, 0.012), cell * (0.78 - 0.26 * easeOut(u)), CRIMSON, 0.9 * (1 - u), 0.035);
      if (!seen || wave <= 0 || wave >= 1) return;
      const tone = tones.side[sway];
      fx.sheets.draw("polygon", { ...spot, y: 0.03 }, { size: cell * (0.8 + 0.55 * easeOut(wave)), color: tone, alpha: 0.5 * (1 - wave), more: [8, 1, 0.12], turn: lying });
      if (!own && !took) {
        // A wall of light stands for a moment where the way was blocked.
        const piece = scene.seen.get(step.to); if (piece) piece.rim = Math.max(piece.rim, 0.8 * (1 - wave));
        for (const s of [0, 1]) fx.sheets.draw("ring", { ...guard, y: 0.03 }, { size: cell * 1.25, color: tones.pale_[sway], alpha: 0.4 * (1 - wave), more: [0.35 + 0.35 * easeOut(wave) + s * 0.12, 0.12, s * 0.5] });
      }
      if (kindOf(code) === "a") signs.draw("frame", { ...spot, y: 0.014 }, cell * 0.86, sideTones[sway].pale, 0.7 * (1 - wave), 0.02);
    });
  }

  /** The end of a match that was won on the board. */
  function mate(state: JanggiState, at: number) {
    const { winner, threat } = state, lost = 1 - winner!, king = threat?.king ?? state.board.indexOf(lost ? "k" : "K"), own = state.board.indexOf(winner ? "k" : "K"), spot = up(king), home = up(own), T = mateTiming, tone = tones.side[winner!], mine = state.own === winner || state.own === null, calm = mine ? 1 : 0.62;
    const ways = (threat?.attackers ?? []).map((i) => { const all = wayOf(state.board[i], i, king).map((each) => place(each, 0.02)); return all.slice(1).map((to, n) => [all[n], to] as const); });
    const more = basic() ? 0.5 : fancy() ? 1 : 0.8;
    play("end", at, T.end, [
      [0, () => sound.hush("ambience", 1.6)], hear(T.hit, "final", { side: side(king) }), hear(T.break, "crack", { side: side(king), loud: 0.8 }),
      hear(T.spread, mine ? "win" : "lose"),
      [T.hit, () => {
        fx.woodDust(spot, 46 * more, { power: 2.5, wide: 0.5 }); fx.woodChip({ ...spot, y: cell * 0.2 }, 24 * more, { power: 1.1 }); fx.groundMist(spot, 20 * more, { far: 2.6, life: 0.9, opacity: 0.17 });
        fx.gold({ ...spot, y: cell * 0.25 }, 50 * more * calm, { rise: 1.5, life: 1.3, spread: 0.4, power: 1.7 }); fx.gold({ ...spot, y: cell * 0.25 }, 22 * more, { from: tone, rise: 1.2, life: 1.1, power: 1.5 }); fx.spark({ ...spot, y: cell * 0.3 }, 26 * more, { from: tones.gold, power: 1.1 });
      }],
      [T.break + 250, () => fx.smoke({ ...spot, y: cell * 0.3 }, 12 * more, { from: tones.ink, size: 0.95, opacity: 0.22, rise: 0.7, life: 1.3, spread: 0.3 })],
      [T.break + 620, () => fx.smoke({ ...spot, y: cell * 0.3 }, 10 * more, { from: tones.ink, size: 1.1, opacity: 0.16, rise: 0.6, life: 1.4, spread: 0.5 })],
      [T.spread, () => { fx.gold({ ...home, y: cell * 0.3 }, 34 * more * calm, { rise: 1.7, life: 1.5, spread: 0.5 }); if (mine) fx.leaf(layout.across / 2, layout.deep / 2, 90 * more, 3.2, tone); }],
      [T.spread + 700, () => { if (mine) fx.leaf(layout.across / 2, layout.deep / 2, 60 * more, 3.2, tone); }],
      [T.calm, () => fx.smoke({ x: middle.x, y: 0.55, z: middle.z }, 6, { from: tones.mist, size: 1.3, opacity: 0.07, spread: 2, life: 1 })],
      [T.end - 400, () => sound.hush("ambience", -1)],
    ], (t, scene) => {
      const still = held(t, 0, 420, T.spread, T.calm), hit = t - T.hit, flash = fall(t, T.hit, 130), stop = hit > 0 && hit < T.stop;
      scene.dim = Math.max(scene.dim, 0.34 * still);
      scene.fallen = smooth(part(t, T.break, T.fallen));
      scene.alarm = 1 - part(t, T.hit, T.hit + 200);
      for (const [n, way] of ways.entries()) way.forEach(([from, to], m) => strokes.draw(from, to, { tone: sideTones[winner!].glow, grown: part(smooth(part(t, 120, T.hit)), m / way.length, (m + 1) / way.length) * 1.06, gone: part(t, T.break, T.break + 700), seed: n * 0.37 + m * 0.2 + 0.1, time: t / 1000, wide: 0.26 }));
      for (const i of threat?.attackers ?? []) { const piece = scene.seen.get(i); if (piece) piece.rim = Math.max(piece.rim, 0.9 * held(t, 80, 400, T.break, T.fallen)); }
      fx.sheets.draw("glow", spot, { size: cell * 2.1, color: tones.ivory, alpha: 0.2 * still + 0.85 * flash });
      const wave = part(hit, T.stop, T.stop + 720), second = part(hit, T.stop + 120, T.stop + 900);
      if (wave > 0 && wave < 1) fx.sheets.draw("ring", spot, { size: cell * 5, color: tones.gold, alpha: 0.6 * (1 - wave) ** 1.4 * calm, more: [0.08 + 0.84 * easeOut(wave), 0.12, 0.2] });
      if (second > 0 && second < 1) fx.sheets.draw("ring", spot, { size: cell * 3.6, color: tone, alpha: 0.5 * (1 - second) ** 1.4, more: [0.1 + 0.8 * easeOut(second), 0.2, 0.7] });
      const piece = scene.seen.get(king);
      if (piece) { piece.flash = Math.max(0.7 * flash, stop ? 0.9 : 0); if (stop && !look.calm) piece.at.x += Math.sin(t * 0.9) * cell * 0.012; }
      const victor = scene.seen.get(own), glad = held(t, T.spread - 100, T.spread + 300, T.calm, T.end);
      if (victor) { victor.gold = 1; victor.rim = Math.max(victor.rim, 0.95 * glad * calm); victor.at.y = cell * 0.1 * smooth(held(t, T.spread - 100, T.spread + 350, T.calm, T.end)); }
      // The colour of the winner runs out into the wood.
      const u = part(t, T.spread, T.spread + 1200), { uniforms } = wood;
      if (u > 0) { uniforms.tintAt.value.set(home.x, home.z); uniforms.tintTone.value.copy(tone); uniforms.tintFar.value = easeOut(u, 2) * layout.deep * 1.3; uniforms.tintPower.value = 0.55 * (1 - part(t, T.calm - 300, T.end)) * calm; }
      if (hit > 0 && hit < 900) { uniforms.waveAt.value.set(spot.x, spot.z); uniforms.waveFar.value = easeOut(part(hit, 0, 900), 2) * layout.deep; uniforms.wavePower.value = 0.9 * (1 - part(hit, 0, 900)); }
      quake(scene, t, T.hit, 1.4);
      write(state.words.won, mine ? "gold" : "ivory", t, { from: T.word, shown: T.word + 620, until: T.calm + 100, end: T.end, high: compact ? 2.3 : 2.2, avoid: [king, own], glow: mine ? 0.55 : 0.25, slam: false });
    });
  }
  /** A match that somebody gave up or whose time ran out. Nothing breaks. */
  function calmly(state: JanggiState, at: number) {
    const { winner, ending } = state, late = ending === "timeout", long = late ? calmTiming.timeout : calmTiming.resign, own = state.board.indexOf(winner ? "k" : "K"), home = up(own), tone = tones.side[winner!], mine = state.own === winner || state.own === null;
    play("end", at, long + 700, [
      hear(0, late ? "bell" : "give"), hear(late ? 520 : 420, mine ? "won" : "lost"),
      [520, () => { fx.gold({ ...home, y: cell * 0.25 }, 26 * (mine ? 1 : 0.5), { rise: 1.3, life: 1.3, spread: 0.5 }); fx.gold({ ...home, y: cell * 0.2 }, 12, { from: tone, rise: 1, life: 1.1, spread: 0.5 }); }],
    ], (t, scene) => {
      scene.fallen = smooth(part(t, 0, 700)); scene.dim = Math.max(scene.dim, 0.1 * held(t, 0, 300, long, long + 500));
      const glad = held(t, 420, 760, long, long + 700), victor = scene.seen.get(own), wave = part(t, 480, 1250), { uniforms } = wood;
      if (victor) { victor.gold = 1; victor.rim = Math.max(victor.rim, 0.8 * glad); }
      fx.sheets.draw("glow", home, { size: cell * 1.7, color: tones.gold, alpha: 0.34 * glad });
      if (wave > 0 && wave < 1) { fx.sheets.draw("ring", home, { size: cell * 2.6, color: tones.gold, alpha: 0.42 * (1 - wave), more: [0.2 + 0.7 * easeOut(wave), 0.14, 0.3] }); uniforms.waveAt.value.set(home.x, home.z); uniforms.waveFar.value = easeOut(wave, 2) * layout.deep * 0.8; uniforms.wavePower.value = 0.5 * (1 - wave); }
      write(state.words.won, mine ? "gold" : "ivory", t, { from: 620, shown: 1120, until: long - 100, end: long + 500, high: compact ? 1.9 : 1.7, avoid: [own], glow: 0.3, slam: false });
    });
  }
  /** Nobody won: the light of both sides meets in the middle and becomes one ring of ink. */
  function even(state: JanggiState, at: number) {
    const long = calmTiming.draw, kings = ["K", "k"].map((king) => up(state.board.indexOf(king), 0.1)), path = Array.from({ length: 18 }, () => new THREE.Vector3());
    play("end", at, long + 500, [hear(260, "drawn"), [820, () => { fx.smoke({ x: middle.x, y: 0.1, z: middle.z }, 10, { from: tones.ink, size: 1, opacity: 0.17, spread: 0.6, rise: 0.3, life: 1.1 }); tones.side.forEach((from) => fx.gold({ x: middle.x, y: 0.15, z: middle.z }, 12, { from, rise: 0.9, life: 1.1, spread: 0.6 })); }]], (t, scene) => {
      const u = smooth(part(t, 80, 820)), ring = part(t, 800, 1900), gone = part(t, 1500, long);
      scene.dim = Math.max(scene.dim, 0.1 * held(t, 0, 300, long - 300, long + 300));
      kings.forEach((king, s) => {
        path.forEach((to, k) => { const v = clamp(u - (1 - k / (path.length - 1)) * 0.4 * (1 - 0.5 * u)); to.lerpVectors(king, new THREE.Vector3(middle.x, 0.1, middle.z), v); to.x += Math.sin(v * Math.PI) * cell * 1.2 * (s ? -1 : 1); });
        if (t < 1100) fx.strips.draw(path, { look: "comet", color: tones.side[s], width: cell * 0.2, power: 1.2, alpha: 0.9 * (1 - part(t, 760, 1100)), seed: s });
        const piece = scene.seen.get(state.board.indexOf(s ? "k" : "K")); if (piece) piece.rim = Math.max(piece.rim, 0.7 * held(t, 0, 250, 900, 1700));
      });
      if (ring > 0) { signs.draw("ink", { x: middle.x, y: 0.02, z: middle.z }, cell * 2.9, 0x17110e, 0.66 * (1 - gone), 0.1 + 0.62 * easeOut(ring), 0.37); fx.sheets.draw("ring", { x: middle.x, y: 0.03, z: middle.z }, { size: cell * 3.2, color: tones.ivory, alpha: 0.34 * (1 - ring), more: [0.15 + 0.75 * easeOut(ring), 0.12, 0.2] }); }
      write(state.words.draw, "ivory", t, { from: 900, shown: 1350, until: long - 150, end: long + 450, high: compact ? 1.9 : 1.7, glow: 0.2, slam: false });
    });
  }

  /** The opening: the board comes out of the dark and the pieces are set down, the kings first and the soldiers last. */
  function start(state: JanggiState, now: number) {
    const order: PieceKind[] = ["k", "a", "r", "e", "n", "c", "p"], { board, rows, drop, end } = startTiming, quick = look.fast ? FAST : 1, when = new Map<number, number>();
    state.board.forEach((code, i) => { if (code) when.set(i, board + order.indexOf(kindOf(code)) / order.length * (rows - drop) + Math.abs(side(i)) * 110); });
    const landings = order.map((_, k): Cue => hear((board + k / order.length * (rows - drop) + drop + 30) * quick, "deal", { loud: 0.5 + k * 0.07, side: k % 2 ? 0.2 : -0.2 }));
    play("start", now, end * quick, [...landings, ...[...when].filter((_, k) => k % 3 === 0).map(([i, at]): Cue => [(at + drop) * quick, () => fx.woodDust(up(i), 3, { power: 0.7 })]),
      [rows * quick, () => { for (let k = 0; k < 4; k++) fx.smoke({ x: middle.x + (k - 1.5) * cell * 2, y: 0.1, z: middle.z }, 1, { from: tones.mist, size: 1.3, opacity: 0.07, drift: { x: 1.2, z: 0 } }); }]], (t_, scene) => {
      const t = t_ / quick; scene.dim = Math.max(scene.dim, 0.5 * (1 - smooth(part(t, 0, 520))));
      for (const [i, at] of when) { const piece = scene.seen.get(i), u = part(t, at, at + drop); if (!piece) continue; if (u <= 0) { scene.seen.delete(i); continue; } piece.at.y = cell * 1.5 * (1 - u * u) + rebound(t - at - drop, cell * 0.05, 110); piece.scale = 1 + 0.1 * (1 - u); piece.there = smooth(part(u, 0, 0.35)) || 0.02; }
      wood.uniforms.sweep.value = -1 + 2 * part(t, 150, end); wood.uniforms.sweepPower.value = 0.5 * Math.sin(Math.PI * part(t, 150, end));
    });
  }
  /** A horse and an elephant change places, each on its own side of a circle. */
  function swap(before: JanggiState, next: JanggiState, now: number) {
    const moved = next.board.flatMap((code, i) => (code && before.board[i] && code !== before.board[i] ? [i] : [])), pairs: [number, number][] = [];
    for (const i of moved) if (moved.includes(i + 1) && next.board[i] === before.board[i + 1]) pairs.push([i, i + 1]);
    const long = startTiming.swap * (look.fast ? FAST : 1);
    if (pairs.length) play("swap", now, long + 200, [hear(0, "swap"), hear(long, "deal", { loud: 0.7 }), [long, () => pairs.forEach(([a, b]) => { fx.woodDust(up(a), 4); fx.woodDust(up(b), 4); })]], (t, scene) => {
      const u = smooth(part(t, 0, long));
      if (u < 1) for (const [a, b] of pairs) for (const [i, from] of [[a, b], [b, a]]) { const piece = scene.seen.get(i); if (!piece) continue; const s = point(from), e = point(i), turn = Math.PI * u, mid = s.clone().add(e).multiplyScalar(0.5), arm = s.sub(mid); piece.at.set(mid.x + arm.x * Math.cos(turn) - arm.z * Math.sin(turn), cell * (i === a ? 0.5 : 0.22) * Math.sin(Math.PI * u), mid.z + arm.x * Math.sin(turn) + arm.z * Math.cos(turn)); }
    });
    return pairs.length ? long : 0;
  }
  function kickoff(before: JanggiState, next: JanggiState, now: number) {
    const at = swap(before, next, now) + startTiming.word;
    play("kickoff", now + at, 1250, [hear(0, "begin"), [60, () => fx.groundMist({ x: middle.x, y: 0, z: middle.z }, 10, { far: 3, life: 0.9, opacity: 0.08 })], [480, () => shine(0)]], (t, scene) => {
      write(next.words.start, "gold", t, { from: 0, shown: 300, until: 760, end: 1250, high: compact ? 2 : 1.8, glow: 0.4 });
      const king = scene.seen.get(next.board.indexOf("K")); if (king) king.rim = Math.max(king.rim, 0.7 * held(t, 400, 620, 900, 1250));
    });
  }

  /** Moves are taken back, the last one first. */
  function undo(before: JanggiState, steps: Step[], now: number) {
    const quick = look.fast ? FAST : 1, one = undoTiming.one * quick, kept: [number, number] = [0, 0], start = [0, 1].map((player) => before.board.filter((code) => code && sideOf(code) !== player).length);
    steps.forEach(({ from, to, code, taken }, n) => {
      const at = n * one, go = travel(code, [point(to), point(from)], cell), captor = sideOf(code), spot = taken ? tray(captor, 15 - start[captor] - kept[captor]++, near()) : null;
      play(`undo ${from}`, now, at + one + 200, [hear(at, "undo", { side: side(to) }), hear(at + one, "drop", { side: side(from) }), [at + one, () => fx.woodDust(up(from), 3, { power: 0.5 })]], (t, scene) => {
        const u = smooth(part(t, at, at + one));
        // A later step may move the same piece on, so each of them only speaks for its own time.
        const later = steps.slice(n + 1).find((step) => step.to === from), own = scene.seen.get(later ? later.from : from);
        if (own && t < at + one && (t >= at || !n)) { own.at.lerpVectors(go.from, go.to, u); own.at.y = cell * 0.3 * Math.sin(Math.PI * u); }
        if (own && n && t < at && !steps.slice(0, n).some((step) => step.from === to || (step.to === to && step.taken))) own.at.copy(go.from);
        if (taken && spot) {
          const next = steps.slice(n + 1).find((step) => step.to === to), back = scene.seen.get(next ? next.from : to);
          if (back && t < at + one) { const v = part(t, at + 60 * quick, at + one); back.at = carried(spot, go.ahead, point(to), 1.1, v, 0); back.scale = small + (1 - small) * smooth(v); back.rim = 0.4 * Math.sin(Math.PI * v); }
        }
      }, steps.flatMap((step) => [step.from, step.to]));
    });
  }

  const clear = () => { shows.clear(); fx.clear(); sound.hush("shows"); };
  return {
    get busy() { return shows.size > 0; },
    clear,
    tune(next: JanggiState["look"]) { look = next; },
    /** The doors have opened. Whoever joins a match that goes on finds everything in its place. */
    open(state: JanggiState) { if (!state.count && !state.ending && state.board.filter(Boolean).length === 32 && !look.calm) start(state, clock.now()); },
    /** Finds out what has happened between two states. Whatever cannot be told apart simply lies there. */
    change(before: JanggiState | undefined, next: JanggiState) {
      const now = clock.now(), still = look.calm;
      if (!before) return;
      if (before.run !== next.run) { clear(); if (next.phase === "setup" && !still) start(next, now); return; }
      const what = whatHappened(before, next), ended = next.ending && !before.ending;
      if (before.phase === "setup") {
        if (next.phase === "playing" && !next.count) { shows.delete("start"); if (still) sound.play("begin"); else kickoff(before, next, now); return; }
        if (next.phase === "setup") { if (!still && what.kind === "other") swap(before, next, now); return; }
      }
      let free_ = now;
      if (what.kind === "played") {
        const [step] = what.steps;
        // What is still on its way anywhere else may arrive; whatever touches these two places is over.
        for (const [key, { cells }] of shows) if (cells.includes(step.from) || cells.includes(step.to) || ["check", "free", "kickoff", "start", "swap"].includes(key) || key.startsWith("undo")) shows.delete(key);
        if (still) { sound.play(step.taken ? `hit-${kindOf(step.code)}` : `land-${kindOf(step.code)}`, { side: side(step.to) }); free_ = now + 60; } else free_ = now + move(step, before, now, true);
        if (next.threat && !ended && !(next.threat.mate && next.ending)) check(next, free_);
        else if (before.threat && before.threat.side === sideOf(step.code) && !next.ending) free(before, next, step, free_);
      } else if (what.kind === "undone") { clear(); if (still) sound.play("undo"); else undo(before, what.steps, now); }
      else if (what.kind === "other") clear();
      if (ended) {
        shows.delete("check"); shows.delete("free");
        if (still) { sound.play(next.ending === "draw" ? "drawn" : next.own === next.winner || next.own === null ? "won" : "lost"); return; }
        if (next.ending === "mate") mate(next, free_ + 180); else if (next.ending === "draw") even(next, free_ + 60); else calmly(next, free_ + 60);
      }
    },
    /** Ends what an impatient player does not want to wait for. */
    skip() { shows.delete("end"); shows.delete("check"); },
    step(now: number) {
      for (const [key, show] of shows) { if (now < show.end + 400) show.cues.to(now - show.start); if (now >= show.end) shows.delete(key); }
      return shows.size > 0;
    },
    /** How strongly the king is warned while nothing tells it otherwise. */
    draw(now: number, scene: Scene) { for (const { start: from, draw } of shows.values()) { const t = now - from; if (t >= 0) draw(t, scene); else if (shows.get("end")?.start === from) scene.fallen = 0; } if (shows.has("check") && now < shows.get("check")!.start) scene.alarm = 0; },
  };
}
export type JanggiShows = ReturnType<typeof createShows>;
