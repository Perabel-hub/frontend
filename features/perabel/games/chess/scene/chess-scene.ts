import * as THREE from "three";
import { keepOrder, nearestPoint, takenPieces } from "@/features/perabel/games/board/scene/scene-state";
import { selectTiming, type ChessEnding, type Speed } from "@/features/perabel/games/chess/chess-config";
import type { ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";
import { createFx } from "@/features/perabel/games/chess/scene/chess-fx";
import { createMen, kindOf, upright, type Man } from "@/features/perabel/games/chess/scene/chess-men";
import { CRIMSON, createShows, GOLD } from "@/features/perabel/games/chess/scene/chess-shows";
import { createSigns } from "@/features/perabel/games/chess/scene/chess-signs";
import { createWood } from "@/features/perabel/games/chess/scene/chess-wood";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { clamp } from "@/features/perabel/games/table/stage/view";
import { easeOut, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { clock as showClock } from "@/features/perabel/shared/effects/clock";

export type ChessState = {
  board: string[]; moves: number; last?: number; from?: number;
  /** 0 for White, 1 for Black, null for a spectator. */
  own: 0 | 1 | null;
  canPlace: boolean; /** It is the viewer's turn, also while their move is on its way to the server. */ mine: boolean;
  selected: number | null;
  /** Where each man of the viewer may go, as the server allows it. */
  ways: Record<number, number[]>;
  /** The king that is attacked and who attacks it. */
  check: { king: number; attackers: number[] } | null;
  /** After a mate: where the king could have gone, and who would have taken it there. */
  escapes: { at: number; by: number[] }[];
  ending: ChessEnding | null; winner: 0 | 1 | null;
  /** What the player has chosen for the shows. */
  calm: boolean; speed: Speed; particles: boolean; finale: boolean; plain: boolean; strong: boolean;
};
export type ChessFace = { columns: string; flipped: boolean };

/** The longer side of the board, with its margin, and how thick it is. */
const BOARD = 10, THICK = 0.56;
/** The men beside the board are a little smaller. */
const SMALL = 0.8;
const PROMOTE = { P: 0, p: 7 } as const;

/** Chess on the shared 3D table: veneers of maple and walnut, men of boxwood and ebony, and everything that happens between them. */
export function buildChess(stage: Stage, { columns, flipped }: ChessFace, sound: ChessSound, shine: (seat: number) => void): TableScene<ChessState> {
  const { scene, focus, reducedMotion, invalidate } = stage, cell = BOARD / 9, across = cell * 9;
  const shown = (i: number) => (flipped ? 63 - i : i), point = (i: number, y = 0) => new THREE.Vector3((shown(i) % 8 - 3.5) * cell, y, (Math.floor(shown(i) / 8) - 3.5) * cell);
  const nearest = (at: THREE.Vector3) => { const i = nearestPoint(at.x / cell, at.z / cell, 8); return i === null ? null : shown(i); };
  const wood = createWood(stage, { across, deep: across, thickness: THICK, cell }, columns, flipped), figures = createMen(stage, cell), signs = createSigns(scene, 110), fx = createFx(scene, cell, stage.graphics);
  const tallest = figures.height("K");

  let state: ChessState | undefined, dirty = true, clock = 0;
  const men = new Map<number, Man>(), extra: Man[] = [], luck = Array.from({ length: 64 }, (_, i) => i);
  const fresh = (i: number, code: string): Man => ({ code, at: point(i), turn: upright, scale: 1, luck: luck[i], rim: 0, red: 0, sweep: 0, gone: 0, melt: 0, bright: 1, seen: 1 });
  /** What comes and goes softly: how much of it is seen now, and how much it should be. */
  const fades = new Map<string, { now: number; goal: number; ms: number }>();
  function toward(key: string, goal: number, ms: number) { const fade = fades.get(key); if (fade) { fade.goal = goal; fade.ms = ms; } else if (goal) fades.set(key, { now: 0, goal, ms }); }
  const still = () => reducedMotion || !!state?.calm;

  /** A man in the player's hand: where it was taken up, where it hangs and where the hand is. */
  let hand: { from: number; at: THREE.Vector3; goal: THREE.Vector3; over: number | null; /** Let go over a square, waiting for the server, since this moment. */ since: number | null; /** On its way home. */ home: boolean } | null = null;
  const shows = createShows({ stage, sound, fx, signs, wood, cell, shine, point, shown, men, extra, fresh, luck, letGo(from) { if (hand?.from !== from) return null; const at = hand.at.clone(); hand = null; return at; } });

  /** The rows of men that each player has taken. */
  let order: [string[], string[]] = [[], []];
  const row = 8, gap = Math.min(across / row, cell * 1.02);
  function beside(player: number, k: number) { const s = player === (state?.own ?? 0) ? 1 : -1; return new THREE.Vector3(s * (k % row - (row - 1) / 2) * gap, -THICK, s * (across / 2 + 0.76 + Math.floor(k / row) * cell * 0.9)); }

  const hints = () => (state?.canPlace && state.selected !== null ? state.ways[state.selected] ?? [] : []);
  function aim() {
    for (const [key, fade] of fades) if (!key.startsWith("tray ")) fade.goal = 0;
    if (state) {
      const quick = still() ? 1 : 0, { selected, last, from, board } = state, pointed = state.canPlace ? focus.cursor ?? focus.hover : null;
      if (selected !== null && board[selected]) { toward(`lift ${selected}`, 1, quick || selectTiming.lift); for (const i of hints()) toward(`${board[i] || (i !== last && passes(selected, i)) ? "prey" : "free"} ${i}`, 1, quick || 150); }
      if (last !== undefined && from !== undefined) { toward(`last ${last}`, 1, quick || 240); toward(`from ${from}`, 1, quick || 240); }
      if (pointed !== null && (hints().includes(pointed) || state.ways[pointed]?.length)) toward(`point ${pointed}`, 1, quick || 110);
      if (focus.cursor !== null && state.canPlace) toward(`cursor ${focus.cursor}`, 1, 1);
      if (hand?.over != null) toward(`point ${hand.over}`, 1, 90);
      if (state.check && !shows.over) toward(`check ${state.check.king}`, 1, quick || 200);
      toward("warm", state.mine ? 1 : 0, quick || 380);
      if (state.ending === "mate") toward("told", 1, quick || 600);
    }
    dirty = true;
    invalidate();
  }
  /** A pawn that goes slantwise to an empty square takes in passing. */
  const passes = (from: number, to: number) => state!.board[from].toLowerCase() === "p" && from % 8 !== to % 8;
  function fadeOn(passed: number) {
    let going = false;
    for (const [key, fade] of fades) {
      const by = passed / fade.ms;
      fade.now = fade.now < fade.goal ? Math.min(fade.goal, fade.now + by) : Math.max(fade.goal, fade.now - by);
      if (fade.now !== fade.goal) going = true; else if (!fade.goal) fades.delete(key);
    }
    return going;
  }
  function follow(passed: number) {
    if (!hand) return false;
    const t = 1 - Math.exp(-passed / (hand.home ? 55 : hand.since ? 45 : 26));
    hand.at.lerp(hand.goal, t);
    if (hand.home && hand.at.distanceTo(hand.goal) < 0.01) { hand = null; aim(); return true; }
    // The server has refused the move, or nobody answers
    if (hand.since && showClock.now() - hand.since > (state?.canPlace ? 350 : 6000)) letGo();
    return true;
  }
  /** The man goes back to where it stood. */
  function letGo() { if (!hand) return; hand.home = true; hand.since = null; hand.over = null; hand.goal = point(hand.from, state?.selected === hand.from ? selectTiming.height * cell : 0); aim(); }

  function draw(now: number) {
    if (!state) return;
    const { board, strong } = state, seconds = now / 1000 % 600, much = (key: string) => fades.get(key)?.now ?? 0;
    men.clear(); extra.length = 0;
    board.forEach((code, i) => { if (code) men.set(i, fresh(i, code)); });
    signs.begin(); fx.sheets.begin(seconds); fx.strips.begin(stage.camera().position, seconds);
    wood.uniforms.warm.value = much("warm");
    // First what lies lowest: where the last move came from and went to
    for (const [key, { now: seen }] of fades) {
      const [kind, at] = key.split(" "), i = Number(at), soft = smooth(seen);
      if (kind === "last") { signs.draw("fill", point(i, 0.009), cell * 0.5, 0xe2a940, soft * 0.5); if (strong) signs.draw("frame", point(i, 0.0095), cell * 0.5, 0x8a5a10, soft * 0.9, 0.03); }
      else if (kind === "from") { signs.draw("fill", point(i, 0.009), cell * 0.5, 0xe2b45c, soft * 0.3); if (strong) signs.draw("corners", point(i, 0.0095), cell * 0.5, 0x8a5a10, soft); }
      else if (kind === "lift") {
        signs.draw("frame", point(i, 0.012), cell * 0.5, GOLD, soft * 0.95, 0.032);
        const man = men.get(i);
        if (man) { man.at.y += soft * selectTiming.height * cell; man.scale = 1 + (selectTiming.scale - 1) * soft; man.rim = 0.2 * soft; }
      } else if (kind === "free") { const grown = 0.7 + 0.3 * easeOut(seen); signs.draw("dot", point(i, 0.011), cell * (strong ? 0.2 : 0.165) * grown, strong ? 0x14110d : 0x33220f, seen * (strong ? 0.95 : 0.78), strong ? 1 : 0.5); }
      else if (kind === "prey") signs.draw("ring", point(i, 0.011), cell * 0.5 * (1.08 - 0.08 * easeOut(seen)), strong ? 0xe0381c : (i % 8 + (i >> 3)) % 2 ? 0xd2703a : 0xa8482a, seen * 0.95, strong ? 0.075 : 0.05, 1);
      else if (kind === "point") signs.draw("frame", point(i, 0.013), cell * 0.5, 0xfff0cf, soft * (hints().includes(i) ? 0.85 : 0.4), 0.018);
      else if (kind === "cursor") signs.draw("corners", point(i, 0.014), cell * 0.5, 0xffffff, 1);
      else if (kind === "check") { const warn = soft * shows.warned(); signs.draw("fill", point(i, 0.01), cell * 0.5, CRIMSON, warn * 0.42); signs.draw("alarm", point(i, 0.012), cell * 0.66, CRIMSON, warn * 0.92, 0.72); if (strong) signs.draw("corners", point(i, 0.013), cell * 0.5, 0xffffff, warn); const man = men.get(i); if (man) { man.rim = Math.max(man.rim, 0.24 * warn); man.red = 1; } }
      else if (kind === "told" && state.check && !shows.busy) explain(state, soft);
    }
    if (hand) {
      // A faint picture of it stays where it was taken up
      const man = men.get(hand.from);
      if (man) { const ghost = { ...fresh(hand.from, man.code), seen: 0.3 }; if (!hand.home) extra.push(ghost); man.at.copy(hand.at); man.scale = selectTiming.scale; man.rim = 0.2; }
    }
    shows.draw(now);
    order.forEach((codes, player) => codes.forEach((code, k) => {
      const newest = k === codes.length - 1, key = `tray ${player} ${k} ${code}`, seen = fades.get(key)?.now ?? 1;
      if (newest && !shows.laid() && fades.has(key)) return;
      extra.push({ ...fresh(0, code), luck: 90 + player * 20 + k, at: beside(player, k).setY(-THICK + (1 - smooth(seen)) * 0.3), scale: SMALL, seen: seen < 1 ? Math.max(0.005, smooth(seen) * 0.99) : 1 });
    }));
    signs.end(); fx.sheets.end(); fx.strips.end();
    const all = [...men.values(), ...extra], standing: { x: number; z: number; foot: number; there: number }[] = [], moving: { x: number; z: number; foot: number; high: number }[] = [];
    figures.lay(all);
    for (const { code, at, scale, seen, gone } of all) {
      if (at.y < -0.1) continue;
      const x = at.x / cell, z = at.z / cell, foot = figures.foot(code) / cell * scale, there = seen * (1 - gone);
      if (at.y < 0.004 && Math.abs(x - Math.round(x - 0.5) - 0.5) < 0.01 && Math.abs(z - Math.round(z - 0.5) - 0.5) < 0.01) standing.push({ x: Math.round(x - 0.5) + 0.5, z: Math.round(z - 0.5) + 0.5, foot, there });
      else if (there > 0.25) moving.push({ x, z, foot, high: Math.max(0, at.y / cell) });
    }
    wood.shade(standing, moving);
    dirty = false;
  }
  /** After a mate that was watched to its end, the board tells why there was no way out. */
  function explain({ check, escapes, board }: ChessState, much: number) {
    for (const at of check!.attackers) { if (kindOf(board[at]) === "n") { signs.draw("alarm", point(at, 0.015), cell * 0.62, CRIMSON, 0.7 * much, 0.78); signs.beam(point(at, 0.016), point(check!.king, 0.016), cell * 0.03, CRIMSON, 0.5 * much, 1.1); } else signs.beam(point(at, 0.016), point(check!.king, 0.016), cell * 0.06, CRIMSON, 0.75 * much, 1.1); }
    signs.draw("alarm", point(check!.king, 0.015), cell * 0.66, CRIMSON, 0.9 * much, 0.72);
    for (const { at, by } of escapes) { signs.draw("cross", point(at, 0.02), cell * 0.19, 0xc8452c, 0.9 * much); if (by.length) signs.beam(point(by[0], 0.014), point(at, 0.014), cell * 0.022, 0xa85a3c, 0.4 * much, 1.1); }
  }

  const away = new THREE.Vector3(), near = new THREE.Vector3();
  /** The man under the pointer. Men are slim and tall, so each is looked for along its height; what stands nearer to the eye comes first. */
  function manAt(ray: THREE.Raycaster) {
    let best: number | null = null, least = Infinity;
    state?.board.forEach((code, i) => {
      if (!code) return;
      const foot = point(i, 0.04), high = figures.height(code), distance = ray.ray.distanceSqToSegment(foot, foot.clone().setY(high * 0.92), away, near), wide = figures.foot(code) * (1 - 0.42 * clamp(near.y / high, 0, 1));
      if (distance < wide * wide) { const far = away.distanceToSquared(ray.ray.origin); if (far < least) { least = far; best = i; } }
    });
    return best;
  }
  const pick: TableScene<ChessState>["pick"] = ({ ray, at }) => {
    const hit = at(0), square = hit && nearest(hit), man = manAt(ray), open = hints();
    // A square that can be reached is never hidden by a man that stands before it, unless that one is pointed at near its foot
    if (square !== null && square !== man && open.includes(square) && (man === null || !open.includes(man))) return square;
    return man ?? square;
  };

  return {
    frame: { across, deep: across, tall: tallest, thick: THICK, tilt: 0.5 },
    aside: { reach: 0.76 + cell * 1.38 },
    update(next) {
      const before = state;
      state = next;
      if (!next.canPlace) focus.cursor = null;
      if (before && before.moves !== next.moves) focus.hover = null;
      fx.amount(next.particles ? 1 : 0);
      if (before && next.canPlace && next.selected !== before.selected && next.moves === before.moves) { if (next.selected !== null) sound.select(kindOf(next.board[next.selected])); else if (before.selected !== null) sound.deselect(); }
      // A man that was let go stays over its square until the server has answered
      if (hand?.since && next.canPlace && before && !before.canPlace && before.moves === next.moves) letGo();
      if (hand && !hand.since && !next.canPlace) letGo();
      shows.change(before, next, still());
      if (hand && before && before.moves !== next.moves) hand = null;
      const taken = takenPieces(next.board, "chess"), old = order;
      order = [keepOrder(order[0], taken[0]), keepOrder(order[1], taken[1])];
      for (const key of [...fades.keys()]) if (key.startsWith("tray ")) fades.delete(key);
      if (before && !still() && !document.hidden) order.forEach((codes, player) => { if (codes.length === old[player].length + 1) fades.set(`tray ${player} ${codes.length - 1} ${codes.at(-1)}`, { now: 0, goal: 1, ms: 240 }); });
      aim();
      // What was so when the table was laid is there at once
      if (!before) for (const fade of fades.values()) fade.now = fade.goal;
    },
    step(now) {
      const passed = clock ? now - clock : 16;
      clock = now;
      if (passed > 600) shows.skip();
      const showing = shows.step(now), laid = shows.laid(), trays = [...fades].filter(([key]) => key.startsWith("tray ") && !laid);
      for (const [, fade] of trays) fade.now = 0;
      const fading = fadeOn(Math.min(60, passed)), flying = fx.step(Math.min(0.04, passed / 1000)), held = follow(Math.min(60, passed));
      if (!laid) for (const [, fade] of trays) fade.now = 0;
      const going = fading || flying || showing || held || trays.length > 0;
      if (going || dirty) draw(now);
      if (!going) { clock = 0; return false; }
      dirty = true;
      return true;
    },
    settle() {},
    refocus: aim,
    active: () => !!state?.canPlace,
    pick,
    walk(from, x, z) {
      if (from === null) return shown(35);
      const i = shown(from);
      return shown(clamp(Math.floor(i / 8) + z, 0, 7) * 8 + clamp(i % 8 + x, 0, 7));
    },
    carry: {
      grab({ ray }) { const at = manAt(ray); return state?.canPlace && at !== null && state.ways[at]?.length ? at : null; },
      start(from) { const on = state?.selected !== from; hand = { from, at: point(from, on ? 0 : selectTiming.height * cell), goal: point(from, 0.34 * cell), over: null, since: null, home: false }; invalidate(); return on; },
      move({ at }) {
        if (!hand || hand.since) return;
        const hit = at(0.3 * cell);
        if (!hit) return;
        const edge = across / 2 + 0.3; hand.goal.set(clamp(hit.x, -edge, edge), 0.34 * cell, clamp(hit.z, -edge, edge));
        const over = nearest(hand.goal), open = state?.ways[hand.from] ?? [], now = over !== null && open.includes(over) ? over : null;
        // A square that may be reached draws it in a little
        if (now !== null) hand.goal.lerp(point(now, 0.34 * cell), 0.35);
        if (now !== hand.over) { hand.over = now; aim(); }
      },
      drop(let_) {
        if (!hand) return null;
        const to = let_ ? hand.over : null, code = state?.board[hand.from] ?? "";
        if (to === null || (code in PROMOTE && Math.floor(to / 8) === PROMOTE[code as keyof typeof PROMOTE])) { letGo(); return to; }
        hand.goal = point(to, 0.2 * cell); hand.since = showClock.now(); hand.over = null;
        aim();
        return to;
      },
    },
    dispose() { wood.dispose(); figures.dispose(); signs.dispose(); fx.dispose(); },
  };
}
