import { previewTiming, showShare, turnTiming, type Shows } from "@/features/perabel/games/quoridor/quoridor-config";
import { CROSS, crossing, fitting, RACK, readPick, rowsTo, type Dir, type EventName, type Goal, type QuoridorState } from "@/features/perabel/games/quoridor/quoridor-state";
import { createFx, tones } from "@/features/perabel/games/quoridor/scene/quoridor-fx";
import { ACROSS, DEEP, quoridorLayout, THICK, TILT } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import { halfTurn, rest, type Pose } from "@/features/perabel/games/quoridor/scene/quoridor-motion";
import { createPieces, type PawnLook, type WallLook } from "@/features/perabel/games/quoridor/scene/quoridor-pieces";
import { createPlates, type Name } from "@/features/perabel/games/quoridor/scene/quoridor-plates";
import { createShows, type Picture } from "@/features/perabel/games/quoridor/scene/quoridor-shows";
import { createSigns } from "@/features/perabel/games/quoridor/scene/quoridor-signs";
import { createBoard, createLights } from "@/features/perabel/games/quoridor/scene/quoridor-wood";
import type { QuoridorSound } from "@/features/perabel/games/quoridor/sound/quoridor-sound";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { clamp, easeOut, overshoot, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { clock as showClock } from "@/features/perabel/shared/effects/clock";

export type QuoridorPlan = { size: number; goals: readonly Goal[]; starts: readonly number[]; home: number };
/** What the last step of an animation must not be missed by. */
const HINT = 0xe2b86e, WRONG = 0x9a3a1e;

/** Quoridor on the shared 3D table. Where everything stands is always what the server said last; the rest is only shown. */
export function buildQuoridor(stage: Stage, { size, goals, starts, home }: QuoridorPlan, sound: QuoridorSound, onEvent: (name: EventName) => void = () => {}): TableScene<QuoridorState> {
  const { scene, focus, invalidate, compact, graphics, mood } = stage, layout = quoridorLayout(size, goals, starts, home), { cell, step, at, cross, yaw, wall: plank, rails, total } = layout;
  const lights = createLights(), board = createBoard(stage, scene, layout, lights), signs = createSigns(scene), tips = createSigns(scene, 2, 6), pieces = createPieces(stage, scene, layout, board), plates = createPlates(stage, scene, rails), fx = createFx(scene, graphics, compact);
  const shows = createShows({ sound, fx, signs, board, plates, lights, layout, high: pieces.high, onEvent });
  /** How often a picture is drawn while only the ring of the viewer breathes. */
  const BREATHS = graphics.lens && !compact ? 40 : graphics.colorGrade ? 62 : 90;
  let state: QuoridorState | undefined, dirty = true, clock = 0, slow = 0, breath: ReturnType<typeof setTimeout> | undefined, gone = false;

  /** Things that come and go softly: how much of each is seen now, and how much should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number; from: number }>();
  function toward(key: string, goal: number, ms: number, from = 0) { const fade = fades.get(key), quick = state?.look.calm ? 1 : ms; if (fade) { if (fade.goal !== goal) fade.from = from; fade.goal = goal; fade.ms = quick; } else if (goal) fades.set(key, { now: 0, goal, ms: quick, from }); }
  function fadeOn(passed: number, now: number) {
    let going = false;
    for (const [key, fade] of fades) { if (now < fade.from) { going = true; continue; } const by = passed / fade.ms; fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by); if (fade.now !== fade.goal) going = true; else if (!fade.goal) fades.delete(key); }
    return going;
  }
  const much = (key: string) => smooth(fades.get(key)?.now ?? 0);

  // The opening waits until the doors stand open, and is given up if nobody opens them.
  let opening: { run: string; since: number } | null = null, opened = "";
  function begin(now: number) { if (!state || !opening || opened === state.run) return; opened = state.run; opening = null; shows.open(state, now); invalidate(); }

  // The wall that is only thought of
  let thought: { key: string; x: number; y: number; dir: Dir; from: number; since: number; turned: number } | null = null, refusal: { x: number; y: number; dir: Dir; since: number } | null = null, leaving: { pose: Pose; since: number } | null = null, heldFor = false;
  const aim = { since: 0, last: -1e9 };
  let turnSince = 0, rolls = starts.map((many) => ({ before: many, now: many, since: -1e9 })), nod = -1e9;

  function think(before: QuoridorState | undefined, next: QuoridorState, now: number) {
    const was = before?.cross, is = next.cross, { calm } = next.look;
    if (!before?.placing && next.placing) { sound.play("pull", { side: layout.pan(rails[next.own ?? 0].rack.x) }); onEvent("WALL_SELECT"); }
    if (is) {
      const key = `${is.x}/${is.y}`, angle = yaw(is.dir);
      if (!thought || thought.key !== key) { thought = { key, x: is.x, y: is.y, dir: is.dir, from: angle, since: calm ? -1e9 : now, turned: -1e9 }; sound.play("choose", { side: layout.pan(cross(is.x, is.y).x) }); onEvent("WALL_PREVIEW"); }
      else if (thought.dir !== is.dir) { thought = { ...thought, dir: is.dir, from: yaw(thought.dir), turned: calm ? -1e9 : now }; sound.play("turn", { side: layout.pan(cross(is.x, is.y).x) }); onEvent("WALL_ROTATE"); }
      heldFor = false;
    } else if (was && thought) {
      // It was built, and the real one is on its way; or the player thought better of it.
      const built = next.walls.length > (before?.walls.length ?? 0) && next.last?.wall && next.last.wall.x === thought.x && next.last.wall.y === thought.y;
      if (built) heldFor = true; else { if (!calm) leaving = { pose: thinking(now), since: now }; thought = null; }
    }
    if (next.refused && next.refused.n !== before?.refused?.n && before) { refusal = { ...next.refused, since: now }; sound.play("refuse", { side: layout.pan(cross(next.refused.x, next.refused.y).x) }); onEvent("INVALID_ACTION"); }
  }
  /** Where the wall that is thought of hangs at this moment: a little above its groove, and higher while it turns. */
  function thinking(now: number): Pose {
    const { x, y, dir, from, since, turned } = thought!, spot = cross(x, y), come = easeOut(part(now - since, 0, previewTiming.come)), u = part(now - turned, 0, previewTiming.turn), goal = halfTurn(from, yaw(dir));
    return rest(spot.x, previewTiming.high + 0.3 * (1 - come) + 0.24 * Math.sin(Math.PI * u), spot.z, u >= 1 ? yaw(dir) : from + (goal - from) * overshoot(u, 0.7));
  }

  function aims() {
    if (!state) return;
    const now = showClock.now(), { own, turn, placing, moves, spots, ending } = state, mine = own !== null && turn === own && !ending;
    for (const [key, fade] of fades) if (/^(hover|move|spot) /.test(key)) { fade.goal = 0; fade.ms = state.look.calm ? 1 : 110; }
    const until = Math.max(now, shows.until(now) - 160), busy = opening !== null;
    if (mine && !busy) {
      if (placing) for (const spot of new Set(spots.map((one) => one.slice(1)))) { const [x, y] = spot.split("-").map(Number), own_ = state.cross; if (!own_ || own_.x !== x || own_.y !== y) { const key = crossing(x, y), far = Math.hypot(x - (size - 2) / 2, y - (size - 2) / 2); toward(`spot ${key}`, 1, 190, until + far * 9); } }
      else for (const [i, to] of moves.entries()) toward(`move ${to}`, 1, 200, until + i * 28);
      const hover = focus.cursor ?? focus.hover;
      if (hover !== null && state.active) toward(`hover ${hover}`, 1, 90);
    }
    toward("turn", mine && !busy ? 1 : 0, turnTiming.fade, mine ? until : 0);
    toward("raise", mine && placing && !busy ? 1 : 0, previewTiming.raise);
    state.pawns.forEach((_, seat) => toward(`plate ${seat}`, turn === seat && !ending ? 1 : 0, 260));
    dirty = true; invalidate();
  }

  const blankPawn = (): PawnLook => ({ ...rest(0, 0, 0), glow: 0, gold: 0, there: 1 }), blankWall = (): WallLook => ({ ...rest(0, 0, 0), run: 0, power: 0, mark: 0, ends: 0, there: 1, seat: 0, ground: 0 });
  // The same objects are written anew for each picture, so that nothing is made while something moves.
  const picture: Picture = { pawns: goals.map(blankPawn), walls: Array.from({ length: total }, blankWall), from: 1, to: 1, thought: 1, dim: 0 };
  let places: Pose[] = [], standing: boolean[] = [];
  function settle(next: QuoridorState) {
    places = Array.from({ length: total }, (_, id) => shows.rackPose(id)); standing = places.map(() => false);
    layout.built(next.walls).forEach((id, i) => { if (id < 0 || id >= total) return; places[id] = shows.boardPose(next.walls[i]); standing[id] = true; });
  }
  function draw(now: number) {
    if (!state) return;
    const { pawns, walls, last, own, turn, ending, look } = state, seconds = now / 1000 % 600, quiet = look.calm;
    picture.from = picture.to = picture.thought = 1; picture.dim = 0; lights.sweepPower.value = lights.roundPower.value = lights.brassGlow.value = 0;
    signs.begin(); tips.begin(); fx.sheets.begin(seconds);
    // The table is a step darker round the board, so that the board is what one sees first.
    signs.draw("shade", 0, 0.012 - THICK, 0, { size: 16, alpha: 0.36, u: 0.62, color: 0x1c0d05 });
    // First how everything stands, then what the shows make of it
    pawns.forEach((pawn, seat) => { const spot = at(pawn.cell); Object.assign(picture.pawns[seat], rest(spot.x, 0, spot.z), { glow: 0, gold: 0, there: opening ? 0 : 1 }); });
    const newest = last?.wall ? layout.built(walls)[walls.length - 1] : -1, raise = much("raise");
    places.forEach((place, id) => {
      const one = picture.walls[id], { seat, slot } = layout.ownerOf(id); Object.assign(one, place, { run: 0, power: 0, mark: id === newest ? 1 : 0, ends: 0, there: opening ? 0 : 1, seat });
      if (standing[id] || seat !== own) return;
      const left = state!.left[seat]; if (slot === left - 1 && raise) { one.y += 0.17 * raise; one.ends = (left === 1 ? 0.4 : 0.22) * raise; }
      else if (left === 1 && slot === 0) one.ends = 0.1;
    });
    board.reach.power.fill(0); board.reach.flow.fill(-2);
    pawns.forEach((pawn, seat) => { const far = rowsTo(pawn.cell, pawn.goal, size); board.reach.near[seat] = ending ? ending.winner === seat ? 0.5 : 0 : 0.42 * clamp(1 - (far - 1) / 3.5); });
    pawns.forEach((_, seat) => plates.shine(seat, 0.8 * much(`plate ${seat}`) + (ending?.winner === seat ? 0.7 : 0)));
    shows.pose(now, picture);
    const { pawns: seen, walls: planks } = picture;

    // The last move, as part of the wood: a frame on the block where the pawn stands now, and its corners on the one it left
    if (last?.from !== undefined && !opening) {
      const a = at(last.from), b = at(pawns[last.seat].cell), tone = tones.seats[last.seat % 4];
      signs.draw("from", a.x, 0.003, a.z, { size: cell / 2, color: tone, alpha: picture.from, u: Math.atan2(b.z - a.z, b.x - a.x) }); signs.draw("mark", b.x, 0.003, b.z, { size: cell / 2, color: tone, alpha: picture.to });
    }
    // Every thing lays its shade on the wood: sharp and dark where it stands, wide and thin once it is in the air.
    for (const { x, y, z, there } of seen) {
      const high = Math.max(0, y), wide = pieces.foot * (1.18 + high * 0.55), thin = there / (1 + high * 2.6);
      signs.draw("shade", x + 0.035 + high * 0.3, 0.004, z + 0.03 + high * 0.24, { size: wide * (1.3 + high * 0.4), alpha: 0.5 * thin, u: 0.72 + 0.28 * clamp(high * 2) });
      if (high < 0.3) signs.draw("shade", x, 0.004, z, { size: pieces.foot * 1.12, alpha: 0.72 * there * (1 - high / 0.3) ** 2, u: 0.34 });
    }
    planks.forEach(({ x, y, z, yaw: turned, scale, there }, id) => {
      const { seat } = layout.ownerOf(id), onBoard = Math.max(Math.abs(x), Math.abs(z)) < 5, foot = onBoard ? 0 : rails[seat].top, high = Math.max(0, y - foot); if (!onBoard && high < 0.03) return;
      const soft = 0.07 + high * 0.16; signs.draw("slab", x + 0.03 + high * 0.28, foot + 0.005, z + 0.025 + high * 0.22, { size: plank.long / 2 * scale + soft, deep: plank.thin / 2 * scale + soft + 0.02, yaw: turned, alpha: 0.62 * there / (1 + high * 1.5), u: soft });
    });

    // Whose turn it is for the viewer
    const ring = much("turn");
    if (ring && own !== null) {
      const since = now - turnSince, wave = quiet || since > turnTiming.tires ? 0.5 : 0.5 - 0.5 * Math.cos(since / turnTiming.breath * Math.PI * 2), pawn = seen[own], ground = Math.max(0, pawn.y), tone = tones.seats[own % 4], picked = Math.exp(-Math.max(0, now - nod) / 160) * Number(now >= nod);
      signs.draw("ring", pawn.x, 0.008, pawn.z, { size: cell * (0.575 + 0.01 * wave), color: tone, alpha: ring * (0.62 + 0.38 * wave + 0.3 * picked) * (1 - clamp(ground * 4)), u: quiet ? 0.8 : since / 1000 * 0.9 });
      pawn.glow = Math.max(pawn.glow, ring * (0.05 + 0.07 * wave) + 0.3 * picked); if (now - nod < 260 && now >= nod) pawn.y += 0.05 * Math.sin(Math.PI * part(now - nod, 0, 240));
    }
    const hoverOf = (at_: number) => much(`hover ${at_}`);
    for (const [key, fade] of fades) {
      const [kind, number] = key.split(" "), at_ = Number(number), shown = smooth(fade.now); if (!shown) continue;
      if (kind === "move") { const spot = at(at_), over = hoverOf(at_), pop = 0.86 + 0.14 * shown; signs.draw("hint", spot.x, 0.006, spot.z, { size: cell * 0.43 * pop * (1 + 0.1 * over), color: tones.seats[(own ?? 0) % 4], alpha: shown * (0.82 + 0.18 * over) }); }
      else if (kind === "spot") { const { cross: c } = readPick(at_); if (!c) continue; const spot = cross(c.x, c.y), over = hoverOf(at_); signs.draw("slot", spot.x, 0.009, spot.z, { size: step * 0.2 * (1 + 0.35 * over), color: HINT, alpha: shown * (0.74 + 0.26 * over), u: over, shine: 0 }); }
      else if (kind === "hover" && at_ >= CROSS && at_ < RACK && state.placing) {
        const { cross: c } = readPick(at_), fit = c && fitting(state.spots, c.x, c.y, state.wanted); if (!c || !fit || (state.cross?.x === c.x && state.cross.y === c.y)) continue;
        const spot = cross(c.x, c.y); signs.draw("outline", spot.x, 0.01, spot.z, { size: plank.long / 2 + 0.07, deep: plank.thin / 2 + 0.07, yaw: yaw(fit.dir), color: HINT, alpha: 0.5 * shown, shine: 0.2 });
      }
    }
    shows.paint(now, picture);

    // The wall that is thought of, with the exact outline of its foot on the board
    let shadowed: Pose | null = null, alpha = 0, wrong = 0;
    if (thought && (state.cross || (heldFor && picture.thought > 0.01 && shows.busy))) {
      shadowed = thinking(now); alpha = part(now - thought.since, 0, previewTiming.come) * picture.thought; const spot = cross(thought.x, thought.y);
      signs.draw("slab", spot.x + 0.03, 0.006, spot.z + 0.03, { size: plank.long / 2 + 0.06, deep: plank.thin / 2 + 0.08, yaw: yaw(thought.dir), alpha: 0.34 * alpha, u: 0.09 });
      signs.draw("outline", spot.x, 0.01, spot.z, { size: plank.long / 2 + 0.07, deep: plank.thin / 2 + 0.07, yaw: yaw(thought.dir), color: HINT, alpha: 0.95 * alpha * part(now - thought.turned, previewTiming.turn * 0.5, previewTiming.turn), shine: 0.25 });
      // Another press turns it: two small arrows over its middle say so.
      if (state.cross?.turns) tips.draw("turn", spot.x, shadowed.y + plank.high + 0.05, spot.z, { size: cell * 0.3, alpha });
    } else if (heldFor) { thought = null; heldFor = false; }
    if (!shadowed && leaving) { const u = part(now - leaving.since, 0, 140); if (u >= 1) leaving = null; else { shadowed = { ...leaving.pose, y: leaving.pose.y + 0.16 * u }; alpha = 1 - u; } }
    if (refusal) {
      const u = part(now - refusal.since, 0, previewTiming.refuse), spot = cross(refusal.x, refusal.y), angle = yaw(refusal.dir);
      if (u >= 1) refusal = null; else { const sway = quiet ? 0 : 0.045 * Math.sin(u * Math.PI * 5) * (1 - u), shown = Math.min(1, u * 6) * (1 - smooth(part(u, 0.55, 1))); shadowed = rest(spot.x + Math.cos(angle) * sway, previewTiming.high, spot.z - Math.sin(angle) * sway, angle); alpha = shown * 0.9; wrong = 1; signs.draw("outline", spot.x, 0.01, spot.z, { size: plank.long / 2 + 0.07, deep: plank.thin / 2 + 0.07, yaw: angle, color: WRONG, alpha: 0.7 * shown }); }
    }
    pieces.think(shadowed, alpha, wrong);

    // The names. A number rolls on when a wall has left its slot.
    pawns.forEach((_, seat) => { const roll = rolls[seat], mine = turn === seat && seat === own && !ending; plates.name({ seat, name: mine ? state!.words.turn : state!.names[seat], photo: state!.photos[seat], left: roll.now, before: roll.before, roll: quiet ? 1 : Math.round(smooth(part(now - roll.since, 80, 300)) * 10) / 10, turn: mine, next: turn === seat && !ending && !mine } satisfies Name); });
    mood.dim = clamp(picture.dim); signs.end(); tips.end(); fx.sheets.end(); board.draw(); pieces.lay(seen, planks);
    dirty = false;
  }

  return {
    frame: { across: ACROSS, deep: DEEP, tall: pieces.high * 0.55, thick: THICK, tilt: TILT }, low: true,
    update(next) {
      const before = state, now = showClock.now(), fresh = !before || before.run !== next.run;
      state = next;
      if (!next.active) focus.cursor = null;
      fx.wish(showShare[next.look.shows satisfies Shows]); sound.scene(next);
      if (fresh) { fades.clear(); thought = refusal = leaving = null; opening = next.fresh && !next.look.calm && !next.ending && opened !== next.run ? { run: next.run, since: before ? -1e9 : now } : null; rolls = next.left.map((many) => ({ before: many, now: many, since: -1e9 })); }
      else if (opening && (next.last || next.ending)) opening = null;
      settle(next);
      const touched = shows.change(next, now);
      if (!fresh) { think(before, next, now); next.left.forEach((many, seat) => { if (rolls[seat].now !== many) rolls[seat] = { before: rolls[seat].now, now: many, since: now }; }); }
      else if (next.cross) think(undefined, next, now);
      const mine = next.own !== null && next.turn === next.own && !next.ending;
      if (mine && (fresh || before!.turn !== before!.own)) {
        const wait = Math.max(0, (touched ?? now) - now) + 130; turnSince = now + wait;
        if (!fresh) { sound.play("mine", { delay: wait + 90 }); onEvent("TURN_START"); }
      }
      aim.last = now; aims();
      // What was so when the table was laid is there at once.
      if (!before) for (const fade of fades.values()) { fade.now = fade.goal; fade.from = 0; }
    },
    step(now) {
      const passed = clock ? now - clock : 16, late = passed > 700; clock = now; clearTimeout(breath);
      // The page was hidden or the device was busy. What should have happened meanwhile is over.
      if (late) fx.clear();
      // A device that cannot keep up gets less to draw, and its full measure back once it can.
      slow = passed > 30 && passed < 500 ? Math.min(30, slow + 1) : Math.max(0, slow - 0.25); fx.spare(slow > 20 ? 0.35 : slow > 10 ? 0.65 : 1);
      if (opening && state && !state.loading && now - opening.since > 1600) { begin(now); aims(); }
      const showing = shows.step(now, late), flying = fx.step(Math.min(0.04, passed / 1000)), fading = fadeOn(Math.min(60, passed), now), rolling = rolls.some(({ since }) => now - since < 340);
      const thinkingNow = !!refusal || !!leaving || heldFor || (!!thought && (now - thought.since < previewTiming.come + 40 || now - thought.turned < previewTiming.turn + 40)) || now - nod < 900;
      const going = showing || flying || fading || rolling || thinkingNow, breathing = !!state && !state.look.calm && !state.ending && state.own !== null && state.turn === state.own && now - turnSince < turnTiming.tires;
      if (going || dirty || breathing) draw(now);
      if (going) { dirty = true; return true; }
      // While nothing but the ring moves, a few pictures in a second are enough. After a while it rests as well.
      if ((breathing || opening) && !gone) breath = setTimeout(invalidate, BREATHS);
      clock = 0;
      return false;
    },
    settle() {},
    refocus: aims,
    active: () => !!state?.active,
    press(at_) { if (at_ === null || !state?.active || state.own === null || state.placing || readPick(at_).cell !== state.pawns[state.own].cell) return; nod = showClock.now(); sound.play("pick", { side: layout.pan(at(state.pawns[state.own].cell).x) }); onEvent("PAWN_SELECT"); invalidate(); },
    pick({ at: meet }) {
      if (!state || state.own === null) return null;
      const { own, placing, spots, moves, pawns, left } = state, hit = meet(0); if (!hit) return null;
      const { x, z } = hit, rail = rails[own];
      // The walls of the viewer themselves: touching them means wanting to build.
      if (left[own] > 0) { const low = meet(rail.top + 0.2); if (low && Math.abs(low.z - rail.z) < rail.d / 2 && Math.abs(low.x - rail.rack.x) < rail.rack.w / 2 + 0.1) return RACK; }
      meet(0);
      if (Math.max(Math.abs(x), Math.abs(z)) > ACROSS / 2) return null;
      if (placing) {
        // Of two that are about equally near the one that is possible is meant.
        const score = (one: { x: number; y: number; far: number }) => one.far + (fitting(spots, one.x, one.y, "h") ? 0 : step * 0.2), near = layout.crossingsAt(x, z).sort((a, b) => score(a) - score(b))[0];
        return near && near.far < step * 0.72 ? crossing(near.x, near.y) : null;
      }
      const under = layout.cellAt(x, z); if (!under) return null;
      if (moves.includes(under.index) || under.index === pawns[own].cell) return under.index;
      // A finger is wider than a cell: a little beside a cell still means it.
      let best: number | null = null, far = step * 0.78; for (const to of moves) { const spot = at(to), away = Math.hypot(spot.x - x, spot.z - z); if (away < far) { far = away; best = to; } }
      return best;
    },
    walk(from, x, z) {
      if (!state || state.own === null) return null;
      const way = layout.stride(x, z), last = state.placing ? size - 2 : size - 1, spot = from === null ? null : readPick(from), here = state.placing ? spot?.cross : spot?.cell !== undefined ? { x: spot.cell % size, y: Math.floor(spot.cell / size) } : undefined, { cell: own } = state.pawns[state.own];
      const now = here ?? { x: Math.min(last, own % size), y: Math.min(last, Math.floor(own / size)) }, next = here ? { x: clamp(now.x + Math.round(way.x), 0, last), y: clamp(now.y + Math.round(way.z), 0, last) } : now;
      return state.placing ? crossing(next.x, next.y) : next.y * size + next.x;
    },
    arrive() { if (opening) { begin(showClock.now()); aims(); } },
    dispose() { gone = true; clearTimeout(breath); mood.dim = 0; sound.hush(); board.dispose(); signs.dispose(); tips.dispose(); pieces.dispose(); plates.dispose(); fx.dispose(); },
  };
}
