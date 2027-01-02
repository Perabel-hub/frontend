import { clock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import type { Fx } from "@/features/perabel/games/gomoku/scene/gomoku-fx";
import { tones } from "@/features/perabel/games/gomoku/scene/gomoku-fx";
import type { GomokuState } from "@/features/perabel/games/gomoku/scene/gomoku-scene";
import type { createLinks, createSigns, createVeil } from "@/features/perabel/games/gomoku/scene/gomoku-signs";
import type { Stone } from "@/features/perabel/games/gomoku/scene/gomoku-stones";
import type { Wood } from "@/features/perabel/games/gomoku/scene/gomoku-wood";
import type { GomokuSound, Spot } from "@/features/perabel/games/gomoku/gomoku-sound";
import { clearTiming, placeTiming, resultAfter, startTiming, undoTiming, wakeOrder, winTiming, type Tactic } from "@/features/perabel/games/gomoku/gomoku-timing";
import { clamp, createTimeline, easeOut, held, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

type Kit = {
  stage: Stage; sound: GomokuSound; shine: (seat: number) => void; fx: Fx;
  signs: ReturnType<typeof createSigns>; links: ReturnType<typeof createLinks>; veil: ReturnType<typeof createVeil>; wood: Wood;
  cell: number; size: number; top: number; point: (i: number, y?: number) => THREE.Vector3; spotOf: (i: number) => Spot;
  /** The stones of this picture, and how hard some of them press on the wood. */
  seen: Map<number, Stone>; press: Map<number, number>;
  /** Shows a stone that no longer belongs to the board. */
  leave: (stone: Stone) => void; fresh: (i: number, code: string) => Stone;
};
type Show = { start: number; end: number; cues: ReturnType<typeof createTimeline>; draw: (t: number) => void };
const RED = 0xdc5142, IVORY = 0xfff4e2;
const champagne = new THREE.Color(0xffe3a8);
/** Ten at first, three times as many a second later: how a flash dies away. */
const fall = (t: number, at: number, ms: number) => t < at ? 0 : Math.exp(-(t - at) / ms);

/** What happens on the board, told over time. Each show only says how things look at its moment; none of them changes the match. */
export function createShows({ stage, sound, shine, fx, signs, links, veil, wood, cell, size, top, point, spotOf, seen, press, leave, fresh }: Kit) {
  const shows = new Map<string, Show>(), { lean } = stage;
  function play(key: string, start: number, length: number, cues: Cue[], draw: (t: number) => void) { shows.set(key, { start, end: start + length, cues: createTimeline(cues), draw }); }
  const near = (i: number, y = 0.03) => point(i, y);
  const code = (state: GomokuState, i: number) => state.board[i] as "b" | "w";

  /** How a stone comes down: it hangs, falls and springs back by a hair. */
  function drop(stone: Stone, t: number, heavy = 1) {
    const { hang, land, rest } = placeTiming, white = stone.code === "w", from = cell * (white ? 0.5 : 0.62) * heavy;
    const u = part(t, white ? hang * 0.4 : hang, land), down = white ? smooth(u) * 0.55 + u * u * 0.45 : u * u, back = part(t, land, rest);
    stone.y = from * (1 - down) + cell * 0.045 * Math.sin(Math.PI * back) * (1 - back) * Number(t >= land);
    stone.scale = 1 + 0.085 * (stone.y / from) * Number(t < land) - 0.05 * (1 - part(t, 0, 50));
    stone.sweep = white ? part(t, 20, land + 210) : part(t, land - 10, land + 230);
    if (t >= land) press.set(stone.cell, 0.55 * fall(t, land, 110) * heavy);
  }
  function place(i: number, state: GomokuState, now: number) {
    const tone = code(state, i), white = tone === "w", other = state.own !== null && (tone === "b" ? 0 : 1) !== state.own, at = near(i), { land, dust } = placeTiming;
    sound.stone(tone, spotOf(i), { delay: land / 1000, strength: other ? 1.05 : 1 });
    play(`place ${i}`, now, dust, [[land, () => {
      fx.woodDust(at, white ? 6 : 8, white ? 0.8 : 1);
      if (white) fx.pearl(at, 5); else fx.obsidian(at, 5);
    }]], (t) => {
      const stone = seen.get(i);
      if (!stone) return;
      drop(stone, t);
      const u = part(t, land, land + (other ? 300 : 210));
      if (u <= 0 || u >= 1) return;
      // A thin ring runs over the wood, no further than twice the stone.
      signs.draw("ring", near(i, 0.013), cell * (0.56 + 0.44 * easeOut(u)), IVORY, (other ? 0.72 : 0.46) * (1 - u) ** 1.4, 0.036 * (1 - 0.6 * u));
      if (white || other) fx.sheets.draw("glow", near(i, 0.02), { size: cell * 1.05, color: white ? tones.ivory : tones.gold, alpha: (other ? 0.34 : 0.2) * (1 - u) ** 2 });
      if (u > 0.05) signs.draw("ring", near(i, top + 0.01), cell * (0.2 + 0.34 * easeOut(u)), RED, 0.7 * (1 - u), 0.03);
    });
  }

  function undo(before: GomokuState, gone: number[], now: number) {
    // The last stone goes first.
    gone.forEach((i, k) => {
      const delay = k * undoTiming.step, at = near(i, 0.1), stone = fresh(i, before.board[i]);
      sound.lift(spotOf(i), delay / 1000);
      play(`undo ${i}`, now + delay, undoTiming.one, [[40, () => fx.gather(at, 7, 1.3, 0.3, { from: tones.dust, solid: true, opacity: 0.55 })]], (t) => {
        const u = part(t, 70, undoTiming.one);
        stone.y = cell * 0.85 * smooth(u); stone.scale = 1 + 0.07 * u; stone.gone = smooth(part(t, 190, undoTiming.one));
        leave(stone);
        const ring = part(t, 0, 240);
        if (ring < 1) signs.draw("ring", near(i, 0.013), cell * (1.05 - 0.5 * smooth(ring)), IVORY, 0.7 * (1 - ring), 0.04);
      });
      // Until its turn has come it stays where it was.
      if (delay) play(`wait ${i}`, now, delay, [], () => leave(fresh(i, before.board[i])));
    });
  }
  /** All stones are lifted and go back to their bowls. */
  function clear(before: GomokuState, now: number) {
    const { stones, lift, end } = clearTiming, count = before.order.length;
    sound.collect(count);
    play("clear", now, end, [[120, () => fx.woodDust(near(Math.floor(size * size / 2)), 10, 2)]], (t) => before.order.forEach((i, k) => {
      const stone = fresh(i, before.board[i]), u = part(t, k / count * stones, k / count * stones + lift), player = stone.code === "w" ? 1 : 0, near_ = player === (before.own ?? 0);
      if (u >= 1) return;
      stone.y = cell * 1.1 * smooth(u); stone.z = (near_ ? 1 : -1) * cell * 1.2 * u * u; stone.gone = smooth(part(u, 0.45, 1)); stone.scale = 1 - 0.15 * u;
      leave(stone);
    }));
  }
  function start(now: number, seats: number) {
    const { sweep, end } = startTiming, middle = near(Math.floor(size * size / 2), 0.15);
    sound.start();
    play("start", now, end, [
      [sweep, () => { fx.ink({ x: middle.x - cell * 3, y: 0.1, z: middle.z }, 3, { size: 2.6, life: 0.9, drift: { x: 2.4, z: 0.3 }, opacity: 0.07 }); fx.goldDust(middle, 8, { spread: size * 0.3, rise: 0.5, life: 1, swirl: 0.7 }); }],
      [sweep + 60, () => { for (let k = 0; k < 4; k++) fx.woodDust({ x: middle.x + (k - 1.5) * cell * size * 0.2, y: 0.05, z: middle.z + (k % 2 - 0.5) * cell * 4 }, 5, 1.2); }],
      [seats, () => shine(0)], [seats + 170, () => shine(1)],
    ], (t) => {
      veil(0.13 * (1 - smooth(part(t, 0, sweep))));
      const u = part(t, sweep, seats + 60);
      wood.uniforms.sweep.value = -1 + 2 * u;
      wood.uniforms.sweepPower.value = 0.62 * Math.sin(Math.PI * u);
    });
  }

  type Row = { cells: number[]; wakes: number[]; way: THREE.Vector3; meet: number };
  const rowsOf = (lines: number[][], last: number): Row[] => lines.map(cells => {
    const from = point(cells[0], 0), to = point(cells.at(-1)!, 0), at = cells.indexOf(last), n = cells.length - 1;
    return { cells, wakes: wakeOrder(cells, last).map(part => winTiming.wake + part * Math.min(430, 102 * n)), way: to.sub(from).normalize(), meet: at < 0 ? 0 : at / n };
  });
  /** What stays of a win for as long as the board is looked at. */
  function bond(state: GomokuState, look: Partial<{ strength: number; flash: number; grown: number; rim: number; time: number }> = {}) {
    const { strength = 0.94, flash = 0, grown = 2, rim = 0.42, time = 3.7 } = look;
    rowsOf(state.lines, state.order.at(-1) ?? -1).forEach(({ cells, meet }, i) => {
      links.draw(i, point(cells[0], top + 0.026), point(cells.at(-1)!, top + 0.026), cells.length - 1, cell, { time, strength, flash, meet, grown });
      for (const at of cells) { const stone = seen.get(at); if (stone) stone.rim = Math.max(stone.rim, rim); }
    });
    links.hide(state.lines.length);
  }
  function win(state: GomokuState, now: number) {
    const last = state.order.at(-1)!, tone = code(state, last), dark = tone === "b", lost = state.own !== null && state.winner !== state.own, much = lost ? 0.55 : 1;
    const rows = rowsOf(state.lines, last), { land } = placeTiming, { gather, wake, link, flash, fall: going, end, hold } = winTiming, centre = near(last, top + 0.05);
    /** When each stone wakes. One that belongs to two rows wakes once, with the earlier one. */
    const wakes = new Map<number, number>();
    for (const row of rows) row.cells.forEach((i, k) => wakes.set(i, Math.min(wakes.get(i) ?? Infinity, row.wakes[k])));
    const cells = [...wakes.keys()], spots = cells.map(i => point(i, 0)), main = rows[0], between = main.meet > 0 && main.meet < 1;
    sound.win(tone, spotOf(last), land / 1000, [...wakes].sort((a, b) => a[1] - b[1]).map(([i, at]) => ({ at: at / 1000, side: spotOf(i).side })), { gather: gather / 1000, link: link / 1000, flash: flash / 1000 }, lost);
    const cues: Cue[] = [
      [land, () => { fx.woodDust(near(last), 14, 1.35); if (dark) fx.obsidian(near(last), 7); else fx.pearl(near(last), 8); }],
      [gather + hold, () => fx.gather(centre, 22 * much, 3.2, 0.34, { from: dark ? tones.gold : champagne })],
      ...[...wakes].map(([i, at]): Cue => [at, () => {
        fx.goldDust(near(i, top), 10 * much, { rise: 0.9, spread: 0.3, life: 0.8 });
        if (!dark) fx.pearl(near(i, top), 4, 1.6);
      }]),
      ...rows.filter(({ meet }) => meet > 0 && meet < 1).map((): Cue => [link, () => { fx.spark(centre, 14 * much, 0.9); fx.goldDust(centre, 12 * much, { rise: 1.2 }); }]),
      [flash, () => {
        for (const { cells: row, way } of rows) {
          for (const i of row) { fx.goldDust(near(i, top), 14 * much, { along: way, rise: 1.25, life: 1.25 }); fx.spark(near(i, top), 6 * much, 0.85, way); if (dark) fx.obsidian(near(i), 3); else fx.pearl(near(i, top), 4, 2); }
          // What is left runs out at both ends, in the direction of the row.
          for (const [i, sign] of [[row[0], -1], [row.at(-1)!, 1]] as const) { const at = near(i, top); fx.goldDust({ x: at.x + way.x * sign * cell * 0.5, y: at.y, z: at.z + way.z * sign * cell * 0.5 }, 5 * much, { along: { x: -way.z, z: way.x }, rise: 0.5, life: 0.8 }); }
        }
        // One burst where rows cross, not one for each of them.
        fx.spark(centre, (rows.length > 1 ? 30 : 18) * much, 1.15);
        fx.goldDust(centre, 28 * much, { rise: 1.9, life: 1.45, spread: 0.8 });
      }],
    ];
    const trail = Array.from({ length: 16 }, () => new THREE.Vector3());
    play("win", now, end, cues, (t) => {
      const stone = seen.get(last);
      if (stone) { drop(stone, t, 1.3); if (t >= land && t < land + hold) { stone.y = 0; press.set(last, 1); } }
      const ring = part(t, land, land + 330);
      if (ring > 0 && ring < 1) fx.sheets.draw("ring", near(last, 0.02), { size: cell * 2.1, color: tones.gold, alpha: 0.75 * (1 - ring) * much, more: [0.25 + 0.65 * easeOut(ring), 0.2, 0.3] });
      const dim = held(t, gather, wake, going, winTiming.result);
      veil(0.18 * dim + (lost ? 0.07 * part(t, going, winTiming.result) : 0), spots);
      bond(state, {
        time: t / 1000, grown: t < link ? 0 : Math.max(0.002, smooth(part(t, link, link + 290)) * 1.12), rim: 0,
        flash: 1.1 * fall(t, flash, 170) * much * fx.soft, strength: Math.min(1, 0.94 + 0.06 * fall(t, flash, 200)) * Number(t >= link),
      });
      for (const [i, at] of wakes) {
        const each = seen.get(i);
        if (!each || t < at) continue;
        const up = part(t, at, at + 260), blaze = fall(t, flash, 190) * much;
        each.scale = Math.max(each.scale, 1 + 0.065 * Math.sin(Math.PI * up) + 0.03 * blaze);
        each.rim = 0.42 * smooth(part(t, at, at + 90)) + (0.5 * fall(t, at, 200) + 0.75 * blaze) * fx.soft;
        const again = part(t, flash, flash + 300);
        each.sweep = again > 0 ? again : up;
        const halo = 0.42 * fall(t, at, 210) + 0.1 * (1 - part(t, going, winTiming.result)) + 0.5 * blaze;
        fx.sheets.draw("glow", near(i, 0.022), { size: cell * (1.15 + 0.35 * blaze), color: dark ? tones.amber : champagne, alpha: halo * much });
        const wave = part(t, flash, flash + 340);
        if (wave > 0 && wave < 1) fx.sheets.draw("ring", near(i, 0.024), { size: cell * 1.5, color: tones.gold, alpha: 0.4 * (1 - wave) * much, more: [0.3 + 0.6 * easeOut(wave), 0.16, i % 7 / 7] });
      }
      // Two streams of light run from the ends to the stone in the middle.
      if (between && t > wake && t < link + 60) for (const sign of [0, 1]) {
        const end_ = point(main.cells[sign ? main.cells.length - 1 : 0], top + 0.05), u = smooth(part(t, wake + 60, link));
        trail.forEach((to, k) => { const s = clamp(u - (1 - k / (trail.length - 1)) * 0.42); to.lerpVectors(end_, centre, s); to.y += Math.sin(Math.PI * s) * cell * 0.25; });
        fx.strips.draw(trail, { look: "comet", color: tones.gold, width: cell * 0.16, power: 1.5, alpha: 0.9 * much * (1 - part(t, link - 40, link + 60)), seed: sign });
      }
      // A column lets thin light rise at its two ends.
      if (Math.abs(main.way.x) < 0.01) for (const sign of [0, 1]) {
        const at = point(main.cells[sign ? main.cells.length - 1 : 0], top + 0.04), out = sign ? 1 : -1, far = cell * 1.9 * easeOut(part(t, flash, flash + 260));
        trail.forEach((to, k) => to.set(at.x, at.y, at.z + out * (1 - k / (trail.length - 1)) * far));
        fx.strips.draw(trail, { look: "line", color: tones.gold, width: (s) => cell * 0.1 * s, power: 1.2, alpha: 0.8 * fall(t, flash, 230) * much * Number(t > flash) });
      }
      lean(0.013 * held(t, link, flash + 40, going, winTiming.result) * much);
    });
  }

  /** Nobody won: dust of both colours comes from the two sides, turns once round the middle and is gone. */
  function draw(now: number) {
    const middle = near(Math.floor(size * size / 2), 0.3), every = 34, length = 900;
    sound.draw();
    play("draw", now, resultAfter.draw, Array.from({ length: Math.floor(length / every) }, (_, k): Cue => [k * every, () => {
      const u = k * every / length, turn = Math.PI * (1.9 * smooth(u)), r = cell * size * 0.34 * (1 - 0.72 * smooth(u));
      for (const side of [0, 1]) {
        const a = turn + side * Math.PI, at = { x: middle.x - Math.cos(a) * r, y: middle.y, z: middle.z - Math.sin(a) * r * 0.9 };
        fx.ink(at, 2, { dark: !side, size: 1.15, life: 0.75, opacity: side ? 0.26 : 0.6, drift: { x: Math.sin(a) * 1.4, z: -Math.cos(a) * 1.4 } });
        if (side && k % 2) fx.pearl(at, 2, 0.6);
      }
    }]), (t) => veil(0.1 * held(t, 0, 300, 900, resultAfter.draw)));
  }

  function tactic({ kind, cells }: Tactic, last: number, now: number) {
    const away = (i: number) => point(i, 0).distanceTo(point(last, 0)), stopped = cells.reduce((best, i) => away(i) < away(best) ? i : best);
    const from = point(cells[0], top + 0.026), to = point(cells.at(-1)!, top + 0.026), n = cells.length - 1, way = to.clone().sub(from).normalize(), at = placeTiming.land + 40, long = kind === "four" ? 720 : 460;
    play("tactic", now + at, long, [[0, () => {
      sound.tactic(kind);
      if (kind === "block") { const gap = point(stopped, top).lerp(point(last, top), 0.5); fx.scatter(gap, 16, tones.amber); return; }
      cells.forEach(i => fx.goldDust(near(i, top), kind === "four" ? 6 : 4, { along: way, rise: 0.7, life: 0.7 }));
    }]], (t) => {
      const shown = held(t, 0, 90, long * 0.55, long);
      if (kind === "block") { links.draw(0, from, to, n, cell, { time: t / 1000, strength: 0.7 * (1 - part(t, 0, long)), flash: 0, meet: stopped === cells[0] ? 1 : 0, grown: 1.1 * (1 - smooth(part(t, 0, long))) }); links.hide(1); return; }
      for (const i of cells) { const stone = seen.get(i); if (stone) stone.rim = Math.max(stone.rim, 0.5 * shown); fx.sheets.draw("glow", near(i, 0.022), { size: cell * 1.05, color: tones.amber, alpha: 0.3 * shown }); }
      if (kind === "four") { veil(0.08 * shown, cells.map(i => point(i, 0))); links.draw(0, from, to, n, cell, { time: t / 1000, strength: 0.62 * shown, flash: 0, meet: 0.5, grown: 0.6 * easeOut(part(t, 0, 240)) }); links.hide(1); }
    });
  }

  let refusedAt: number | null = null, closing = false;
  return {
    /** Anything that is not only a stone coming down. */
    get busy() { return [...shows.keys()].some(key => !key.startsWith("turn")); },
    start,
    /** This crossing is shaking its head, and is drawn by that show. */
    refusing: (i: number) => shows.has("refused") && refusedAt === i,
    /** How much of the mark on the last stone may be seen: nothing before it has landed. */
    landed(i: number, now: number) { const show = shows.get(`place ${i}`); return show ? smooth(part(now - show.start, placeTiming.land + 20, placeTiming.land + 190)) : 1; },
    /** Finds out what has happened between two states. Whatever cannot be told apart as one step simply lies there. */
    change(before: GomokuState | undefined, next: GomokuState, still: boolean) {
      const now = clock.now(), is = next.order, last = is.at(-1);
      closing = !!next.lines.length;
      if (!closing) links.hide();
      if (!before || before.run !== next.run) { shows.clear(); fx.clear(); if (before && !is.length && !still) start(now, startTiming.seats); return; }
      if (next.refused && next.refused.times !== before.refused?.times) {
        const { at } = next.refused;
        refusedAt = at;
        sound.refused();
        play("refused", now, 420, [], (t) => {
          const u = part(t, 0, 170), place = near(at, 0.012), fade = 1 - part(t, 120, 420);
          if (!still) place.x += Math.sin(u * Math.PI * 4) * cell * 0.085 * (1 - u);
          signs.draw("halo", near(at, 0.011), cell * 0.62, RED, 0.5 * fade);
          signs.draw("cross", place, cell * (0.19 + 0.03 * fade), 0xb02a1a, 0.95);
        });
      }
      const was = before.order, kept = was.findIndex((i, k) => is[k] !== i), same = kept < 0 && was.length === is.length;
      if (!same) {
        const grown = kept < 0 && is.length === was.length + 1, shrunk = is.length < was.length && is.every((i, k) => was[k] === i);
        // Something else came in between, as after losing the connection: nothing of it is played back.
        if (!grown && !shrunk) shows.clear();
        shows.delete("win"); shows.delete("tactic"); shows.delete("draw");
        if (grown && last !== undefined) {
          shows.delete("clear");
          const code_ = code(next, last);
          if (still) sound.stone(code_, spotOf(last));
          else if (next.lines.length) win(next, now);
          else { place(last, next, now); if (next.tactic) tactic(next.tactic, last, now); }
        } else if (shrunk && !still) {
          if (!is.length && (was.length > 2 || before.ending)) { shows.clear(); clear(before, now); start(now + clearTiming.end - 80, startTiming.seats); } else undo(before, was.slice(is.length).reverse(), now);
        } else if (shrunk) sound.lift(spotOf(was.at(-1)!), 0);
      } else if (before.undo.length && !next.undo.length && !next.ending) sound.settle();
      if (next.ending && !before.ending && next.ending !== "five") {
        if (next.ending === "draw") { if (still) sound.settle(); else draw(now); }
        else {
          if (next.ending === "resign") sound.resign(); else sound.timeout();
          if (!still) play("over", now, resultAfter.resign, [], (t) => veil(0.1 * held(t, 0, 260, 620, resultAfter.resign)));
        }
      }
      if (next.mine && !before.mine && !next.ending) {
        const wait = same ? 0 : placeTiming.turn;
        play("turn", now, wait + 20, [[wait, () => { sound.turn(); if (!still && next.own !== null) shine(next.own); }]], () => {});
      }
    },
    draw(now: number, state: GomokuState) {
      if (closing && !shows.has("win")) bond(state);
      for (const { start, draw: paint } of shows.values()) if (now >= start) paint(now - start);
    },
    /** Runs what is due and returns whether anything still goes on. */
    step(now: number) {
      for (const [key, show] of shows) {
        if (now >= show.start) {
          // Cues that were missed by far, as in a hidden page, are left out with their show.
          if (now < show.end + 300) show.cues.to(now - show.start);
          if (now >= show.end) shows.delete(key);
        }
      }
      return shows.size > 0;
    },
  };
}
