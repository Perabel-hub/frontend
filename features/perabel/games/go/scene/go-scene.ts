import { clock as showClock } from "@/features/perabel/shared/effects/clock";
import { boardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { createSides } from "@/features/perabel/games/board/scene/board-sides";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { goEvent, type GoPicture } from "@/features/perabel/games/go/go-events";
import { closeTiming, countStep, countTiming, deadTiming, landWaves, passTiming, placeTiming, TAKE_AFTER, takeLength, takeOrder, takeTiming, turnTiming, undoTiming, winTiming } from "@/features/perabel/games/go/go-timing";
import { createDust } from "@/features/perabel/games/go/scene/go-dust";
import { createSigns, createTag } from "@/features/perabel/games/go/scene/go-signs";
import { createStones, type Stone } from "@/features/perabel/games/go/scene/go-stones";
import { createWood } from "@/features/perabel/games/go/scene/go-wood";
import type { GoSound } from "@/features/perabel/games/go/sound/go-sound";
import { spotAt } from "@/features/perabel/games/go/sound/go-stone";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";

export type GoState = GoPicture & Pick<SceneState, "own" | "canPlace" | "selected" | "captures" | "territory"> & {
  /** It is the viewer's turn, also while their move is on its way to the server. */
  mine: boolean;
  /** What only the rule of ko forbids, and every other empty point on which no stone may stand now. */
  ko: number[]; blocked: number[];
  /** A point forbidden by ko that was chosen, and how often that has happened. */
  refused: { at: number; times: number } | null;
  /** How far the board has been counted, or -1. */
  step: number;
  /** Who has won a counted match, once it is told. */
  winner: 0 | 1 | null;
};
export type GoFace = { width: number; height: number; columns: string; /** The word on the tag of a player who passes. */ pass: string };

const IVORY = 0xf3ead6, CHARCOAL = 0x24211f, INK = 0x3a1d0c, KO = 0x7a2c16, SHADE = 0x1a0f07;
/** How much of a stone is seen before it is placed. */
const DREAM = 0.5;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
/** Which part of the time between two moments has passed, from 0 to 1. */
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const smooth = (t: number) => t * t * (3 - 2 * t);
type Cue = [at: number, run: () => void];
type Show = { start: number; end: number; cues: Cue[]; draw: (t: number) => void };

/**
 * Go on the shared 3D table: old kaya, slate and shell, and everything that happens on them. The stones on the board are always
 * those of the last state; what leaves the board is only a picture of what was there and never changes the match.
 */
export function buildGo(stage: Stage, { width, height, columns, pass }: GoFace, sound: GoSound, shine: (seat: number) => void): TableScene<GoState> {
  const { scene, focus, reducedMotion: still, invalidate } = stage;
  const plain = boardLayout({ game: "go", width, height, flipped: false, columns }, stage.compact), { cell, across, deep, thickness, total, nearest, shown } = plain;
  const stones = createStones(stage, cell, total), layout = { ...plain, pieces: stones.pieces, tallest: stones.lift * 2 }, top = stones.lift * 2;
  const wood = createWood(stage, layout, columns), beside = createSides(stage, layout), signs = createSigns(scene, total * 2 + 24), tag = createTag(scene, pass, stage.anisotropy), dust = createDust(scene, cell, stage.graphics, stage.compact, still);
  beside.seat(0);
  const X = (i: number) => (i % width - (width - 1) / 2) * cell, Z = (i: number) => (Math.floor(i / width) - (height - 1) / 2) * cell;

  let state: GoState | undefined, dirty = true, clock = 0, landed = -Infinity, landAt = -Infinity, waves = landWaves([[], []], width);
  const sides = (given: GoState, flying = 0, captor = 0) => beside.show({ ...given, moves: given.moves } as unknown as SceneState, flying, captor);

  /** Things that come and go softly, each with how much of it is seen now and how much it should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number; kind: string; at: number }>();
  function toward(kind: string, at: number, goal: number, ms: number) {
    const key = `${kind} ${at}`, fade = fades.get(key);
    if (fade) { fade.goal = goal; fade.ms = ms; } else if (goal) fades.set(key, { now: 0, goal, ms, kind, at });
  }
  const much = (kind: string, at = 0) => fades.get(`${kind} ${at}`)?.now ?? 0;
  /** Every fade of this kind is asked for anew, and whatever is not goes away. */
  function only(kind: string, wanted: readonly number[], ms: number, goal = 1) {
    for (const fade of fades.values()) if (fade.kind === kind) { fade.goal = 0; fade.ms = ms; }
    for (const at of wanted) toward(kind, at, goal, ms);
  }
  function fadeOn(passed: number) {
    let going = false;
    for (const [key, fade] of fades) {
      const by = still ? 1 : passed / fade.ms;
      fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by);
      if (fade.now !== fade.goal) going = true;
      else if (!fade.goal) fades.delete(key);
    }
    return going;
  }

  /** The stones of this picture, one for each crossing that are used again and again. The shows change them before they are drawn. */
  const all: Stone[] = Array.from({ length: total }, (_, i) => ({ cell: i, code: "b", y: 0, scale: 1, alpha: 0, grey: 0, rim: 0 })), press = new Float32Array(total), away: Stone = { ...all[0] };
  const shows = new Map<string, Show>();
  function play(key: string, start: number, length: number, cues: Cue[], draw: Show["draw"]) { shows.set(key, { start, end: start + length, cues, draw }); }
  /** Draws a stone that is no longer on the board, unless another one stands there already. */
  function leave(i: number, code: "b" | "w", y: number, scale: number, alpha: number) {
    if (all[i].alpha || alpha <= 0) return;
    away.cell = i; away.code = code; away.y = y; away.scale = scale; away.alpha = alpha; away.grey = away.rim = 0;
    stones.draw(away, X(i), Z(i));
    wood.shade(i, alpha, y / cell, 0);
  }

  function place(at: number, now: number) {
    const { land, press: pressed, rest, mark } = placeTiming;
    landed = now + rest;
    play(`place ${at}`, now, mark, [[land, () => dust.place(X(at), Z(at))]], (t) => {
      const stone = all[at], down = part(t, 0, land), fall = 1 - down * down;
      if (!stone.alpha) return;
      stone.y = cell * 0.09 * fall;
      stone.scale = 1 + 0.025 * fall;
      // The wood gives a hair where it is touched, which is only seen in the line under the stone.
      press[at] = t < land ? 0 : t < pressed ? part(t, land, pressed) : 1 - smooth(part(t, pressed, rest));
    });
  }
  /** Taken stones part from the wood, rise a little and fade, the nearest first. Then they lie in the lid. */
  function take(before: GoState, next: GoState, at: number, cells: number[], now: number) {
    const captor = next.board[at] === "w" ? 1 : 0, start = now + placeTiming.land + TAKE_AFTER, length = takeLength(cells.length), order = takeOrder(cells, at, width), spread = length - takeTiming.one, group = cells.length >= 10;
    sides(next, cells.length, captor);
    dust.expect(cells.length);
    play(`take ${next.moves}`, now, start - now + length + 220, [
      ...cells.map((i): Cue => [start - now + order.get(i)! * spread + takeTiming.lift, () => dust.lift(X(i), Z(i), cells.length)]),
      [start - now + length - 40, () => { if (state) sides(state); }],
    ], (t) => {
      const since = t - (start - now);
      for (const i of cells) {
        const u = since - order.get(i)! * spread, { part: parted, lift, one } = takeTiming;
        if (u >= one) continue;
        const up = smooth(part(u, parted * 0.4, one));
        leave(i, before.board[i] as "b" | "w", cell * (0.035 * part(u, 0, parted) + 0.2 * up), 1 + 0.035 * smooth(part(u, parted, lift)), 1 - smooth(part(u, lift, one)));
        // Many stones leave one soft shade behind, which is gone with them.
        if (group) signs.draw("soft", X(i), 0.01, Z(i), cell * 0.95, SHADE, 0.17 * smooth(part(u, 0, lift)) * (1 - smooth(part(u, lift, one))));
      }
      // The lid of the player who took them answers.
      const told = part(since, length - 40, length + 180);
      if (told > 0 && told < 1) { const spot = beside.taken(captor, 0, 1); if (spot) signs.draw("soft", spot.to.x, spot.to.y + 0.3, spot.to.z, 1.25, IVORY, 0.2 * Math.sin(Math.PI * told)); }
    });
  }
  function undo(before: GoState, gone: number[], back: number[], now: number) {
    const { one, gap } = undoTiming, last = before.last;
    // The last stone goes first.
    [...gone].sort((a, b) => Number(b === last) - Number(a === last)).forEach((i, k) => play(`undo ${i}`, now, one + k * gap, [], (t) => {
      const u = smooth(part(t, k * gap, one + k * gap));
      leave(i, before.board[i] as "b" | "w", cell * 0.24 * u, 1 + 0.03 * u, 1 - u);
    }));
    if (back.length) play("back", now, one + gap, [], (t) => { const u = smooth(part(t, gap, one + gap)); for (const i of back) { all[i].alpha *= u; all[i].y = cell * 0.1 * (1 - u); } });
  }
  function laid(side: 0 | 1, now: number) {
    const near = side === (state?.own ?? 0) ? 1 : -1;
    play("pass", now, passTiming.end, [], (t) => {
      const come = smooth(part(t, 0, passTiming.in)), go = smooth(part(t, passTiming.until, passTiming.end));
      tag.show(0, top + 0.12 + 0.2 * (1 - come), near * (deep / 2 - 0.42), come * (1 - go));
    });
  }
  /** Both agree, and the dead stones leave their places. */
  function clear(before: GoState, next: GoState, now: number) {
    const cells = before.board.flatMap((code, i) => (code && !next.board[i] ? [i] : [])), spread = countTiming.clear - takeTiming.one;
    sides({ ...next, captures: before.captures });
    play("clear", now, countTiming.clear, [[countTiming.clear - 30, () => { if (state) sides(state); }]], (t) => cells.forEach((i, k) => {
      const u = part(t, k / cells.length * spread, k / cells.length * spread + takeTiming.one);
      leave(i, before.board[i] as "b" | "w", cell * 0.2 * smooth(u), 1, (1 - smooth(u)) * 0.55);
    }));
  }
  /** One light passes over the wood, and the stones of the winner keep a little of it. The loser sees less. */
  function win(side: 0 | 1, now: number) {
    const own = state!.own, lost = own !== null && own !== side, code = side ? "w" : "b";
    play("win", now, winTiming, lost ? [] : [[140, () => dust.motes(across * 0.34, deep * 0.34)]], (t) => {
      if (!lost) { wood.uniforms.sweep.value = -1.1 + 2.2 * smooth(part(t, 80, 1050)); wood.uniforms.sweepPower.value = 0.36 * Math.sin(Math.PI * part(t, 80, 1050)); }
      const glow = (lost ? 0.25 : 0.7) * smooth(part(t, 120, 520)) * (1 - smooth(part(t, 760, winTiming)));
      for (const stone of all) if (stone.alpha && stone.code === code) stone.rim = glow;
    });
  }
  function refuse(at: number, now: number) {
    play("refuse", now, 420, [], (t) => { const u = part(t, 0, 420); signs.draw("cross", X(at), 0.014, Z(at), cell * 0.17, KO, 0.85 * (1 - smooth(u)), 0.13); });
  }

  /** What is shown while the player points at a place. */
  const pointed = () => (state?.canPlace ? state.selected ?? focus.cursor ?? focus.hover : null);
  function aim() {
    const at = pointed(), open = at !== null && state && !state.board[at] && !state.ko.includes(at) && !state.blocked.includes(at);
    only("dream", open ? [at] : [], 110, DREAM);
    if (state) {
      only("last", state.phase === "playing" && state.last !== undefined && state.board[state.last] && !state.passed ? [state.last] : [], placeTiming.mark - placeTiming.rest);
      only("ko", state.ko, 220);
      only("warn", at !== null && state.ko.includes(at) ? [at] : [], 140);
      only("dead", state.dead ?? [], deadTiming);
      only("awake", state.mine ? [0] : [], turnTiming);
      only("land", state.territory && state.step !== countStep.clear ? [0] : [], state.step < 0 ? closeTiming : 160);
    }
    dirty = true;
    invalidate();
  }

  function draw(now: number) {
    if (!state) return;
    stones.begin(); signs.begin(); wood.begin(); press.fill(0);
    tag.hide();
    wood.uniforms.sweepPower.value = wood.uniforms.turnLight.value = 0;
    wood.uniforms.awake.value = much("awake");
    const { board, territory } = state;
    for (let i = 0; i < total; i++) { const stone = all[i], code = board[i]; stone.y = stone.grey = stone.rim = 0; stone.scale = 1; stone.alpha = code ? 1 : 0; if (code) stone.code = code as "b" | "w"; }
    for (const { kind, at, now: seen } of fades.values()) if (kind === "dead" && all[at].alpha) { all[at].grey = seen; all[at].alpha = 1 - 0.52 * seen; all[at].scale = 1 - 0.035 * Math.sin(Math.PI * seen); }
    for (const [key, show] of shows) {
      const t = now - show.start;
      for (const cue of show.cues) if (cue[0] >= 0 && cue[0] <= t) { cue[0] = -1; cue[1](); }
      if (now >= show.end) shows.delete(key); else if (t >= 0) show.draw(t);
    }
    for (const stone of all) if (stone.alpha) {
      stones.draw(stone, X(stone.cell), Z(stone.cell));
      wood.shade(stone.cell, stone.alpha, stone.y / cell, press[stone.cell]);
    }
    const aimed = wood.uniforms.aim.value;
    aimed.z = 0;
    for (const { kind, at, now: seen } of fades.values()) {
      const x = X(at), z = Z(at);
      if (kind === "dream" && !board[at]) {
        away.cell = at; away.code = state.own === 1 ? "w" : "b"; away.y = 0.01; away.scale = 0.985; away.grey = away.rim = 0;
        // Dark glass needs more of itself than light glass to be seen as strongly.
        away.alpha = state.own === 1 ? seen * 1.1 : 1 - (1 - seen) ** 1.7;
        stones.draw(away, x, z);
        wood.shade(at, seen * 0.4, 0.05, 0);
        aimed.set(at % width, Math.floor(at / width), seen / DREAM * 0.5);
        // A choice that waits for the button is ringed, so that it is seen beside the finger.
        if (at === state.selected) signs.draw("ring", x, 0.014, z, cell * 0.72, INK, seen / DREAM * 0.8, 0.045);
      } else if (kind === "last" && board[at]) {
        const come = now < landed ? 0 : seen, grow = 1 + 0.35 * (1 - smooth(part(now, landed, landed + 160)));
        signs.draw("ring", x, top + 0.008, z, cell * 0.2 * (still ? 1 : grow), board[at] === "b" ? IVORY : CHARCOAL, come * 0.9, 0.085);
      } else if (kind === "ko" && !board[at]) signs.draw("frame", x, 0.012, z, cell * 0.28, KO, seen * (0.68 + 0.3 * much("warn", at)), 0.11);
      else if (kind === "dead" && board[at]) signs.draw("cross", x, top + 0.008, z, cell * 0.14, board[at] === "b" ? IVORY : CHARCOAL, seen * 0.72, 0.12);
    }
    const preview = much("land");
    if (territory && preview) territory.forEach((points, side) => { for (const i of points) {
      // While the board is counted, each tile comes in its turn and settles from a little above its size.
      const u = state!.step <= countStep.clear ? 1 : part(now, landAt + (waves.order.get(i) ?? 0) * (countTiming.land - 200), landAt + (waves.order.get(i) ?? 0) * (countTiming.land - 200) + 170);
      if (u > 0) signs.draw("square", X(i), board[i] ? top + 0.012 : 0.012, Z(i), cell * 0.24 * (1 + 0.22 * (1 - smooth(u))), side ? IVORY : CHARCOAL, smooth(u) * preview * (state!.step <= countStep.clear ? 0.94 : 0.97));
    } });
    signs.end(); stones.end(); wood.end();
    dirty = false;
  }

  function change(before: GoState, next: GoState) {
    const now = showClock.now(), went = goEvent(before, next);
    if (went?.kind === "place") {
      const code = went.code, other = next.own !== null && (code === "b" ? 0 : 1) !== next.own, spot = spotAt(went.at, width, height);
      // The ear hears it when the eye sees it touch. A little of that time is already lost on the way to the loudspeaker.
      sound.stone(code, spot, { delay: still ? 0 : Math.max(0, placeTiming.land - 12) / 1000, strength: other ? 1.03 : 1 });
      if (!still) place(went.at, now); else landed = -Infinity;
      if (went.taken.length) {
        sound.take(went.taken.length, spot, placeTiming.land + TAKE_AFTER, takeLength(went.taken.length));
        if (!still) { take(before, next, went.at, went.taken, now); return; }
      }
    } else if (went?.kind === "undo") {
      sound.undo(went.gone.length, spotAt(before.last ?? 0, width, height));
      for (const key of [...shows.keys()]) if (/^(place|take)/.test(key)) shows.delete(key);
      if (!still) undo(before, went.gone, went.back, now);
    } else if (went?.kind === "pass") {
      sound.pass(went.side === (next.own ?? 0) ? 0.6 : -0.6);
      if (!still) laid(went.side, now);
    } else if (went?.kind === "close") sound.close();
    else if (went?.kind === "dead") sound.dead(went.on.length > 0);
    else if (before.run !== next.run || before.link !== next.link || before.moves !== next.moves) { shows.clear(); landed = -Infinity; dust.clear(); }
    if (before.run === next.run && before.link === next.link) {
      if (before.step < 0 && next.step === countStep.clear && !still) { clear(before, next, now); return; }
      if (next.step >= countStep.land && before.step < countStep.land && before.step >= 0) landAt = next.step === countStep.land && !still ? now : -Infinity;
      else if (next.step > countStep.land) landAt = Math.min(landAt, now - countTiming.land);
      if (next.winner !== null && before.winner === null && next.step === countStep.told && !still) win(next.winner, now);
      if (next.mine && !before.mine && next.moves !== before.moves && !still) { shine(next.own ?? 0); play("turn", now, turnTiming, [], (t) => { wood.uniforms.turnLight.value = 0.9 * Math.sin(Math.PI * part(t, 0, turnTiming)); }); }
    } else landAt = -Infinity;
    sides(next);
  }

  return {
    frame: { across, deep, tall: top, thick: thickness },
    aside: beside.aside,
    low: true,
    update(next) {
      const before = state;
      state = next;
      if (!next.canPlace) focus.cursor = null;
      if (!before || before.own !== next.own) beside.seat(next.own ?? 0);
      if (before && before.moves !== next.moves) focus.hover = null;
      if (next.territory && String(before?.territory) !== String(next.territory)) waves = landWaves(next.territory, width);
      if (before) change(before, next); else sides(next);
      if (before?.refused?.times !== next.refused?.times && next.refused && !still) refuse(next.refused.at, showClock.now());
      aim();
      // What was so when the table was laid is there at once.
      if (!before || before.run !== next.run) for (const fade of fades.values()) fade.now = fade.goal;
    },
    step(now) {
      const passed = clock ? now - clock : 16;
      clock = now;
      // The page was hidden or the device was busy. What should have flown meanwhile is over.
      if (passed > 500) dust.clear();
      dust.pace(passed);
      const fading = fadeOn(Math.min(60, passed)), flying = dust.step(Math.min(0.04, passed / 1000)), going = fading || flying || shows.size > 0 || now < landed + 160 || (state?.step === countStep.land && now < landAt + countTiming.land);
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
      // A stone stands above the board, so it is looked for from its top down before the wood behind it.
      for (let k = 4; k >= 0; k--) {
        const y = top * k / 4, hit = at(y), i = hit && nearest(hit);
        if (hit && i !== null && (!k || (state?.board[i] && Math.hypot(hit.x - X(i), hit.z - Z(i)) <= stones.radius))) return i;
      }
      return null;
    },
    walk(from, x, z) {
      if (from === null) return shown(Math.floor(height / 2) * width + Math.floor(width / 2));
      const inside = (at: number, size: number) => Math.min(size - 1, Math.max(0, at));
      return inside(Math.floor(from / width) + z, height) * width + inside(from % width + x, width);
    },
    dispose() { shows.clear(); wood.dispose(); dust.dispose(); tag.dispose(); },
  };
}
