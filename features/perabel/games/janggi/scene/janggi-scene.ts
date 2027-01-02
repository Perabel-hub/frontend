import { clock as showClock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import { keepOrder, takenPieces } from "@/features/perabel/games/board/scene/scene-state";
import { GOLD, kindOf, pickTiming, showShare, sideOf, sideTones } from "@/features/perabel/games/janggi/janggi-config";
import { whatHappened, type JanggiState } from "@/features/perabel/games/janggi/janggi-state";
import { createFx } from "@/features/perabel/games/janggi/scene/janggi-fx";
import { janggiLayout } from "@/features/perabel/games/janggi/scene/janggi-layout";
import { createPieces, luckOf, type Piece } from "@/features/perabel/games/janggi/scene/janggi-pieces";
import { createShows, type Scene } from "@/features/perabel/games/janggi/scene/janggi-shows";
import { createSigns, createStrokes } from "@/features/perabel/games/janggi/scene/janggi-signs";
import { createWood } from "@/features/perabel/games/janggi/scene/janggi-wood";
import type { JanggiSound } from "@/features/perabel/games/janggi/sound/janggi-sound";
import { createBrush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { clamp, easeOut, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

const CRIMSON = 0xc4402b, PREY = 0xffcf78;

/** Janggi on the shared 3D table. Where the pieces stand is always what the server said last; everything else is only shown. */
export function buildJanggi(stage: Stage, { flipped, columns }: { flipped: boolean; columns: string }, sound: JanggiSound, shine: (seat: number) => void): TableScene<JanggiState> {
  const { focus, invalidate, compact, graphics, mood } = stage, layout = janggiLayout(flipped), { cell, across, deep, thickness, point, nearest, tray, small, total } = layout;
  // Everything of the game moves together when the board is shaken.
  const root = new THREE.Group();
  stage.scene.add(root);
  const wood = createWood(stage, root, layout, columns), pieces = createPieces(stage, root, cell), signs = createSigns(root), strokes = createStrokes(root, cell), fx = createFx(root, cell, graphics, compact), brush = createBrush(root, compact ? 150 : 220, 12);
  const top = pieces.high("K"), own = () => state?.own ?? (flipped ? 1 : 0);
  let state: JanggiState | undefined, dirty = true, clock = 0, slow = 0, ready = false;
  // The first check must not wait for the graphics card: once its words are painted, they are drawn a single time where nobody can see them.
  const early = setTimeout(() => { ready = true; dirty = true; invalidate(); }, 1400);
  const shows = createShows({ stage, sound, shine, fx, signs, strokes, brush, wood, pieces, layout, near: own });

  /** The grain of each piece goes with it wherever it is, also beside the board. */
  let grains: number[] = [];
  const kept: [{ code: string; luck: number }[], { code: string; luck: number }[]] = [[], []];
  function follow(before: JanggiState | undefined, next: JanggiState) {
    const what = before ? whatHappened(before, next) : { kind: "other" as const };
    if (what.kind === "played") for (const { from, to, code, taken } of what.steps) { if (taken) kept[sideOf(code)].push({ code: taken, luck: grains[to] }); grains[to] = grains[from]; }
    else if (what.kind === "undone") for (const { from, to, code, taken } of what.steps) { grains[from] = grains[to]; if (taken) grains[to] = kept[sideOf(code)].pop()?.luck ?? luckOf(to); }
    else if (what.kind === "other") grains = Array.from({ length: total }, (_, i) => luckOf(i));
    takenPieces(next.board, "janggi").forEach((codes, player) => {
      const now = kept[player as 0 | 1], order = keepOrder(now.map(({ code }) => code), codes);
      if (order.length !== now.length || order.some((code, k) => code !== now[k].code)) kept[player as 0 | 1] = order.map((code, k) => ({ code, luck: luckOf(k + player * 20, 3) }));
    });
  }

  /** Things that come and go softly, each with how much of it is seen now and how much it should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number }>();
  function toward(key: string, goal: number, ms: number) { const fade = fades.get(key); if (fade) { fade.goal = goal; fade.ms = ms; } else if (goal) fades.set(key, { now: 0, goal, ms }); }
  function fadeOn(passed: number) {
    let going = false;
    for (const [key, fade] of fades) { const by = passed / fade.ms; fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by); if (fade.now !== fade.goal) going = true; else if (!fade.goal) fades.delete(key); }
    return going;
  }
  const much = (key: string) => fades.get(key)?.now ?? 0;

  /** The piece that is held and since when, and those that were put back. */
  let held: { at: number; since: number } | null = null; const lifts = new Map<number, { from: number; since: number }>();
  const heldHigh = (t: number) => t < pickTiming.lift ? pickTiming.high * easeOut(t / pickTiming.lift) : pickTiming.held + (pickTiming.high - pickTiming.held) * (1 - smooth(part(t, pickTiming.lift, pickTiming.settle)));
  /** How high a piece is held at this moment, in cells, and how much of its larger size it has. */
  function liftOf(i: number, now: number) {
    const drop = lifts.get(i); let high = 0;
    if (drop) { const u = part(now - drop.since, 0, pickTiming.drop); if (u >= 1) lifts.delete(i); else high = drop.from * (1 - u * u); }
    return held?.at === i ? Math.max(high, heldHigh(now - held.since)) : high;
  }
  let hints: { at: number; wait: number; prey: boolean }[] = [], hintsSince = 0;
  function choose(before: JanggiState | undefined, next: JanggiState, now: number) {
    const calm = next.look.calm;
    const from = held?.at ?? null;
    if (from !== next.selected) {
      const moved = from !== null && before && next.count === before.count + 1 && next.trail.at(-1)?.from === from;
      if (from !== null) { const at = moved ? next.trail.at(-1)!.to! : from; if (!calm) lifts.set(at, { from: heldHigh(now - held!.since), since: now }); if (!moved && next.selected === null && next.phase === "playing") sound.play("drop", { side: layout.side(from) }); }
      held = next.selected === null ? null : { at: next.selected, since: calm ? now - 9999 : now };
      if (held) sound.play("pick", { side: layout.side(held.at) });
    }
    const same = String(hints.map(({ at }) => at).sort()) === String([...next.hints].sort());
    if (!same) {
      if (next.hints.length && next.selected !== null) {
        const home = point(next.selected), far = next.hints.map((at) => ({ at, far: point(at).distanceTo(home) })).sort((a, b) => a.far - b.far);
        hints = far.map(({ at }, k) => ({ at, wait: calm ? -999 : pickTiming.lift + Math.min(k, 12) * pickTiming.wave, prey: !!next.board[at] })); hintsSince = now;
      } else hints = [];
    }
  }

  /** The place the player points at, if something can be done there. */
  function wanted() {
    const at = focus.cursor ?? focus.hover;
    if (!state?.canPlace || at === null) return null;
    const code = state.board[at];
    return state.hints.includes(at) || (code && sideOf(code) === state.own) ? at : null;
  }
  function aim() {
    const at = wanted(), quick = state?.look.calm ? 1 : 0;
    for (const [key, fade] of fades) if (key.startsWith("hover ") || key.startsWith("undo ")) fade.goal = 0;
    if (at !== null) toward(`hover ${at}`, 1, quick || 90);
    for (const i of state?.undo ?? []) toward(`undo ${i}`, 1, quick || 200);
    toward("turn", state?.phase === "playing" && state.turn !== null && state.turn === state.own ? 1 : 0, quick || 340);
    toward("low", state?.low ? 1 : 0, quick || 500);
    dirty = true; invalidate();
  }

  const picture: Scene = { seen: new Map(), trays: [[], []], loose: [], mark: 1, alarm: 0, fallen: 0, dim: 0, shake: new THREE.Vector3() }, { seen, trays } = picture;
  const ground = ({ x, z }: THREE.Vector3) => (Math.abs(x) < across / 2 && Math.abs(z) < deep / 2 ? 0 : -thickness);
  const corners = (from: number, to: number) => [point(from, 0.012), point(to, 0.012)];
  function draw(now: number) {
    if (!state) return;
    const { board, threat, ending, winner, trail, look } = state, seconds = now / 1000 % 600, last = trail.at(-1);
    seen.clear(); picture.loose = []; picture.mark = 1; picture.alarm = threat ? 1 : 0; picture.fallen = ending && winner !== null ? 1 : 0; picture.dim = 0; picture.shake.set(0, 0, 0);
    board.forEach((code, i) => { if (code) seen.set(i, pieces.fresh(code, point(i), grains[i])); });
    for (const player of [0, 1] as const) { trays[player] = kept[player].map(({ code, luck }, k) => { const piece = pieces.fresh(code, tray(player, k, own()), luck); piece.scale = small; return piece; }); }
    signs.begin(); strokes.begin(); fx.sheets.begin(seconds); fx.strips.begin(stage.camera().position, seconds); brush.begin(seconds); wood.still();
    const turn = much("turn"), low = much("low");
    wood.uniforms.nearPower.value = (0.42 + 0.5 * low) * turn;
    wood.uniforms.nearTone.value.set(sideTones[own()].pale).lerp(new THREE.Color(CRIMSON), low);
    shows.draw(now, picture);

    // The last move: where it came from, where it went, and a thin line between the two
    if (last?.to !== undefined && last.from !== undefined && board[last.to] && !(ending === "mate" && picture.fallen > 0.5)) {
      const piece = seen.get(last.to)!, tone = sideTones[sideOf(piece.code)].pale, mark = picture.mark;
      signs.draw("trace", point(last.from, 0.011), cell * 0.5, tone, 0.95 * mark, 0.06);
      signs.draw("frame", point(last.to, 0.011), pieces.wide(piece.code) * 1.4, tone, mark, 0.055);
      if (mark > 0.02) { const [a, b] = corners(last.from, last.to), way = b.clone().sub(a), long = way.length(); way.normalize(); strokes.draw(a.addScaledVector(way, cell * 0.44), b.addScaledVector(way, -Math.min(long * 0.4, cell * 0.56)), { tone, alpha: 0.34 * mark, wide: 0.1, seed: 0.4 }); }
    }
    for (const [key, { now: shown }] of fades) {
      const [kind, at] = key.split(" "), i = Number(at);
      if (kind === "undo") signs.draw("trace", point(i, 0.013), cell * 0.54, GOLD, 0.95 * shown, 0.05);
      else if (kind === "hover") {
        const piece = seen.get(i); if (piece && i !== state.selected) piece.rim = Math.max(piece.rim, 0.3 * shown);
        if (state.hints.includes(i)) signs.draw("pool", point(i, 0.012), cell * 0.6, sideTones[own()].pale, 0.5 * shown);
      }
    }
    // The piece that is held, and where it may go
    if (held && seen.has(held.at)) {
      const t = now - held.since, piece = seen.get(held.at)!, u = part(t, 0, pickTiming.lift), glint = look.calm ? 0 : Math.sin(Math.PI * part(t, 20, 330)), tone = sideTones[sideOf(piece.code)];
      piece.rim = Math.max(piece.rim, 0.42 * u + 0.55 * glint);
      signs.draw("pool", point(held.at, 0.012), cell * 0.88, tone.glow, 0.85 * smooth(part(t, 40, pickTiming.settle)));
      // A finger hides what it points at, so a phone draws a wider outline round it.
      signs.draw("frame", point(held.at, 0.013), cell * (compact ? 0.78 : 0.66), tone.pale, 0.9 * u, compact ? 0.03 : 0.022);
    }
    const since = now - hintsSince, tone = sideTones[own()], danger = !!threat && !ending;
    for (const { at, wait, prey } of hints) {
      const u = part(since, wait, wait + pickTiming.hint), pop = smooth(u) * (1 + 0.14 * Math.sin(Math.PI * u)), piece = seen.get(at);
      if (!u) continue;
      if (prey && piece) { signs.draw("frame", point(at, 0.014), pieces.wide(piece.code) * 1.5 * pop, danger ? CRIMSON : PREY, 0.95 * u, 0.042); piece.rim = Math.max(piece.rim, 0.16 * u); }
      else signs.draw("dot", point(at, 0.014), cell * (compact ? 0.27 : 0.235) * pop, tone.glow, 0.92 * u);
    }
    // An attacked king keeps a thin warning round it, without any movement.
    if (threat && picture.alarm > 0.01) {
      const king = seen.get(threat.king);
      if (king && !(ending && picture.fallen > 0.9 && ending !== "mate")) signs.draw("alarm", point(threat.king, 0.015), pieces.wide(king.code) * 1.5, CRIMSON, 0.95 * picture.alarm, 0.034);
      if (ending === "mate" && !shows.busy) { for (const i of threat.attackers) { const piece = seen.get(i); if (piece) piece.rim = Math.max(piece.rim, 0.45); } for (const i of threat.escapes) signs.draw("cross", point(i, board[i] ? top + 0.02 : 0.016), cell * 0.19, 0x8a2416, 0.8); }
    }
    for (const [i, piece] of seen) { const high = liftOf(i, now); if (high) { piece.at.y += high * cell; piece.scale *= 1 + (pickTiming.scale - 1) * Math.min(1, high / pickTiming.held); } }
    // What a lost match leaves behind
    if (ending && winner !== null && picture.fallen > 0) for (const piece of seen.values()) {
      if (sideOf(piece.code) === winner) { if (kindOf(piece.code) === "k") { piece.gold = 1; piece.rim = Math.max(piece.rim, 0.22 * picture.fallen); } continue; }
      const king = kindOf(piece.code) === "k", u = picture.fallen;
      piece.dull = Math.max(piece.dull, (king ? 0.95 : 0.42) * u);
      if (king && ending === "mate") { piece.broken = u; piece.leanX = -0.16 * smooth(u); piece.leanZ = 0.13 * smooth(u); piece.at.y += pieces.wide(piece.code) * 0.17 * smooth(u); }
    }
    const shakes = picture.shake;
    root.position.copy(shakes);
    mood.dim = clamp(picture.dim);
    if (ready && state) {
      ready = false; const { words } = state, at = new THREE.Vector3(0, 0.5, 0);
      strokes.draw(at, new THREE.Vector3(1, 0.5, 0), { tone: 0, alpha: 0.0045 });
      for (const [text, ink] of [[words.check, "red"], [words.start, "gold"]] as const) brush.draw(text, ink, { at, high: 0.02, alpha: 0.0045, glow: 0 });
    }
    signs.end(); strokes.end(); fx.sheets.end(); fx.strips.end(); brush.end();
    const all: Piece[] = [...seen.values(), ...trays[0], ...trays[1], ...picture.loose];
    pieces.lay(all, ground);
    dirty = false;
  }

  return {
    frame: { across, deep, tall: top, thick: thickness }, aside: layout.aside, spread: layout.spread, low: true,
    update(next) {
      const before = state, now = showClock.now();
      state = next;
      if (!next.canPlace) focus.cursor = null;
      if (before && before.count !== next.count) focus.hover = null;
      fx.wish(showShare[next.look.shows]); shows.tune(next.look); sound.scene(next);
      if (!before || before.words.check !== next.words.check) { const { words } = next; brush.later([words.check, words.won, words.start, words.draw]); }
      follow(before, next); choose(before, next, now); shows.change(before, next); aim();
      // What was so when the table was laid is there at once.
      if (!before) for (const fade of fades.values()) fade.now = fade.goal;
    },
    step(now) {
      const passed = clock ? now - clock : 16;
      clock = now;
      // The page was hidden or the device was busy. What should have happened meanwhile is over.
      if (passed > 500) fx.clear();
      // A device that cannot keep up gets less to draw, and its full measure back once it can.
      slow = passed > 30 && passed < 500 ? Math.min(30, slow + 1) : Math.max(0, slow - 0.25);
      fx.spare(slow > 20 ? 0.35 : slow > 10 ? 0.65 : 1);
      const fading = fadeOn(Math.min(60, passed)), flying = fx.step(Math.min(0.04, passed / 1000)), showing = shows.step(now);
      const picking = lifts.size > 0 || (held !== null && now - held.since < 400) || (hints.length > 0 && now - hintsSince < pickTiming.lift + 13 * pickTiming.wave + pickTiming.hint);
      const going = fading || flying || showing || picking;
      if (going || dirty) draw(now);
      // One more picture after the last change, in which everything is at rest.
      if (!going) { clock = 0; return false; }
      dirty = true;
      return true;
    },
    settle() {},
    refocus: aim,
    active: () => !!state?.canPlace,
    pick({ at }) {
      // A piece stands above the board, so it is looked for from its top down before the wood behind it.
      for (let k = 4; k >= 0; k--) { const y = top * k / 4, hit = at(y), i = hit && nearest(hit), code = i !== null && state?.board[i]; if (hit && i !== null && (!k || (code && y <= pieces.high(code) && hit.distanceTo(point(i, y)) <= pieces.wide(code)))) return i; }
      return null;
    },
    walk(from, x, z) {
      const step = flipped ? -1 : 1;
      if (from === null) return state?.selected ?? (flipped ? 13 : 76);
      const column = Math.min(8, Math.max(0, from % 9 + x * step)), row = Math.min(9, Math.max(0, Math.floor(from / 9) + z * step));
      return row * 9 + column;
    },
    arrive() { if (state) { shows.open(state); invalidate(); } },
    dispose() { clearTimeout(early); mood.dim = 0; sound.hush("shows"); wood.dispose(); pieces.dispose(); signs.dispose(); strokes.dispose(); fx.dispose(); brush.dispose(); },
  };
}
