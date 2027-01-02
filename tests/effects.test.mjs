import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import * as react from "react";
import ts from "typescript";

const root = new URL("../", import.meta.url), cache = new Map();
/** Loads a module of the app with everything that it imports from the app. */
function load(name) {
  if (name === "react") return react;
  if (!name.startsWith("@/")) return {};
  if (cache.has(name)) return cache.get(name);
  const exports = {}, path = name.slice(2), file = [".ts", ".tsx"].map((end) => new URL(path + end, root)).find((url) => existsSync(url));
  cache.set(name, exports);
  if (!file) return exports;
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8").replaceAll("import.meta.url", "undefined"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } });
  new Function("exports", "require", outputText)(exports, load);
  return exports;
}
const types = load("@/features/perabel/shared/types"), { findThreat } = load("@/features/perabel/games/board/threats");
const games = ["gomoku", "go", "janggi", "chess", "othello", "quoridor", "yutnori", "skullking", "tichu", "mighty", "yacht", "mahjong"];
const players = (many) => ["me", ...Array.from({ length: many - 1 }, (_, i) => `show:${i + 1}`)];
const play = (effect) => effect.shots({ id: "show-1", now: 1_000_000, players: players(effect.players) });

for (const type of games) test(`${type} has shows that its screen can play`, () => {
  const { effects } = load(`@/features/perabel/games/${type}/${type}-effects`);
  assert.ok(effects.length >= 3);
  assert.equal(new Set(effects.map(({ name }) => name)).size, effects.length, "every show has a name of its own");
  for (const effect of effects) {
    const shots = play(effect);
    assert.ok(shots.length >= 2, effect.name);
    for (const { wait, game } of shots) {
      const valid = type === "gomoku" ? types.isGomokuView(game) : "view" in game ? types.isTableGameView(game) : types.isBoardView(game);
      assert.ok(valid, `${effect.name}: not a state of the server`);
      assert.ok(wait >= 0 && Number.isFinite(wait), effect.name);
      assert.equal(game.players.length, effect.players, effect.name);
      if (game.hand?.cards) assert.equal(new Set(game.hand.cards).size, game.hand.cards.length, `${effect.name}: a card twice in the hand`);
      assert.ok((game.turnIds ?? [game.turnId]).every((id) => !id || game.players.includes(id)), effect.name);
      if (Array.isArray(game.board) && game.width) assert.equal(game.board.length, game.width * game.height, effect.name);
    }
    assert.ok(shots.slice(0, -1).every(({ wait }) => wait > 0), `${effect.name}: a state is skipped`);
  }
});

test("the shows of chess and janggi really hold the check or the mate that they are named after", () => {
  const last = (type, name) => play(load(`@/features/perabel/games/${type}/${type}-effects`).effects.find((effect) => effect.name.includes(name))).at(-1).game;
  assert.ok(findThreat(last("chess", "체크메이트")));
  assert.ok(findThreat(last("janggi", "장군")));
});

test("a choice before the match never shuts the viewer in: it is not what the list opens on, and it always ends", () => {
  const { opening } = load("@/features/perabel/effects/effects-stage");
  for (const type of games) {
    const { effects } = load(`@/features/perabel/games/${type}/${type}-effects`);
    assert.notEqual(opening(effects, "me")[0].game.phase, "setup", type);
    for (const effect of effects) assert.notEqual(play(effect).at(-1).game.phase, "setup", `${type}: ${effect.name}`);
  }
  // Confirming goes on with what was chosen, and only once.
  const effect = load("@/features/perabel/games/janggi/janggi-effects").effects.find(({ name }) => name === "마·상 선택"), shown = play(effect)[0].game;
  const back = [[0, "RENA.ANER"], [1, "RNEA.ANER"], [2, "RENA.AENR"], [3, "RNEA.AENR"]];
  for (const [formation, rank] of back) {
    const shots = effect.answer(shown, { action: "setup", formation });
    assert.equal(shots.at(-1).game.phase, "playing");
    assert.equal(shots.at(-1).game.board.slice(81).map((piece) => piece || ".").join(""), rank);
    assert.equal(effect.answer(shots[0].game, { action: "setup", formation }), null);
  }
  assert.equal(effect.answer(shown, { action: "undoRequest" }), null);
});

test("the stage sends nothing to the server and leaving it only ends the show", async () => {
  const { stageClient, stageRoom } = load("@/features/perabel/effects/effects-stage");
  let rested = 0;
  const sent = () => { throw new Error("sent to the server"); };
  const snapshot = { room: null }, client = stageClient({ tableMove: sent, gomokuMove: sent, returnToRoom: sent, stopGame: sent, getSnapshot: sent, subscribe: sent }, snapshot, () => { rested++; });
  await client.tableMove(); await client.gomokuMove();
  assert.equal(client.getSnapshot(), snapshot);
  client.subscribe(() => {})();
  await client.returnToRoom(); await client.stopGame();
  assert.equal(rested, 2);

  const real = Object.freeze({ gameType: "skullking", players: ["a", "me"], hostId: "a", tableGame: { id: "real" }, memberProfiles: { a: { name: "다른 사람" }, me: { name: "나" } }, chat: [1] });
  const game = play(load("@/features/perabel/games/skullking/skullking-effects").effects[0])[0].game, room = stageRoom(real, game, "me");
  assert.equal(room.tableGame, game);
  assert.equal(room.memberProfiles.me.name, "나");
  assert.equal(room.memberProfiles.a, undefined);
});

test("every show of Petris ends in what it is named after", () => {
  const { blockEffects, press } = load("@/features/perabel/solo/blocks/block-effects"), { COLUMNS, ROWS } = load("@/features/perabel/solo/blocks/block-engine");
  const run = (name) => { const effect = blockEffects.find((one) => one.name.includes(name)), start = effect.start(); return [start, effect.steps.reduce(press, start)]; };
  for (const effect of blockEffects) {
    let state = effect.start();
    assert.equal(state.board.length, COLUMNS * ROWS, effect.name);
    for (const step of effect.steps) { const next = press(state, step); assert.notEqual(next, state, `${effect.name}: ${step[0]} does nothing`); state = next; }
  }
  for (const [name, lines] of [["한 줄", 1], ["두 줄", 2], ["세 줄", 3], ["네 줄", 4], ["T스핀", 2], ["콤보", 8], ["연속 기술", 8]]) {
    const [before, after] = run(name);
    assert.equal(after.lines - before.lines, lines, name);
  }
  assert.ok(run("퍼펙트")[1].board.every((cell) => !cell));
  assert.ok(run("게임 종료")[1].over);
  assert.ok(run("목표 달성")[1].over);
});
