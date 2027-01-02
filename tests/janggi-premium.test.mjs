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
const base = "@/features/perabel/games/janggi/", config = load(`${base}janggi-config`), state = load(`${base}janggi-state`), { janggiReach } = load(`${base}janggi-moves`), { findThreat } = load("@/features/perabel/games/board/threats");
const { effects, tools } = load(`${base}janggi-effects`), { SOUNDS } = load(`${base}sound/sound-map`), { settingsFrom, DEFAULTS } = load(`${base}janggi-settings`);
const cast = { id: "show", now: 1_000_000, players: ["me", "you"] }, at = (x, y) => y * 9 + x;
const empty = () => Array(90).fill(""), told = (board, trail = [], run = "a") => ({ run, board, trail, count: trail.length });

test("a move, its capture and its return are told apart from everything else", () => {
  const before = empty(); before[at(0, 8)] = "R"; before[at(0, 3)] = "p";
  const after = [...before]; after[at(0, 8)] = ""; after[at(0, 3)] = "R";
  const ply = { from: at(0, 8), to: at(0, 3) }, a = told(before), b = told(after, [ply]);
  assert.deepEqual(state.whatHappened(a, b), { kind: "played", steps: [{ ...ply, code: "R", taken: "p" }] });
  assert.deepEqual(state.whatHappened(b, a), { kind: "undone", steps: [{ ...ply, code: "R", taken: "p" }] });
  assert.equal(state.whatHappened(b, { ...b }).kind, "same");
  // Another match, several moves at once after a broken connection, or a board that does not follow: nothing is played again.
  assert.equal(state.whatHappened(a, { ...b, run: "b" }).kind, "other");
  assert.equal(state.whatHappened(a, { ...b, count: 3 }).kind, "other");
  assert.equal(state.whatHappened(a, { ...b, board: empty() }).kind, "other");
});
test("the end of a match is read from what the server decided", () => {
  const end = (winnerId, result, phase = "finished") => state.janggiEnding({ phase, winnerId, result });
  assert.equal(end("a", "외통 · 승리"), "mate"); assert.equal(end("a", "기권 · 상대 승리"), "resign"); assert.equal(end("a", "시간 초과 · 상대 승리"), "timeout");
  assert.equal(end(null, "합의 무승부"), "draw"); assert.equal(end("a", "외통 · 승리", "playing"), null);
});
test("a horse and an elephant bend on the way, and a cannon knows what it jumps over", () => {
  assert.deepEqual(state.wayOf("N", at(1, 9), at(2, 7)), [[1, 9], [1, 8], [2, 7]]);
  assert.deepEqual(state.wayOf("e", at(1, 0), at(4, 2)), [[1, 0], [2, 0], [4, 2]]);
  const board = empty(); board[at(1, 7)] = "C"; board[at(4, 7)] = "P";
  assert.equal(state.screenOf(board, "C", at(1, 7), at(7, 7)), at(4, 7)); assert.equal(state.screenOf(board, "R", at(1, 7), at(3, 7)), null);
  // Along the diagonal of a palace.
  const palace = empty(); palace[at(4, 8)] = "K"; assert.equal(state.screenOf(palace, "C", at(3, 7), at(5, 9)), at(4, 8));
});
test("no movement takes longer than it may, however far it goes", () => {
  const limits = { r: [300, 450, 700], c: [400, 550, 850], n: [320, 450, 650], e: [380, 520, 750], a: [220, 320, 500], p: [220, 320, 500], k: [400, 600, 800] };
  for (const [kind, [least, most, take]] of Object.entries(limits)) {
    for (const cells of [1, 3, 9]) { const long = config.timeFor(kind, cells, false); assert.ok(long >= least && long <= most, `${kind} ${cells}: ${long}`); }
    assert.ok(config.timeFor(kind, 9, true) + config.feels[kind].stop <= take, `${kind} takes`);
    assert.ok(config.feels[kind].stop >= 30 && config.feels[kind].stop <= 50, `${kind} holds its breath`);
  }
  assert.ok(config.checkTiming.end <= 1400); assert.ok(config.mateTiming.end <= 4500 && config.mateTiming.result < config.mateTiming.end);
});
test("the shows for the administrator cover every piece and only play what the rules allow", () => {
  const moved = new Set(), took = new Set();
  for (const effect of effects) {
    const games = effect.shots(cast).map(({ game }) => game);
    games.slice(1).forEach((game, k) => {
      const before = games[k];
      if (game.moves.length !== before.moves.length + 1) return;
      const { from, to } = game.moves.at(-1), code = before.board[from];
      assert.ok(janggiReach(before.board, from).includes(to), `${effect.name}: ${code} ${from} ${to}`);
      (before.board[to] ? took : moved).add(code.toLowerCase());
      if (effect.name.startsWith("외통")) assert.ok(findThreat(game)?.mate, effect.name);
    });
  }
  for (const all of [moved, took]) assert.deepEqual([...all].sort(), ["a", "c", "e", "k", "n", "p", "r"]);
  for (const name of ["궁 이동", "공격 기물 포획", "길 막기"]) { const game = effects.find((effect) => effect.name === `멍군: ${name}`).shots(cast).at(-1).game; assert.equal(findThreat(game), null, name); }
  for (const name of ["장군", "멍군 장군", "기권", "시간 초과", "무승부", "이동 무르기", "포획 무르기", "마·상 선택"]) assert.ok(effects.some((effect) => effect.name === name), name);
});
test("what was saved on this device is made whole", () => {
  assert.deepEqual(settingsFrom(null), DEFAULTS);
  assert.deepEqual(settingsFrom({ music: 250, air: 0, shows: "loud", shake: "yes", fast: true }), { ...DEFAULTS, air: 0, fast: true });
});
test("every sound has enough variants inside its file, and none of the files is heavy", () => {
  const many = { pick: 3, check: 2, win: 2, free: 2 };
  for (const [name, spans] of Object.entries(SOUNDS)) {
    const least = many[name] ?? (name.startsWith("land") ? 4 : name.startsWith("hit") ? 4 : 1);
    assert.ok(Object.values(spans).flat().length >= least, name);
  }
  assert.ok(tools.sounds.length === Object.keys(SOUNDS).length && tools.sounds.every(({ name }) => name && !name.includes("undefined")));
  for (const file of ["sounds", "music", "air"]) assert.ok(statSync(new URL(`public/audio/janggi/${file}.mp3`, root)).size < 1.6e6, file);
  assert.ok(existsSync(new URL("public/audio/janggi/CREDITS.md", root)));
});
