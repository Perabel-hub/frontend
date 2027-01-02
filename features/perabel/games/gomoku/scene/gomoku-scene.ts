import { clock as showClock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import { boardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { createSides } from "@/features/perabel/games/board/scene/board-sides";
import { numberSheet } from "@/features/perabel/games/board/scene/scene-textures";
import { createFx } from "@/features/perabel/games/gomoku/scene/gomoku-fx";
import { createShows } from "@/features/perabel/games/gomoku/scene/gomoku-shows";
import { createLinks, createSigns, createVeil } from "@/features/perabel/games/gomoku/scene/gomoku-signs";
import { createStones, type Stone } from "@/features/perabel/games/gomoku/scene/gomoku-stones";
import { createWood } from "@/features/perabel/games/gomoku/scene/gomoku-wood";
import type { GomokuSound, Spot } from "@/features/perabel/games/gomoku/gomoku-sound";
import { startTiming, type GomokuEnding, type GomokuRow, type Tactic } from "@/features/perabel/games/gomoku/gomoku-timing";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";

export type GomokuState = {
  /** Names one run of a show on the effects stage. Nothing leads from one of them to the next. */
  run: string;
  /** "b", "w" or nothing for each crossing, and the crossings in the order in which they were played. */
  board: string[]; order: number[];
  /** 0 for Black, 1 for White, null for a spectator. */
  own: 0 | 1 | null;
  canPlace: boolean; /** It is the viewer's turn, also while their move is on its way to the server. */ mine: boolean;
  selected: number | null; forbidden: number[];
  /** A forbidden crossing that was chosen, and how often that has happened. */
  refused: { at: number; times: number } | null;
  /** The number of each stone, or nothing while the order is hidden. */
  numbers?: number[];
  /** The rows that won and who won them, as the server judged. */
  lines: number[][]; winner: 0 | 1 | null; ending: GomokuEnding | null;
  /** The stones that would be taken back, while the other player is asked. */
  undo: number[];
  /** Only in practice. */
  tactic: Tactic | null;
  /** The threes and fours that are marked against a bot, for as long as they stand. */
  rows: GomokuRow[];
  /** The player wants still pictures. */
  calm: boolean;
};
export type GomokuFace = { size: number; columns: string };

/** The colours of the signs. */
const RED = 0xdc5142, FORBIDDEN = 0x8a2416, IVORY = 0xfff2c6, GOLD = 0xe2a437;
/** More marked rows than this are not shown at once. */
const MOST_ROWS = 16;
/** How much of a stone is seen before it is placed. */
const DREAM = 0.46;

/** Gomoku on the shared 3D table: an old board of kaya, stones of slate and shell, and everything that happens on it. */
export function buildGomoku(stage: Stage, { size, columns }: GomokuFace, sound: GomokuSound, shine: (seat: number) => void): TableScene<GomokuState> {
  const { scene, focus, reducedMotion, anisotropy, invalidate } = stage;
  const plain = boardLayout({ game: "gomoku", width: size, height: size, flipped: false, columns }, stage.compact), { cell, across, deep, thickness, total, point, nearest } = plain;
  const stones = createStones(stage, cell, total), layout = { ...plain, pieces: stones.pieces, tallest: stones.lift * 2 }, top = stones.lift * 2;
  const wood = createWood(stage, layout, columns), beside = createSides(stage, layout);
  beside.seat(0);
  const signs = createSigns(scene, total + 40), links = createLinks(scene), bonds = createLinks(scene, MOST_ROWS), shade = createVeil(scene, across - 0.1, deep - 0.1, top + 0.02, cell * 0.5), fx = createFx(scene, cell, stage.graphics, stage.compact);
  const veil: typeof shade = (strength, spots) => shade(strength * (stage.graphics.colorGrade ? 1 : 0.62), spots);
  const sheet = numberSheet(size), numbers = new THREE.Mesh(new THREE.PlaneGeometry(across, deep).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sheet.texture, transparent: true, depthWrite: false, toneMapped: false }));
  sheet.texture.anisotropy = anisotropy;
  numbers.position.y = top + 0.05;
  numbers.renderOrder = 7;
  numbers.visible = false;
  scene.add(numbers);

  let state: GomokuState | undefined, dirty = true, clock = 0;
  /** Things that come and go softly, each with how much of it is seen now and how much it should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number }>();
  function toward(key: string, goal: number, ms: number, from = 0) {
    const fade = fades.get(key);
    if (fade) { fade.goal = goal; fade.ms = ms; } else if (goal !== from) fades.set(key, { now: from, goal, ms });
  }
  const still = () => reducedMotion || !!state?.calm;
  const spotOf = (i: number): Spot => ({ side: (i % size - (size - 1) / 2) / ((size - 1) / 2) });
  /** The stones of this picture. The shows change them before they are drawn. */
  const seen = new Map<number, Stone>();
  let leaving: Stone[] = [];
  const fresh = (i: number, code: string): Stone => ({ cell: i, code, x: 0, y: 0, z: 0, scale: 1, rim: 0, sweep: 0, gone: 0, bright: 1 });
  const press = new Map<number, number>();
  const shows = createShows({ stage, sound, shine, fx, signs, links, veil, wood, cell, size, top, point, spotOf, seen, press, leave: (stone: Stone) => leaving.push(stone), fresh });

  /** The crossing at which a stone would be placed now. */
  function wanted() {
    if (!state?.canPlace) return null;
    const at = state.selected ?? focus.cursor ?? focus.hover;
    return at !== null && !state.board[at] && !state.forbidden.includes(at) ? at : null;
  }
  function aim() {
    const at = wanted(), last = state?.order.at(-1), quick = still() ? 1 : 0;
    for (const [key, fade] of fades) if (key.startsWith("dream ") && key !== `dream ${at}`) fade.goal = 0;
    if (at !== null) toward(`dream ${at}`, DREAM, quick || 130);
    for (const [key, fade] of fades) if (key.startsWith("last ") || key.startsWith("undo ") || key.startsWith("three ") || key.startsWith("four ")) fade.goal = 0;
    if (state) {
      if (last !== undefined && state.board[last] && !state.numbers && !state.lines.length) toward(`last ${last}`, 1, quick || 180);
      for (const i of state.undo) toward(`undo ${i}`, 1, quick || 200);
      for (const { kind, cells } of state.rows) toward(`${kind} ${cells}`, 1, quick || 260);
      toward("warm", state.mine ? 1 : 0, quick || 320);
    }
    dirty = true;
    invalidate();
  }
  /** Moves all fades on, and returns whether any is still on its way. */
  function fadeOn(passed: number) {
    let going = false;
    for (const [key, fade] of fades) {
      const by = passed / fade.ms;
      fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by);
      if (fade.now !== fade.goal) going = true;
      else if (!fade.goal) fades.delete(key);
    }
    return going;
  }

  function draw(now: number) {
    if (!state) return;
    seen.clear(); press.clear(); leaving = [];
    state.board.forEach((code, i) => { if (code) seen.set(i, fresh(i, code)); });
    const from = stage.camera().position, seconds = now / 1000 % 600;
    signs.begin(); fx.sheets.begin(seconds); fx.strips.begin(from, seconds);
    veil(0); stage.lean(0);
    wood.uniforms.sweepPower.value = 0;
    wood.uniforms.warm.value = fades.get("warm")?.now ?? 0;
    for (const i of state.forbidden) if (!shows.refusing(i)) signs.draw("cross", point(i, 0.012), cell * 0.19, FORBIDDEN, 0.82);
    shows.draw(now, state);
    const own = state.own === 1 ? "w" : "b", dreams: Stone[] = [];
    let marked = 0;
    for (const [key, { now: much }] of fades) {
      const [kind, at] = key.split(" "), i = Number(at);
      if (kind === "dream" && !seen.has(i)) {
        // Dark glass needs more of itself than light glass to be seen as strongly.
        dreams.push({ ...fresh(i, own), y: 0.012, bright: own === "b" ? 1 - (1 - much) ** 2.1 : much });
        if (i === state.selected) signs.draw("ring", point(i, 0.014), cell * 0.66, IVORY, much / DREAM * 0.9, 0.035);
      } else if (kind === "last" && seen.has(i)) {
        const stone = seen.get(i)!, landed = shows.landed(i, now);
        if (landed > 0) signs.draw("disc", point(i, top * stone.scale + stone.y + 0.008), cell * 0.17 * (0.6 + 0.4 * landed), RED, much * landed);
      } else if ((kind === "three" || kind === "four") && marked < MOST_ROWS) {
        // A four is bound more strongly than a three, and neither is seen before its stone has landed.
        const cells = at.split(",").map(Number), four = kind === "four", shown = much * Math.min(...cells.map((each) => shows.landed(each, now)));
        for (const each of cells) { const stone = seen.get(each); if (stone) stone.rim = Math.max(stone.rim, (four ? 0.5 : 0.34) * shown); }
        bonds.draw(marked++, point(cells[0], top + 0.024), point(cells.at(-1)!, top + 0.024), cells.length - 1, cell, { time: 3.7, strength: (four ? 0.94 : 0.74) * shown, flash: 0, meet: 0.5, grown: 2 });
      } else if (kind === "undo") {
        signs.draw("dashes", point(i, 0.014), cell * 0.66, GOLD, much * 0.95);
        if (seen.has(i)) signs.draw("dashes", point(i, top + 0.01), cell * 0.36, state.board[i] === "w" ? 0x8a5a1a : IVORY, much * 0.85);
      }
    }
    bonds.hide(marked, true);
    signs.end(); fx.sheets.end(); fx.strips.end();
    const all = [...seen.values(), ...leaving];
    stones.lay(all, point);
    stones.dream(dreams, point);
    wood.shade([...all.map(({ cell: i, y, gone, scale }) => ({ cell: i, there: Math.min(1, scale) * (1 - gone) ** 0.7, high: y / cell, press: press.get(i) ?? 0 })), ...dreams.filter(({ cell: i }) => !seen.has(i)).map(({ cell: i, bright }) => ({ cell: i, there: bright * 0.5, high: 0.05, press: 0 }))]);
    numbers.visible = !!state.numbers && !leaving.length && !shows.busy;
    dirty = false;
  }

  return {
    frame: { across, deep, tall: top, thick: thickness, fixed: true },
    aside: beside.aside,
    low: true,
    update(next) {
      const before = state;
      state = next;
      if (!next.canPlace) focus.cursor = null;
      if (before?.own !== next.own || !before) beside.seat(next.own ?? 0);
      if (before && before.order.length !== next.order.length) focus.hover = null;
      if (next.numbers && String(before?.numbers) !== String(next.numbers)) sheet.write(next.board, next.numbers);
      shows.change(before, next, still());
      aim();
      // What was so when the table was laid is there at once.
      if (!before) for (const fade of fades.values()) fade.now = fade.goal;
    },
    step(now) {
      const passed = clock ? now - clock : 16;
      clock = now;
      // The page was hidden or the device was busy. What should have happened meanwhile is over.
      if (passed > 500) fx.clear();
      const fading = fadeOn(Math.min(60, passed)), flying = fx.step(Math.min(0.04, passed / 1000)), showing = shows.step(now);
      const going = fading || flying || showing;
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
        if (hit && i !== null && (!k || (state?.board[i] && hit.distanceTo(point(i, y)) <= stones.radius))) return i;
      }
      return null;
    },
    walk: (from) => from,
    /** The opening of a new match. Whoever joins later finds everything in its place. */
    arrive() { if (state && !state.order.length && !state.ending && !still()) shows.start(showClock.now(), startTiming.seats); },
    dispose() { wood.dispose(); fx.dispose(); sheet.texture.dispose(); },
  };
}
