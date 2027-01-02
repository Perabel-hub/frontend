import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import * as react from "react";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
/** Loads a module of the app with everything that it imports from the app. */
function load(name) {
  if (name === "react") return react;
  if (!name.startsWith("@/")) return {};
  if (cache.has(name)) return cache.get(name);
  const exports = {}, file = [".ts", ".tsx"].map((end) => new URL(name.slice(2) + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  if (file) new Function("exports", "require", ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText)(exports, load);
  return exports;
}
const base = "@/features/perabel/games/quoridor/", config = load(`${base}quoridor-config`), state = load(`${base}quoridor-state`), { quoridorLayout } = load(`${base}scene/quoridor-layout`), motion = load(`${base}scene/quoridor-motion`);
const { effects, tools } = load(`${base}quoridor-effects`), { SOUNDS, PLACE_LEAD } = load(`${base}sound/sound-map`), { settingsFrom, DEFAULTS } = load(`${base}quoridor-settings`);
const at = (x, y) => y * 9 + x, goals = { 2: ["top", "bottom"], 4: ["top", "right", "bottom", "left"] };
const board = (cells, walls = [], last = null, run = "a") => ({ run, pawns: cells.map((cell, i) => ({ cell, goal: goals[cells.length][i] })), walls, last });
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, `${message ?? ""} ${a} ${b}`);

test("a step, a jump and a way round another pawn are told apart", () => {
  const go = (from, to, other, walls = []) => state.whatHappened(board([from, other], walls), board([to, other], walls, { seat: 0, from }), 9);
  assert.deepEqual(go(at(4, 5), at(4, 4), at(4, 0)).move, { seat: 0, from: at(4, 5), to: at(4, 4), way: "step", over: null });
  const jump = go(at(4, 5), at(4, 3), at(4, 4)); assert.equal(jump.event, "PAWN_JUMP"); assert.equal(jump.move.over, at(4, 4));
  const wall = { x: 4, y: 3, dir: "h", seat: 1 }, round = go(at(4, 5), at(5, 4), at(4, 4), [wall]);
  assert.equal(round.event, "PAWN_DIAGONAL"); assert.equal(round.move.over, at(4, 4));
});
test("walls, what is taken back and everything that cannot be one action", () => {
  const wall = { x: 2, y: 2, dir: "h", seat: 0 }, two = { x: 5, y: 5, dir: "v", seat: 1 }, cells = [at(4, 5), at(4, 3)], a = board(cells), b = board(cells, [wall], { seat: 0, wall });
  assert.deepEqual(state.whatHappened(a, b, 9), { kind: "wall", event: "WALL_PLACE", wall, at: 0 });
  assert.equal(state.whatHappened(b, a, 9).kind, "undoWall");
  assert.equal(state.whatHappened(b, { ...b, walls: [{ ...wall }] }, 9).kind, "same");
  const moved = board([at(4, 4), at(4, 3)], [], { seat: 0, from: at(4, 5) }); assert.equal(state.whatHappened(moved, a, 9).kind, "undoMove");
  // After a broken connection several things come at once, and another match is another match: nothing is played again.
  assert.equal(state.whatHappened(a, board(cells, [wall, two]), 9).kind, "other");
  assert.equal(state.whatHappened(a, board([at(4, 4), at(4, 3)], [wall], { seat: 0, wall }), 9).kind, "other");
  assert.equal(state.whatHappened(a, { ...b, run: "b" }, 9).kind, "other");
  assert.equal(state.whatHappened(b, board(cells, [two]), 9).kind, "other");
});
test("only who stands on the goal line is shown arriving", () => {
  const end = (cells, winner, absent = [], result = "") => state.endingOf({ phase: "finished", players: ["a", "b"], winnerIds: [winner], absent, result }, board(cells).pawns, 9);
  assert.deepEqual(end([at(3, 0), at(4, 3)], "a"), { winner: 0, kind: "arrive" });
  assert.equal(end([at(3, 4), at(4, 3)], "b", ["a"]).kind, "resign"); assert.equal(end([at(3, 4), at(4, 3)], "b", [], "시간 초과 · 상대 승리").kind, "timeout");
  assert.equal(state.endingOf({ phase: "playing", players: ["a"], winnerIds: [], absent: [], result: "" }, [], 9), null);
});
test("the goal only lights up when everybody can see that the next step reaches it", () => {
  const see = (cells, walls = []) => state.nextToGoal(board(cells, walls), 0, 9);
  assert.ok(see([at(4, 1), at(4, 8)])); assert.ok(!see([at(4, 2), at(4, 8)])); assert.ok(!see([at(4, 1), at(4, 0)]));
  assert.ok(!see([at(4, 1), at(4, 8)], [{ x: 3, y: 0, dir: "h", seat: 1 }])); assert.ok(see([at(4, 1), at(4, 8)], [{ x: 5, y: 0, dir: "h", seat: 1 }]));
});
test("a wall turns the way it fits, and a press is read as what was meant", () => {
  assert.deepEqual(state.fitting(["h1-2", "v1-2"], 1, 2, "v"), { dir: "v", turns: true }); assert.deepEqual(state.fitting(["h1-2"], 1, 2, "v"), { dir: "h", turns: false }); assert.equal(state.fitting([], 1, 2, "h"), null);
  assert.deepEqual(state.readPick(state.crossing(7, 3)), { cross: { x: 7, y: 3 } }); assert.deepEqual(state.readPick(80), { cell: 80 }); assert.deepEqual(state.readPick(state.RACK), { rack: true });
});
test("no show takes longer than it may", () => {
  const { step, jump, diagonal } = config.moveTiming, inside = (ms, least, most) => assert.ok(ms >= least && ms <= most, `${ms}`);
  inside(step.rest, 280, 360); inside(jump.rest, 430, 550); inside(diagonal.rest, 350, 460); inside(step.high, 0.15, 0.25);
  inside(config.previewTiming.turn, 160, 230); inside(config.undoTiming.pawn, 250, 400); inside(config.undoTiming.wall, 250, 400); inside(config.winTiming.plate, 1900, 3200); inside(config.winTiming.apart, 50, 80); inside(config.turnTiming.breath, 2500, 3000);
  for (const far of [0, 4, 8, 14]) inside(motion.wallMoments({ x: 0, z: 0 }, { x: far, z: 0 }).settle, 450, 600);
  assert.ok(config.openTiming.end <= 1600);
});
test("every wall has a slot of its own, and flies from its owner's rail", () => {
  for (const total of [12, 20, 24]) for (const size of [7, 9, 11]) for (const count of [2, 4]) for (let home = 0; home < count; home++) {
    const each = total / count, layout = quoridorLayout(size, goals[count], Array(count).fill(each), home), name = `${size} ${count} ${home}`;
    assert.equal(layout.total, total);
    for (const rail of layout.rails) {
      assert.equal(rail.slots.length, each);
      const plateEnd = rail.plate.x + rail.plate.w / 2, half = layout.wall.long * rail.scale / 2;
      for (const slot of rail.slots) { assert.ok(slot.x - half >= plateEnd - 1e-6, `${name}: a wall lies on a plate`); assert.ok(slot.x + half <= rail.x + rail.w / 2 + 1e-6, `${name}: a wall sticks out`); assert.ok(Math.abs(slot.z - rail.z) < rail.d / 2, name); }
    }
    for (const a of layout.rails) for (const b of layout.rails) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2, `${name}: rails overlap`);
    assert.ok(layout.rails[home].near, `${name}: the viewer sits in front`);
    const ids = layout.built([{ x: 0, y: 0, dir: "h", seat: 1 }, { x: 3, y: 0, dir: "h", seat: 0 }, { x: 0, y: 3, dir: "h", seat: 1 }]);
    assert.equal(new Set(ids).size, 3); assert.deepEqual(ids.map((id) => layout.ownerOf(id).seat), [1, 0, 1]);
    // What the player touches is what the server counts, however the board is turned.
    for (const index of [0, size + 2, size * size - 1]) { const { x, z } = layout.at(index); assert.equal(layout.cellAt(x, z).index, index, name); }
    const spot = layout.cross(2, 1), first = layout.crossingsAt(spot.x + 0.05, spot.z - 0.05)[0]; assert.deepEqual([first.x, first.y], [2, 1], name);
    const ahead = layout.side(goals[count][home]); assert.ok(Math.abs(ahead.z + 1) < 1e-6 && Math.abs(ahead.x) < 1e-6, `${name}: one's own goal lies ahead`);
  }
});
test("a pawn and a wall arrive exactly where they belong, and never sink into the board", () => {
  const pose = motion.rest(0, 0, 0), from = { x: 0, z: 0 };
  for (const [way, to, over] of [["step", { x: 1, z: 0 }, null], ["jump", { x: 0, z: -2 }, { x: 0, z: -1 }], ["diagonal", { x: 1, z: -1 }, { x: 0, z: -1 }]]) {
    let top = 0;
    for (let t = 0; t <= 600; t += 5) { motion.pawnFlight(pose, way, from, to, over, 1, t); assert.ok(pose.y >= -1e-9, `${way} ${t}`); top = Math.max(top, pose.y); if (way === "diagonal") assert.ok(Math.hypot(pose.x - over.x, pose.z - over.z) > 0.55 || pose.y > 0.2, `${way} ${t} touches the other pawn`); }
    near(pose.x, to.x, way); near(pose.z, to.z, way); near(pose.y, 0, way); near(pose.leanX, 0, way); near(pose.leanZ, 0, way); assert.ok(way !== "jump" || top > 1);
  }
  const slot = motion.rest(3, 1, 6, 0, 0.7), groove = motion.rest(-2, 0, -1, Math.PI / 2), moments = motion.wallMoments(slot, groove);
  motion.wallFlight(pose, slot, groove, 0, moments); near(pose.x, 3); near(pose.z, 6); near(pose.scale, 0.7);
  motion.wallFlight(pose, slot, groove, moments.settle, moments); near(pose.x, -2); near(pose.y, 0); near(pose.z, -1); near(pose.scale, 1); near(Math.abs(Math.sin(pose.yaw)), 1);
  motion.wallReturn(pose, groove, slot, 400); near(pose.x, 3); near(pose.y, 1); near(pose.scale, 0.7);
});
test("the shows for the administrator begin and go on as real matches do", () => {
  const cast = { id: "show", now: 1_000_000, players: ["me", "b", "c", "d"] }, seen = new Set(), names = new Set(), watched = ["벽 설치 무르기", "이동 무르기"];
  assert.ok(effects.length >= 30);
  for (const effect of effects) {
    assert.ok(!names.has(effect.name), effect.name); names.add(effect.name);
    const games = effect.shots(cast).map(({ game }) => game);
    games.forEach((game, k) => {
      const { size, pawns, walls, left } = game.view, total = 20; assert.equal(walls.length + left.reduce((a, b) => a + b, 0) <= total, true, effect.name);
      assert.equal(new Set(pawns.map(({ cell }) => cell)).size, pawns.length, `${effect.name}: two pawns on one cell`); assert.ok(pawns.every(({ cell }) => cell >= 0 && cell < size * size));
      if (!k) return;
      const what = state.whatHappened({ run: "a", ...games[k - 1].view }, { run: "a", ...game.view }, size); seen.add(what.event ?? what.kind);
      if (what.move && what.move.way === "step") assert.ok(!state.blocked(walls, what.move.from, what.move.to, size), `${effect.name}: through a wall`);
      if (what.move && what.move.way !== "step") assert.notEqual(what.move.over, null, `${effect.name}: nobody was jumped over`);
      if (what.kind.startsWith("undo")) assert.ok(watched.includes(effect.name), effect.name);
    });
  }
  for (const event of ["PAWN_MOVE", "PAWN_JUMP", "PAWN_DIAGONAL", "WALL_PLACE", "UNDO"]) assert.ok(seen.has(event), event);
});
test("what was saved on this device is made whole", () => {
  assert.deepEqual(settingsFrom(null), DEFAULTS); assert.deepEqual(settingsFrom({ hands: 300, air: 0, shows: "loud" }), { ...DEFAULTS, air: 0 });
});
test("every sound has enough variants inside its file, and none of the files is heavy", () => {
  const many = { step: 6, place: 5, land: 4, turn: 4, tap: 4 };
  let last = 0;
  for (const [name, spans] of Object.entries(SOUNDS)) { assert.ok(spans.length >= (many[name] ?? 2), name); for (const [from, long] of spans) { assert.ok(from >= last, name); last = from + long; } }
  assert.ok(PLACE_LEAD > 0.03 && PLACE_LEAD < 0.15);
  assert.ok(tools.sounds.length === Object.keys(SOUNDS).length && tools.sounds.every(({ name }) => name && !name.includes("undefined")));
  for (const file of ["sounds", "air"]) assert.ok(statSync(new URL(`public/audio/quoridor/${file}.mp3`, root)).size < 1.2e6, file);
  assert.ok(existsSync(new URL("public/audio/quoridor/CREDITS.md", root)));
});
