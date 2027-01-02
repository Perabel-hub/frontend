import { clock as showClock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import { ACROSS, DEEP, DONE, GOLD, HOME, MIDDLE, pickTiming, showShare, sides, SPOTS, spotAt, THICK, THROW_MS } from "@/features/perabel/games/yutnori/yut-config";
import { brushFont, loadBrushFont } from "@/features/perabel/games/yutnori/yut-font";
import { createQueue, type Show } from "@/features/perabel/games/yutnori/yut-queue";
import { whatHappened, type Moved, type Places, type YutState } from "@/features/perabel/games/yutnori/yut-state";
import { createBoard } from "@/features/perabel/games/yutnori/scene/yut-board";
import { createDragon } from "@/features/perabel/games/yutnori/scene/yut-dragon";
import { createFx } from "@/features/perabel/games/yutnori/scene/yut-fx";
import { placeOf, restOf, standAt } from "@/features/perabel/games/yutnori/scene/yut-motion";
import { ornamentPicture } from "@/features/perabel/games/yutnori/scene/yut-ornaments";
import { createPieces, ROUND, TALL, type Piece } from "@/features/perabel/games/yutnori/scene/yut-pieces";
import { createShows, type Picture } from "@/features/perabel/games/yutnori/scene/yut-shows";
import { createSigns, createTags } from "@/features/perabel/games/yutnori/scene/yut-signs";
import { createSticks, LONG, type Stick } from "@/features/perabel/games/yutnori/scene/yut-sticks";
import { loadThrows, type Recorded } from "@/features/perabel/games/yutnori/scene/yut-throws";
import type { YutSound } from "@/features/perabel/games/yutnori/sound/yut-sound";
import { createStrokes } from "@/features/perabel/games/janggi/scene/janggi-signs";
import { createBrush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { clamp, easeOut, part } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** What can be picked besides the spots, whose numbers are their own. */
export const PICK = { waiting: 40, home: 50, sticks: 60 } as const;

/** Yutnori on the shared 3D table. Where everything lies is always what the server said last; the rest is only shown. */
export function buildYut(stage: Stage, { count, pieces: each, start }: { count: number; pieces: number; start: string }, sound: YutSound, shine: (seat: number) => void): TableScene<YutState> {
  const { focus, invalidate, compact, graphics, mood } = stage, root = new THREE.Group(); stage.scene.add(root);
  const gold = new THREE.Color(GOLD), art = ornamentPicture(compact ? 1024 : 2048), board = createBoard(stage, root, { start, count, pieces: each }), pieces = createPieces(stage, root, art, count * each), sticks = createSticks(stage, root, gold), signs = createSigns(root, art), tags = createTags(root, stage.anisotropy, 18), fx = createFx(root, graphics, compact), strokes = createStrokes(root, 1, 8), brush = createBrush(root, compact ? 160 : 240, 12, brushFont.style.fontFamily), dragon = createDragon(root), queue = createQueue();
  // One more light for gold. It is there from the start, because a new light would make every surface be prepared again.
  const lamp = graphics.colorGrade ? new THREE.PointLight(0xffc266, 0, 9, 1.7) : null; if (lamp) { lamp.position.set(0, 2.2, MIDDLE); root.add(lamp); }
  let state: YutState | undefined, throws: readonly Recorded[] | null = null, dirty = true, last = 0, slow = 0, ready = false, dimmed = 0, gone = false, ended = false;
  const loaded = stage.wait(); loadThrows().then((all) => { throws = all; }, () => { /* The sticks are turned to their result without them. */ }).finally(() => { if (!gone) loaded(); });
  // The first catch must not wait for the graphics card: once its words are painted, they are drawn a single time where nobody can see them.
  const early = setTimeout(() => { ready = true; dirty = true; invalidate(); }, 1500);

  const blank = (): Stick => ({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), rim: 0, gold: 0, floor: 0, seen: 1 });
  const all: Piece[] = [], picture: Picture = { sticks: [blank(), blank(), blank(), blank()], piece: (side, i) => all[side * each + i], dim: 0, light: 0, lightAt: new THREE.Vector3(), shake: new THREE.Vector3(), lean: 0 };
  let seconds = 0, letters: YutState["words"] | null = null;
  const shows = createShows({ stage, board, fx, signs, brush, strokes, dragon, sound, picture, throws: () => throws, state: () => state!, seconds: () => seconds, lights: () => (state ? showShare[state.look.shows].lights : 1), ghost: sticks.ghost });
  const layDown = () => picture.sticks.forEach((stick, i) => restOf(i, state?.sticks[i] ?? i % 2 === 0, stick, state?.thrown));

  /** Moves that wait to be shown, and throws whose faces nobody has seen yet. */
  const moves = new Map<Show, Moved>(), rolling = new Set<Show>();
  function follow(before: YutState | undefined, next: YutState) {
    // A page that nobody sees shows nothing: it is right at once when it is looked at again.
    const what = document.hidden ? null : whatHappened(before, next);
    if (!what) { queue.clear(); moves.clear(); rolling.clear(); fx.clear(); ended = next.phase === "finished"; layDown(); if (!before || before.run !== next.run) { if (next.phase === "playing" && next.thrown === 0 && next.pieces.flat().every((at) => at === HOME) && !next.look.calm && !document.hidden) queue.add(shows.begin()); } return; }
    for (const event of what) {
      if (next.look.calm) { if (event.kind === "throw") { layDown(); const { steps } = event; queue.add({ name: "calm", hold: 420, end: 1100, cues: [[0, () => sound.play("floor")]], draw: (t) => still(next.words.steps[steps] ?? "", t) }); } else { sound.play(event.caught.length ? "catch" : event.done ? "slot" : "hop"); if (event.caught.length) queue.add({ name: "calm", hold: 300, end: 1100, draw: (t) => still(next.words.caught, t) }); } continue; }
      if (event.kind === "throw") { const show = shows.thrown(event), over = show.done; show.cues = [...show.cues ?? [], [THROW_MS, () => { rolling.delete(show); if (state?.look.shows !== "basic") sound.buzz(event.steps >= 4 ? [18, 40, 26] : 14); }]]; show.done = () => { rolling.delete(show); over?.(); }; rolling.add(show); queue.add(show); }
      else { const show = shows.moved(event), begun = show.begin; show.begin = () => { moves.delete(show); begun?.(); }; show.done = () => moves.delete(show); if (event.caught.length) show.cues = [...show.cues ?? [], [show.hold - 400, () => sound.buzz([24, 30, 40])]]; moves.set(show, event); queue.add(show); }
    }
    if (next.phase === "finished" && !ended) { ended = true; if (next.winner !== null && !next.look.calm) queue.add(shows.won(next.winner, next.winner === next.own)); }
  }
  const front = new THREE.Quaternion();
  /** The word alone on a stroke of ink, for whoever wants no motion: it only comes and goes. */
  function still(text: string, t: number) {
    const at = new THREE.Vector3(0, 1.1, MIDDLE - 1), turn = stage.camera().getWorldQuaternion(front).clone(), alpha = part(t, 0, 120) * (1 - part(t, 700, 1100));
    signs.draw("swipe", at, { size: 0.45 + brush.write(text, "ivory").wide * 0.53, color: 0x0d0705, alpha: 0.92 * alpha, turn, shown: 1, line: 0.3, over: true });
    brush.draw(text, "ivory", { at, high: 1.05, turn, alpha, glow: 0.2 });
  }

  /** Things that come and go softly, each with how much of it is seen now and how much it should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number }>();
  function toward(key: string, goal: number, ms: number) { const fade = fades.get(key); if (fade) { fade.goal = goal; fade.ms = ms; } else if (goal) fades.set(key, { now: 0, goal, ms }); }
  const much = (key: string) => fades.get(key)?.now ?? 0;
  function fadeOn(passed: number) { let going = false; for (const [key, fade] of fades) { const by = passed / fade.ms; fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by); if (fade.now !== fade.goal) going = true; else if (!fade.goal) fades.delete(key); } return going; }
  let chosenAt = 0, chosenKey = "";

  /** What a press at this place would mean. */
  const leaders = (at: number) => state?.movable.find((i) => state!.pieces[state!.own ?? 0][i] === at);
  function canPick(at: number) {
    if (!state) return false; if (at === PICK.sticks) return state.canThrow; if (!state.canMove) return false;
    if (at === PICK.home) return state.goals.some(({ to }) => to === DONE);
    if (at >= PICK.waiting && at < PICK.home) return state.movable.includes(at - PICK.waiting) || (state.pieces[state.own ?? 0][at - PICK.waiting] === HOME && leaders(HOME) !== undefined);
    return state.goals.some(({ to }) => to === at || (to === DONE && at === 0)) || leaders(at) !== undefined;
  }
  function aim() {
    if (!state) return; const quick = state.look.calm ? 1 : 0, at = focus.cursor ?? focus.hover;
    for (const [key, fade] of fades) if (key.startsWith("hover ")) fade.goal = 0;
    if (at !== null && canPick(at)) toward(`hover ${at}`, 1, quick || 90);
    const own = state.own ?? 0; for (let i = 0; i < each; i++) { const same = state.chosen !== null && state.canMove && (i === state.chosen || (state.pieces[own]?.[i] === state.pieces[own]?.[state.chosen] && state.pieces[own]?.[i] !== HOME)); toward(`lift ${i}`, same ? 1 : 0, quick || (same ? pickTiming.lift : 90)); }
    toward("move", state.canMove ? 1 : 0, quick || 220); toward("throw", state.canThrow ? 1 : 0, quick || 220);
    dirty = true; invalidate();
  }
  const near = (x: number, z: number) => { let best = -1, far = 0.52; for (const spot of SPOTS) { const [a, b] = spotAt(spot), d = Math.hypot(x - a, z - MIDDLE - b); if (d < far) { far = d; best = spot; } } return best; };

  function draw(now: number) {
    if (!state) return;
    const { look, own } = state, calm = look.calm; seconds = now / 1000 % 600;
    // Whatever has not been shown yet has not happened yet, as far as this picture goes.
    const next = queue.waiting.map((show) => moves.get(show)).find(Boolean), stand: Places = next ? next.before : state.pieces;
    all.length = 0; picture.dim = picture.light = picture.lean = 0; picture.shake.set(0, 0, 0);
    stand.forEach((line, side) => line.forEach((at, i) => { const { at: place, scale } = standAt(stand, side, i), piece = pieces.fresh(side, i, place, scale); piece.gold = at === DONE ? 1 : 0; all.push(piece); }));
    board.still(); signs.begin(seconds); picture.dim = dimmed; shows.wash(); picture.dim = 0; tags.begin(); strokes.begin(); brush.begin(seconds); dragon.begin(); sticks.begin(); fx.strips.begin(stage.camera().position, seconds);
    const busy = queue.busy(now), shown = much("move") * (busy ? 0 : 1);

    // The pieces that may go: a ring that breathes below them. The chosen one is lifted, and its ways are drawn.
    if (own !== null && state.canMove && shown > 0) {
      const tone = sides[own % 4], breath = calm ? 0.7 : 0.5 + 0.5 * Math.sin(now / pickTiming.breath * Math.PI * 2), seen = new Set<number>();
      for (const i of state.movable) {
        const at = stand[own][i], waiting = at === HOME; if (!waiting && seen.has(at)) continue; seen.add(at);
        const base = standAt(stand, own, i).at.setY(0.02), lit = i === state.chosen || (state.chosen !== null && stand[own][state.chosen] === at && !waiting), hover = much(`hover ${waiting ? PICK.waiting + i : at}`), size = waiting ? 0.36 : 0.56;
        signs.draw("pool", base, { size: size * 1.5, color: tone.glow, alpha: (lit ? 0.9 : 0.35 + 0.3 * breath) * shown }); signs.draw("ring", base.clone().setY(0.024), { size: size * (1 + 0.05 * breath + 0.05 * hover), color: lit ? 0xffdf9a : tone.pale, alpha: (lit ? 1 : 0.55 + 0.4 * breath) * shown, line: 0.05 + 0.02 * hover });
      }
      const since = now - chosenAt, own_ = own;
      state.goals.forEach(({ to, path, steps }, g) => {
        const from = state!.chosen === null ? HOME : stand[own_][state!.chosen], route = path.filter((spot) => spot !== DONE), home = to === DONE, wait = (k: number) => (calm ? -99 : pickTiming.lift + k * pickTiming.wave + g * 40);
        // Motes along the way light up one after the other, and one runs on ahead for as long as it is looked at.
        const places = [...(from === HOME ? [] : [placeOf(from, 0.02)]), ...route.map((spot) => placeOf(spot, 0.02))];
        for (let k = 1; k < places.length; k++) for (const u of [0.42, 0.58]) { const on = part(since, wait(k - 1), wait(k - 1) + 120), run = calm ? 0 : Math.max(0, 1 - Math.abs(((now / 900) % 1) * (places.length + 1) - k - u + 1) * 1.1); if (!on) continue; const dot = places[k - 1].clone().lerp(places[k], u), size = (0.1 + 0.035 * run) * on; signs.draw("dot", dot, { size, color: tone.lacquer, alpha: 0.92 * shown, line: 0 }); signs.draw("dot", dot.clone().setY(0.024), { size: size * 0.6, color: run > 0.3 ? 0xfff0c4 : 0xf0c060, alpha: shown, line: 0 }); }
        const on = part(since, wait(route.length - 1), wait(route.length - 1) + 160), pop = on * (1 + 0.14 * Math.sin(Math.PI * on)); if (!on) return;
        const hover = much(`hover ${home ? PICK.home : to}`), end = home ? standAt(stand, own_, state!.chosen ?? 0).at : placeOf(to), prey = !home && stand.some((line, side) => side !== own_ && line.includes(to)), mate = !home && stand[own_].filter((at) => at === to).length;
        if (home) { end.copy(placeOf(0)); signs.draw("art", end.clone().setY(0.03), { art: "roundel", size: 0.66 * pop, color: 0xffd684, alpha: shown, spin: seconds * 0.4 }); }
        signs.draw("goal", end.clone().setY(0.026), { size: 0.6 * pop * (1 + 0.07 * hover), color: prey ? 0xff8a5c : 0xffdf9a, alpha: (0.85 + 0.15 * hover) * shown });
        const others = state!.goals.slice(0, g).filter((other) => other.to === to).length, tall = prey || mate ? TALL * (mate || 1) + 0.12 : 0.1;
        tags.draw(home ? `${state!.words.steps[steps]} · ${state!.words.home}` : state!.words.steps[steps], new THREE.Vector3(clamp(end.x + others * 0.7, -4, 3.9), tall, end.z - 0.64), compact ? 0.46 : 0.4, { lit: hover > 0.5 || state!.goals.length === 1, alpha: on * shown });
      });
    }
    if (state.canThrow && much("throw") > 0 && !busy) { const breath = calm ? 0.6 : 0.5 + 0.5 * Math.sin(now / pickTiming.breath * Math.PI * 2), hover = much(`hover ${PICK.sticks}`); for (const stick of picture.sticks) stick.rim = (0.12 + 0.2 * breath + 0.4 * hover) * much("throw"); signs.draw("pool", new THREE.Vector3(0, 0.014, MIDDLE + 2.4), { size: 1.5, color: 0xffcf7a, alpha: (0.3 + 0.25 * breath + 0.2 * hover) * much("throw") }); }
    else if (!rolling.size) for (const stick of picture.sticks) { stick.rim = 0; stick.gold = 0; }

    queue.draw(now);
    for (const piece of all) if (own === piece.side && !busy) { const up = much(`lift ${piece.i}`); if (up) { piece.at.y += pickTiming.high * easeOut(up) + (calm ? 0 : 0.02 * Math.sin(now / 420) * up); piece.rim = Math.max(piece.rim, 0.5 * up); } }
    // How many stand on each other
    const stacks: Piece[][] = [];
    for (const piece of all) { if (stand[piece.side][piece.i] < 0 || stand[piece.side][piece.i] >= DONE) continue; const stack = stacks.find(([one]) => one.side === piece.side && Math.hypot(one.at.x - piece.at.x, one.at.z - piece.at.z) < 0.16); if (stack) stack.push(piece); else stacks.push([piece]); }
    for (const stack of stacks) if (stack.length > 1) { const top = stack.reduce((a, b) => (a.at.y > b.at.y ? a : b)); tags.draw(String(stack.length), new THREE.Vector3(top.at.x + 0.33, top.at.y + TALL + 0.03, top.at.z - 0.2), 0.31, { lit: true }); }

    // What has been thrown and not been used yet, on tags beside the sticks
    const open = state.throws.slice(0, Math.max(0, state.throws.length - rolling.size)), used = new Set(state.goals.map(({ steps }) => steps));
    open.forEach((steps, i) => tags.draw(state!.words.steps[steps] ?? "", new THREE.Vector3(1.62 + Math.floor(i / 3) * 0.74, 0.03, MIDDLE + (i % 3 - (Math.min(3, open.length) - 1) / 2) * 0.47), 0.4, { lit: used.has(steps) }));
    for (let side = 0; side < count; side++) { const mine = all.filter((piece) => piece.side === side); board.signs.write(side, state.names[side] ?? "", mine.filter((piece) => piece.gold > 0.98).length, state.turn === side); mine.forEach((piece) => board.gild(side, piece.i, piece.gold)); }

    if (ready && state) { ready = false; const { words } = state, at = new THREE.Vector3(0, 0.5, 0); for (const [text, ink] of [[words.caught, "red"], [`${words.steps[4]}!`, "foil"], [`${words.steps[5]}!`, "foil"]] as const) brush.draw(text, ink, { at, high: 0.02, alpha: 0.0045, glow: 0 }); strokes.draw(at, new THREE.Vector3(1, 0.5, 0), { tone: 0, alpha: 0.0045 }); dragon.draw(stage.camera(), signs, { head: 0.1, tail: 0, alpha: 0.011, seconds }); }
    dimmed = picture.dim; mood.dim = clamp(picture.dim); root.position.copy(picture.shake); stage.lean(picture.lean); if (lamp) { lamp.intensity = picture.light * showShare[look.shows].lights; lamp.position.copy(picture.lightAt); }
    signs.end(); tags.end(); strokes.end(); brush.end(); fx.strips.end(); sticks.lay(picture.sticks, clamp((seconds * 0.55) % 2.6, 0, 2) * 2 - 2); pieces.lay(all); dirty = false;
  }

  return {
    frame: { across: ACROSS, deep: DEEP, tall: 0.5, thick: THICK, tilt: 0.34 }, low: true,
    update(next) {
      const before = state, now = showClock.now(); state = next;
      if (!next.canMove && !next.canThrow) focus.cursor = null;
      fx.wish(showShare[next.look.shows].dots); queue.pace(next.look.fast ? 0.68 : 1); sound.scene(next);
      if (!before || before.words.caught !== next.words.caught) { const { steps, caught, home, begin, won } = next.words, words = [steps[1], steps[2], steps[3], `${steps[4]}!`, `${steps[5]}!`, steps[-1], caught, home, steps[0], begin, won]; letters = next.words; const written = stage.wait(); void loadBrushFont(words.join("")).then(() => { written(); if (!gone && letters === next.words) brush.later(words); }); }
      follow(before, next);
      const key = `${next.chosen}/${next.goals.map(({ to }) => to)}`; if (key !== chosenKey) { if (next.chosen !== null && next.canMove) { sound.play("pick"); chosenAt = now; } else if (chosenKey && !chosenKey.startsWith("null") && next.canMove) sound.play("drop", { loud: 0.5 }); chosenKey = key; }
      if (next.turn !== null && next.turn !== before?.turn) shine(next.turn);
      aim(); if (!before) for (const fade of fades.values()) fade.now = fade.goal;
    },
    step(now) {
      const passed = last ? now - last : 16; last = now;
      // The page was hidden or the device was busy. What should have flown meanwhile has landed.
      if (passed > 500) fx.clear();
      // A device that cannot keep up gets less to draw, and its full measure back once it can.
      slow = passed > 30 && passed < 500 ? Math.min(30, slow + 1) : Math.max(0, slow - 0.25); fx.spare(slow > 20 ? 0.35 : slow > 10 ? 0.65 : 1);
      const fading = fadeOn(Math.min(60, passed)), showing = queue.step(now), flying = fx.step(Math.min(0.04, passed / 1000)), breathing = !!state && (state.canMove || state.canThrow) && !state.look.calm && !document.hidden;
      const going = fading || showing || flying || breathing || (!!state?.canMove && now - chosenAt < 1200);
      if (going || dirty) draw(now);
      if (!going) { last = 0; return false; }
      dirty = true; return true;
    },
    settle() {}, refocus: aim,
    active: () => !!state && (state.canThrow || state.canMove),
    pick({ at }) {
      if (!state) return null;
      // Pieces stand above the board, so they are looked for from the top of the highest one down.
      for (let k = 5; k >= 0; k--) {
        const y = k * 0.24, hit = at(y); if (!hit) continue;
        for (const piece of all) if (hit.y <= piece.at.y + TALL * piece.scale && y >= piece.at.y - 0.02 && Math.hypot(hit.x - piece.at.x, hit.z - piece.at.z) < ROUND * piece.scale * (compact ? 1.5 : 1.15)) {
          const spot = state.pieces[piece.side][piece.i]; if (spot >= 0 && spot < DONE) { if (canPick(spot)) return spot; } else if (piece.side === state.own && spot === HOME && canPick(PICK.waiting + piece.i)) return PICK.waiting + piece.i;
        }
      }
      const hit = at(0); if (!hit) return null;
      if (state.canThrow && Math.abs(hit.x) < 1.15 && Math.abs(hit.z - MIDDLE - 2.26) < LONG + 0.15) return PICK.sticks;
      const spot = near(hit.x, hit.z); if (spot >= 0) return spot === 0 && !state.goals.some(({ to }) => to === 0) && state.goals.some(({ to }) => to === DONE) ? PICK.home : spot;
      return null;
    },
    walk(from, x, z) {
      // The arrows go round everything that can be pressed.
      const can = [...SPOTS, ...Array.from({ length: each }, (_, i) => PICK.waiting + i), PICK.home, PICK.sticks].filter(canPick); if (!can.length) return null;
      const i = from === null ? -1 : can.indexOf(from), by = x + z > 0 ? 1 : -1; return i < 0 ? can[0] : can[(i + by + can.length) % can.length];
    },
    arrive() { invalidate(); },
    dispose() { gone = true; clearTimeout(early); queue.clear(); mood.dim = 0; stage.lean(0); sound.hush("shows"); board.dispose(); pieces.dispose(); sticks.dispose(); signs.dispose(); tags.dispose(); fx.dispose(); strokes.dispose(); brush.dispose(); dragon.dispose(); art.dispose(); lamp?.dispose(); },
  };
}
