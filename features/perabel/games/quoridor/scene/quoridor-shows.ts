import * as THREE from "three";
import { calmEndTiming, counts, moveTiming, openTiming, showShare, undoTiming, winTiming, type Shows as Much } from "@/features/perabel/games/quoridor/quoridor-config";
import { nextToGoal, reaches, whatHappened, type EventName, type Move, type QuoridorState, type Wall } from "@/features/perabel/games/quoridor/quoridor-state";
import { tones, type Fx } from "@/features/perabel/games/quoridor/scene/quoridor-fx";
import { BLOCK, INNER, type QuoridorLayout } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import { pawnFlight, pawnReturn, rest, wallFlight, wallMoments, wallReturn, type Pose } from "@/features/perabel/games/quoridor/scene/quoridor-motion";
import type { PawnLook, WallLook } from "@/features/perabel/games/quoridor/scene/quoridor-pieces";
import type { Plates } from "@/features/perabel/games/quoridor/scene/quoridor-plates";
import type { Signs } from "@/features/perabel/games/quoridor/scene/quoridor-signs";
import type { Board, Lights } from "@/features/perabel/games/quoridor/scene/quoridor-wood";
import type { QuoridorSound } from "@/features/perabel/games/quoridor/sound/quoridor-sound";
import { PLACE_LEAD } from "@/features/perabel/games/quoridor/sound/sound-map";
import { clamp, createTimeline, easeOut, held, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** Everything of one picture that a show may change. It is laid out anew for each of them from what the server said last. */
export type Picture = {
  pawns: PawnLook[]; walls: WallLook[];
  /** How much of the mark of the last move is seen, on the cell that was left and where it went. */
  from: number; to: number;
  /** The wall that is only thought of stays until the real one has arrived. */
  thought: number; dim: number;
};
type Kit = { sound: QuoridorSound; fx: Fx; signs: Signs; board: Board; plates: Plates; lights: Lights; layout: QuoridorLayout; high: number; onEvent: (name: EventName) => void };
type Show = {
  start: number; length: number; cues: ReturnType<typeof createTimeline>;
  /** Moves things, and then draws what lies or shines around them. */
  pose?: (t: number, picture: Picture) => void; paint?: (t: number, picture: Picture) => void;
  /** Runs faster from this moment on, because something else has happened meanwhile. */
  haste?: { at: number; from: number }; action: boolean;
};
const LEAD = 30, HASTE = 2.6, fall = (t: number, at: number, ms: number) => (t < at ? 0 : Math.exp(-(t - at) / ms));
/** How much deeper a wall stands on the board than the blocks are high. */
export const SUNK = -BLOCK + 0.025, IN_RACK = -0.12;

/** What happens on the board, told over time. No show changes the match; each only says how things look at its moment. */
export function createShows({ sound, fx, signs, board, plates, lights, layout, high, onEvent }: Kit) {
  const shows = new Map<string, Show>(), { cell, step, at, cross, yaw, rails, wall: plank, pan, size } = layout;
  let look: { shows: Much; calm: boolean } = { shows: "fancy", calm: false }, ending: { kind: string; since: number; home: number } | null = null, before: QuoridorState | null = null;
  const told = new Set<number>(), glow = new THREE.Vector3();
  const timeOf = (show: Show, now: number) => (show.haste && now > show.haste.at ? show.haste.from + (now - show.haste.at) * HASTE : now - show.start);
  function play(key: string, start: number, length: number, cues: Cue[], show: Pick<Show, "pose" | "paint"> & { action?: boolean }) { shows.set(key, { start, length, cues: createTimeline(cues), action: false, ...show }); }
  /** Asks for a sound a moment ahead, so that it is heard exactly when wood meets wood. */
  const hear = (ms: number, name: Parameters<QuoridorSound["play"]>[0], options: Parameters<QuoridorSound["play"]>[1] = {}): Cue => [Math.max(0, ms - LEAD), () => sound.play(name, { delay: Math.min(ms, LEAD), ...options })];
  const tell = (ms: number, name: EventName): Cue => [ms, () => onEvent(name)];
  const share = () => showShare[look.shows].lights;

  const rackPose = (id: number): Pose => { const { seat, slot } = layout.ownerOf(id), rail = rails[seat], { x, z } = rail.slots[slot]; return rest(x, rail.top + IN_RACK * rail.scale, z, 0, rail.scale); };
  const boardPose = ({ x, y, dir }: Wall): Pose => { const spot = cross(x, y); return rest(spot.x, SUNK, spot.z, yaw(dir)); };
  const along = (dir: Wall["dir"]) => (yaw(dir) ? { x: 0, z: 1 } : { x: 1, z: 0 });

  function movePawn(now: number, { seat, from, to, way, over }: Move, last: boolean) {
    const slow = last ? winTiming.slow : 1, { lift, land, rest: still } = moveTiming[way], a = at(from), b = at(to), c = over === null ? null : at(over), side = pan(b.x), hit = land * slow, tone = tones.bright[seat % 4];
    const cues: Cue[] = [hear(0, "lift", { side: pan(a.x) }), hear(hit, last ? "arrive" : way === "jump" ? "land" : "step", { side, loud: way === "diagonal" ? 0.94 : 1 }), tell(0, way === "jump" ? "PAWN_JUMP" : way === "diagonal" ? "PAWN_DIAGONAL" : "PAWN_MOVE"), tell(hit, "PAWN_LAND"),
      [hit, () => fx.dust({ x: b.x, y: 0, z: b.z }, way === "jump" ? counts.jump : counts.move, { power: way === "jump" ? 1.25 : 0.85, wide: cell * 0.33 })]];
    if (way !== "step") cues.push(hear(lift * slow, "air", { side, loud: way === "jump" ? 1 : 0.62 }));
    play(`pawn ${seat}`, now, Math.max(still * slow, hit + 420), cues, {
      action: true,
      pose(t, picture) {
        const pawn = picture.pawns[seat]; pawnFlight(pawn, way, a, b, c, cell, t, slow);
        picture.to = Math.min(picture.to, part(t, hit - 10, hit + 30)); picture.from = Math.min(picture.from, part(t, lift, hit));
        // The lacquer catches the lamp at the top of a jump.
        if (way === "jump") pawn.glow = Math.max(pawn.glow, 0.3 * share() * Math.sin(Math.PI * part(t, lift * slow, hit)) ** 3 + 0.34 * share() * fall(t, hit, 110));
      },
      paint(t, { pawns }) {
        if (way === "step" || !share()) return;
        const u = part(t, hit, hit + 380), soft = way === "jump" ? 1 : 0.45;
        if (u > 0 && u < 1) signs.draw("pulse", b.x, 0.007, b.z, { size: cell * 0.62, color: tone, alpha: 0.3 * soft * (1 - u) ** 2 * share(), u: 0.3 + 0.62 * easeOut(u), v: seat, shine: 0.7 });
        // A breath of colour hangs in the air behind it.
        const flying = part(t, lift * slow, hit); if (way === "jump" && flying > 0.05 && t < hit + 90) { const { x, y, z } = pawns[seat], back = 0.16 * Math.sin(Math.PI * flying); fx.sheets.draw("glow", glow.set(x - (b.x - a.x) * back * 0.35, y + high * 0.42, z - (b.z - a.z) * back * 0.35), { size: cell * 0.42, color: tone, alpha: 0.075 * Math.sin(Math.PI * flying) * share() }); }
      },
    });
    return hit;
  }
  function placeWall(now: number, wall: Wall, id: number, last: boolean) {
    const a = rackPose(id), b = boardPose(wall), moments = wallMoments(a, b), { lift, carry, sink, settle, light } = moments, way = along(wall.dir), side = pan(b.x), half = plank.long / 2, tone = tones.bright[wall.seat % 4];
    play(`wall ${id}`, now, light + 260, [hear(0, "slide", { side: pan(a.x) }), hear(lift + 40, "swing", { side: side * 0.6 }), hear(Math.max(0, sink - PLACE_LEAD * 1000), last ? "last" : "place", { side }), tell(0, "WALL_PLACE"), tell(sink, "WALL_IMPACT"), ...(last ? [tell(sink, "WALL_LAST_USED")] : []),
      [sink, () => { fx.dust({ x: b.x, y: 0, z: b.z }, last ? counts.lastWall : counts.wall, { line: { ...way, half }, power: 1.1 }); }]], {
      action: true,
      pose(t, picture) {
        const one = picture.walls[id]; wallFlight(one, a, b, t, moments);
        // The lamp glides over its edge on the way, both ends flash when it locks, and then the colour of its owner runs along it once.
        const fly = part(t, lift, carry), run = part(t, settle - 20, light); one.ends = Math.max(one.ends, share() * (0.9 * fall(t, sink, 95) + 0.35 * Math.sin(Math.PI * part(t, 0, lift + 60)) * Number(last)));
        if (fly > 0 && fly < 1) { one.run = fly * 1.3 - 0.15; one.power = 0.4 * share() * Math.sin(Math.PI * fly); } else if (run > 0) { one.run = smooth(run) * 1.3 - 0.15; one.power = 0.95 * share() * Math.sin(Math.PI * run); }
        one.mark *= part(t, settle, light); picture.thought = Math.min(picture.thought, 1 - part(t, carry, sink));
      },
      paint(t) {
        // Only the grooves that are really closed: a thin light runs from the middle to both ends, and shade stays there for a moment.
        const u = part(t, sink, sink + 340), gone = 1 - part(t, sink + 220, light + 240); if (u <= 0 || gone <= 0) return;
        for (const s of [-1, 1]) signs.draw("shade", b.x + way.x * s * half, 0.005, b.z + way.z * s * half, { size: cell * 0.34, alpha: 0.4 * smooth(u) * gone, u: 1 });
        signs.draw("spread", b.x, 0.007, b.z, { size: half + 0.3, deep: plank.thin / 2 + 0.3, yaw: b.yaw, color: tone, alpha: 0.6 * gone * share(), u: easeOut(u), shine: 0.6 });
      },
    });
    return sink;
  }

  /** What a match leaves on the board once somebody has arrived: their side stays lit. */
  function goalLine(next: QuoridorState, since: number, now: number) {
    const { winner } = next.ending!, { goal, cell: home } = next.pawns[winner], tone = tones.bright[winner % 4], t = now - since;
    for (let i = 0; i < size * size; i++) if (reaches(i, goal, size)) {
      const away = Math.abs(i % size - home % size) + Math.abs(Math.floor(i / size) - Math.floor(home / size)), from = winTiming.line + away * winTiming.apart, u = part(t, from, from + 260); if (!u) continue;
      const spot = at(i), calm = 1 - 0.42 * smooth(part(t, 2300, winTiming.end)); signs.draw("gold", spot.x, 0.0045, spot.z, { size: cell / 2, color: tones.gold.clone().lerp(tone, 0.3), alpha: smooth(u) * (0.8 + 0.5 * fall(t, from + 120, 170)) * calm, u: part(t, from, from + 620), shine: 0.35, yaw: 0 });
    }
  }
  function win(now: number, next: QuoridorState, hit: number) {
    const { winner } = next.ending!, { cell: home, goal } = next.pawns[winner], spot = at(home), side = layout.side(goal), line = { x: Math.abs(side.z), z: Math.abs(side.x), half: INNER * 0.9 }, lost = next.own !== null && next.own !== winner, festive = lost ? 0.45 : 1, edge = { x: side.x * (size - 1) / 2 * step, y: 0.03, z: side.z * (size - 1) / 2 * step };
    const few = ([a, b]: readonly [number, number]) => [Math.round(a * festive), Math.round(b * festive)] as const, { slow: _slow, air, rise, fall: down, plate, shown, end } = winTiming; void _slow;
    ending = { kind: "arrive", since: now, home };
    play("end", now, end, [tell(hit, "GOAL_REACHED"), tell(hit + 1, lost ? "GAME_LOSE" : "GAME_WIN"), tell(end, "GAME_END"), hear(hit + 90, lost ? "lose" : "win"),
      [air, () => { fx.gold(edge, few(counts.dust), { along: line, spread: 0.22 }); }], ...(lost ? [] : [[rise + 120, () => fx.flecks({ x: spot.x, y: high * 0.6, z: spot.z }, counts.flecks, winner)] as Cue]), hear(down, "step", { side: pan(spot.x), loud: 0.6 })], {
      pose(t, picture) {
        const pawn = picture.pawns[winner], u = part(t, rise, down);
        // Raised once, slowly, and set down again. The others stay where they are.
        if (u > 0 && u < 1 && !lost) pawn.y += 0.34 * Math.sin(Math.PI * smooth(u)) ** 1.5;
        pawn.glow = Math.max(pawn.glow, (0.14 + 0.16 * held(t, hit, hit + 300, 2000, 2900)) * part(t, hit - 40, hit + 260)); pawn.gold = Math.max(pawn.gold, 0.75 * part(t, hit, hit + 400));
        picture.dim = Math.max(picture.dim, (lost ? 0.2 : 0.3) * held(t, 900, 1500, 2700, end));
      },
      paint(t, { pawns }) {
        const wave = part(t, hit, hit + 620); if (wave > 0 && wave < 1) signs.draw("pulse", spot.x, 0.008, spot.z, { size: cell * 1.75, color: tones.gold, alpha: 0.55 * (1 - wave) ** 1.5 * festive, u: 0.12 + 0.82 * easeOut(wave), v: 3, shine: 0.55 });
        const lamp = held(t, 1000, 1600, 2700, end) * festive * share(); if (lamp > 0) { const pawn = pawns[winner]; fx.sheets.draw("glow", glow.set(pawn.x, 0.012, pawn.z), { size: cell * 1.9, color: tones.lamp, alpha: 0.16 * lamp }); signs.draw("pool", pawn.x, 0.009, pawn.z, { size: cell * 1.25, color: tones.lamp, alpha: 0.34 * lamp, shine: 0.8 }); }
        // One glint goes round the brass of the board.
        lights.round.value = Math.atan2(side.z, side.x) + Math.PI * 2 * smooth(part(t, 1100, 2300)); lights.roundPower.value = Math.max(lights.roundPower.value, held(t, 1060, 1250, 2150, 2400) * festive * share());
        lights.brassGlow.value = Math.max(lights.brassGlow.value, 0.16 * held(t, hit, hit + 200, 900, 1700) * festive);
        plates.winner({ seat: winner, name: next.names[winner], photo: next.photos[winner], won: next.words.won, reason: "" }, smooth(part(t, plate, plate + 380)), part(t, plate + 200, shown));
      },
    });
  }
  /** An end without an arrival: nobody walks. The winner and their plate are lit, and the reason is told. */
  function quietEnd(now: number, next: QuoridorState) {
    const { winner, kind } = next.ending!, { lift, plate, shown, end } = calmEndTiming, lost = next.own !== null && next.own !== winner; ending = { kind, since: now, home: next.pawns[winner].cell };
    play("end", now, end, [hear(60, "close"), ...(lost ? [] : [hear(380, "won")]), tell(0, lost ? "GAME_LOSE" : "GAME_WIN"), tell(end, "GAME_END")], {
      pose(t, picture) { const pawn = picture.pawns[winner], u = smooth(part(t, lift, lift + 400)); pawn.glow = Math.max(pawn.glow, 0.5 * u); pawn.gold = Math.max(pawn.gold, 0.6 * u); picture.dim = Math.max(picture.dim, 0.22 * held(t, 100, 700, end - 300, end)); },
      paint(t) { plates.winner({ seat: winner, name: next.names[winner], photo: next.photos[winner], won: next.words.won, reason: next.words.reason }, smooth(part(t, plate, plate + 320)), part(t, plate + 150, shown)); },
    });
  }
  function undoMove(now: number, { seat, from, to, way }: Move) {
    const a = at(from), b = at(to);
    play(`pawn ${seat}`, now, undoTiming.pawn + 40, [hear(0, "lift", { side: pan(a.x), loud: 0.8 }), hear(undoTiming.pawn, "undo", { side: pan(b.x) }), tell(0, "UNDO")], { action: true, pose(t, picture) { pawnReturn(picture.pawns[seat], a, b, moveTiming[way].high, cell, t); picture.from = picture.to = 0; } });
  }
  function undoWall(now: number, wall: Wall, id: number) {
    const a = boardPose(wall), b = rackPose(id);
    play(`wall ${id}`, now, undoTiming.wall + 40, [hear(0, "slide", { side: pan(a.x), loud: 0.8 }), hear(undoTiming.wall, "undo", { side: pan(b.x) }), tell(0, "UNDO")], { action: true, pose(t, picture) { wallReturn(picture.walls[id], a, b, t); } });
  }
  /** A light that runs along a goal once, when everybody can see that it is one step away. */
  function goalCall(now: number, seat: number, wait: number) { play(`goal ${seat}`, now + wait, 1250, [], { paint(t) { if (t <= 0) return; board.reach.flow[seat] = smooth(part(t, 0, 1250)) * 2.5 - 1.25; board.reach.power[seat] = Math.max(board.reach.power[seat], 0.7 * Math.sin(Math.PI * part(t, 0, 1250)) * share()); } }); }

  const self = {
    get busy() { return shows.size > 0; },
    /** When everything that moves will have arrived. */
    until(now: number) { let end = now; for (const show of shows.values()) if (show.action) end = Math.max(end, show.start + Math.min(show.length, 520)); const open = shows.get("open"); return open ? Math.max(end, open.start + openTiming.first) : end; },
    has: (key: string) => shows.has(key),
    /** The match begins: light, pawns, walls, and then the one who moves first. */
    open(state: QuoridorState, now: number) {
      const { sweep, pawns: fromPawns, pawnApart, pawnFall, walls: fromWalls, wallsEnd, first, end } = openTiming, { home, count } = layout, cues: Cue[] = [tell(0, "GAME_START")], order = state.pawns.map((_, seat) => (seat - home + count) % count);
      order.forEach((rel, seat) => cues.push(hear(fromPawns + rel * pawnApart + pawnFall, "tap", { side: pan(at(state.pawns[seat].cell).x) })));
      // The walls of everybody are heard as a few gentle handfuls, not one by one.
      for (let i = 0; i < 4; i++) cues.push(hear(fromWalls + 130 + i * 118, "rack", { side: (i % 2 ? 0.5 : -0.5) * (i > 1 ? 0.6 : 1), loud: 1 - i * 0.12 }));
      play("open", now, end, cues, {
        pose(t, picture) {
          order.forEach((rel, seat) => { const pawn = picture.pawns[seat], from = fromPawns + rel * pawnApart, u = part(t, from, from + pawnFall), after = part(t, from + pawnFall, from + pawnFall + 110); pawn.there = part(t, from, from + 90); pawn.y += 0.62 * (1 - u * u) + 0.018 * Math.sin(Math.PI * after) * (1 - after); });
          picture.walls.forEach((one, id) => { const { seat, slot } = layout.ownerOf(id), many = layout.starts[seat], k = many > 1 ? slot / (many - 1) : 0, from = fromWalls + k * (wallsEnd - fromWalls - 230) + (seat * 37 + slot * 53) % 40, long = 190 + (slot * 71 + seat * 29) % 50, u = part(t, from, from + long); one.there = part(t, from, from + 80); one.y += 0.5 * (1 - u * u); });
          const begins = state.turn; if (begins !== null) { const u = held(t, first, first + 160, end - 200, end); picture.pawns[begins].glow = Math.max(picture.pawns[begins].glow, 0.42 * u); plates.shine(begins, u); }
        },
        paint(t) {
          lights.sweep.value = -0.75 + 1.5 * smooth(part(t, 0, sweep)); lights.sweepPower.value = Math.max(lights.sweepPower.value, Math.sin(Math.PI * part(t, 0, sweep)) * 0.85 * share());
          const begins = state.turn; if (begins === null || t < first) return;
          board.reach.flow[begins] = smooth(part(t, first, end)) * 2.5 - 1.25; board.reach.power[begins] = Math.max(board.reach.power[begins], 0.8 * Math.sin(Math.PI * part(t, first, end)) * share());
        },
      });
    },
    /** Hears about every state and decides what is shown of it. Returns when the last thing of it touches the wood, or null when nothing was shown. */
    change(next: QuoridorState, now: number): number | null {
      const last = before; before = next; look = next.look;
      if (last && last.run !== next.run) { shows.clear(); fx.clear(); sound.hush(); told.clear(); ending = null; }
      if (!last || last.run !== next.run) {
        if (next.ending) ending = { kind: next.ending.kind, since: now - 1e6, home: next.pawns[next.ending.winner].cell };
        next.pawns.forEach((_, seat) => { if (nextToGoal(next, seat, size)) told.add(seat); });
        return null;
      }
      const what = whatHappened(last, next, size), calm = look.calm, over = !!next.ending && !last.ending; let touched: number | null = null;
      if (what.kind !== "same") {
        // Whatever still runs makes way: the match does not wait for it.
        for (const [key, show] of shows) { if (key === "open") shows.delete(key); else if (show.action && !show.haste) show.haste = { at: now, from: now - show.start }; }
        if (shows.size > 4) for (const [key, show] of shows) if (show.action && shows.size > 3) shows.delete(key);
        if (what.kind === "undoMove" || what.kind === "undoWall") { for (const [key, show] of shows) if (show.action) shows.delete(key); fx.clear(); sound.hush(); }
      }
      if (what.kind === "other") { shows.clear(); fx.clear(); }
      const arrives = over && next.ending!.kind === "arrive";
      if (what.kind === "move") {
        const { move } = what; if (calm) { sound.play(arrives ? "arrive" : move.way === "jump" ? "land" : "step", { side: pan(at(move.to).x) }); touched = now; } else touched = now + movePawn(now, move, arrives);
      } else if (what.kind === "wall") {
        const id = layout.built(next.walls)[what.at], lastOne = next.left[what.wall.seat] === 0; if (calm) { sound.play(lastOne ? "last" : "place", { side: pan(boardPose(what.wall).x) }); touched = now; } else touched = now + placeWall(now, what.wall, id, lastOne);
      } else if (what.kind === "undoMove" && !calm) undoMove(now, what.move); else if (what.kind === "undoWall" && !calm) undoWall(now, what.wall, layout.built(last.walls)[what.at]);
      if (!next.ending) { if (ending) { ending = null; shows.delete("end"); } }
      else if (over) {
        if (calm) { ending = { kind: next.ending.kind, since: now - 1e6, home: next.pawns[next.ending.winner].cell }; sound.play(arrives ? next.own !== null && next.own !== next.ending.winner ? "lose" : "win" : "close", { delay: 250 }); }
        else if (arrives) win(now, next, (touched ?? now) - now); else quietEnd(now, next);
      }
      if (!next.ending) next.pawns.forEach((_, seat) => {
        const near = nextToGoal(next, seat, size); if (!near) told.delete(seat); else if (!told.has(seat)) { told.add(seat); if (!calm) goalCall(now, seat, touched === null ? 0 : touched - now + 60); }
      });
      return touched;
    },
    /** Moves on. Returns whether anything is still being shown. */
    step(now: number, late: boolean) {
      for (const [key, show] of shows) {
        const t = timeOf(show, now); if (t >= 0 && !late) show.cues.to(t);
        if (t >= show.length || (late && key !== "end")) shows.delete(key);
      }
      return shows.size > 0;
    },
    pose(now: number, picture: Picture) { for (const show of shows.values()) { const t = timeOf(show, now); if (t >= 0) show.pose?.(t, picture); } },
    paint(now: number, picture: Picture) {
      if (before?.ending && ending?.kind === "arrive") goalLine(before, ending.since, now);
      for (const show of shows.values()) { const t = timeOf(show, now); if (t >= 0) show.paint?.(t, picture); }
      // The plate goes when the result window comes.
      if (!shows.has("end")) plates.winner(null, 0, 0);
    },
    /** How long the winner has stood at their goal. */
    get ending() { return ending; }, rackPose, boardPose, clampedShare: () => clamp(share()),
  };
  return self;
}
export type QuoridorShows = ReturnType<typeof createShows>;
