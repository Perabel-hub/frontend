import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
function load(file, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, Error, setTimeout, clearTimeout, ...globals, require: name => dependencies[name] });
  return exports;
}
const types = load("../features/perabel/shared/types.ts");
const timers = new Map(); let timerId = 0;
const { createRoleMoveController, projectRoleMove } = load("../features/perabel/room/role-move.ts", { "@/features/perabel/shared/types": types }, {
  setTimeout: callback => { timers.set(++timerId, callback); return timerId; }, clearTimeout: id => timers.delete(id),
});
const room = (extra = {}) => ({ roomCode: "ABC123", hostId: "a", status: "watting", players: ["a", "b"], spectatorIds: ["c"], ...extra });
const moved = () => room({ players: ["a"], spectatorIds: ["c", "b"] });
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
const plain = value => JSON.parse(JSON.stringify(value));

test("the destination is visible before sending, and an early acknowledgment never snaps back", async () => {
  const state = createRoleMoveController(); const ack = deferred(); const original = room();
  state.move(original, "b", "spectator", () => {
    assert.deepEqual(plain(projectRoleMove(original, state.getSnapshot().move).players), ["a"]);
    return ack.promise;
  });
  assert.equal(state.move(original, "a", "spectator", async () => {}), false);
  ack.resolve(); await tick();
  assert.ok(state.getSnapshot().move);
  assert.deepEqual(plain(projectRoleMove(original, state.getSnapshot().move).spectatorIds), ["c", "b"]);
  state.sync(moved(), true);
  assert.equal(state.getSnapshot().move, null);
  assert.equal(state.getSnapshot().notice, "관전으로 이동");
});

test("a broadcast before its acknowledgment keeps one card and finalizes after acknowledgment", async () => {
  const state = createRoleMoveController(); const ack = deferred();
  state.move(room(), "b", "spectator", () => ack.promise);
  state.sync(moved(), true);
  assert.strictEqual(projectRoleMove(moved(), state.getSnapshot().move).spectatorIds.length, 2);
  assert.ok(state.getSnapshot().move);
  ack.resolve(); await tick();
  assert.equal(state.getSnapshot().move, null);
});

test("rejection rolls back just the moved card and preserves concurrent room changes", async () => {
  const state = createRoleMoveController(); const ack = deferred();
  const original = room();
  state.move(original, "b", "spectator", () => ack.promise);
  const updated = room({ players: ["a", "b", "d"], name: "updated" });
  state.sync(updated, true);
  assert.deepEqual(plain(projectRoleMove(updated, state.getSnapshot().move).players), ["a", "d"]);
  ack.reject(new Error("정원 초과")); await tick();
  assert.strictEqual(projectRoleMove(updated, state.getSnapshot().move), updated);
  assert.equal(state.getSnapshot().notice, "정원 초과");
  assert.deepEqual(original.players, ["a", "b"]);
});

test("an authoritative move is retained even if its acknowledgment is lost", async () => {
  const state = createRoleMoveController(); const ack = deferred();
  state.move(room(), "b", "spectator", () => ack.promise);
  state.sync(moved(), true);
  ack.reject(new Error("timeout")); await tick();
  assert.equal(state.getSnapshot().move, null);
  assert.equal(state.getSnapshot().notice, "관전으로 이동");
});

test("disconnect and room changes invalidate late replies", async () => {
  for (const next of [room(), room({ roomCode: "OTHER1" }), room({ players: ["a"] }), room({ status: "playing" })]) {
    const state = createRoleMoveController(); const ack = deferred();
    state.move(room(), "b", "spectator", () => ack.promise);
    state.sync(next, next.roomCode !== "ABC123" || next.players.length !== 2 || next.status !== "watting");
    const current = state.getSnapshot();
    assert.equal(current.move, null);
    ack.resolve(); await tick();
    assert.strictEqual(state.getSnapshot(), current);
  }
});

test("missing confirmation rolls back on expiry and disposal removes pending timers", async () => {
  const state = createRoleMoveController();
  state.move(room(), "b", "spectator", async () => {});
  await tick();
  assert.ok(state.getSnapshot().move);
  [...timers.values()].forEach(callback => callback());
  assert.equal(state.getSnapshot().move, null);
  assert.match(state.getSnapshot().notice, /확인/);
  state.move(room(), "b", "spectator", async () => {});
  await tick(); state.cancel();
  assert.equal(timers.size, 0);
});

test("gomoku seat swaps optimistically reorder both players and wait for the matching broadcast", async () => {
  const state = createRoleMoveController(), ack = deferred(), original = room({ gameType: "gomoku" });
  assert.equal(state.move(original, "a", "player", () => ack.promise, 2), true);
  assert.deepEqual(plain(projectRoleMove(original, state.getSnapshot().move).players), ["b", "a"]);
  ack.resolve(); await tick();
  assert.ok(state.getSnapshot().move);
  state.sync(room({ gameType: "gomoku", players: ["b", "a"] }), true);
  assert.equal(state.getSnapshot().move, null);
  assert.match(state.getSnapshot().notice, /2번 백/);
});
test("rejected seat swaps retain concurrent spectators and restore original order", async () => {
  const state = createRoleMoveController(), ack = deferred(), original = room({ gameType: "gomoku" });
  state.move(original, "b", "player", () => ack.promise, 1);
  state.sync({ ...original, spectatorIds: ["c", "d"] }, true);
  ack.reject(new Error("자리 교환 불가")); await tick();
  assert.equal(state.getSnapshot().move, null);
  assert.deepEqual(plain(projectRoleMove({ ...original, spectatorIds: ["c", "d"] }, state.getSnapshot().move).players), ["a", "b"]);
  assert.equal(state.getSnapshot().notice, "자리 교환 불가");
});

test("a lone gomoku player can move to white while leaving the black seat vacant", async () => {
  const state = createRoleMoveController(), ack = deferred(), original = room({ gameType: "gomoku", players: ["a"], gomokuSeats: ["a", null] });
  assert.equal(state.move(original, "a", "player", () => ack.promise, 2), true);
  const projected = projectRoleMove(original, state.getSnapshot().move);
  assert.deepEqual(plain(projected.gomokuSeats), [null, "a"]);
  assert.deepEqual(plain(projected.players), ["a"]);
  state.sync({ ...original, gomokuSeats: [null, "a"] }, true);
  ack.resolve(); await tick();
  assert.equal(state.getSnapshot().move, null);
});

test("joining white projects the chosen seat and rejects occupied seats", () => {
  const empty = room({ gameType: "gomoku", players: [], spectatorIds: ["a", "b"], gomokuSeats: [null, null] });
  const state = createRoleMoveController();
  assert.ok(state.move(empty, "b", "player", async () => {}, 2));
  const joined = projectRoleMove(empty, state.getSnapshot().move);
  assert.deepEqual(plain(joined.gomokuSeats), [null, "b"]);
  assert.deepEqual(plain(joined.spectatorIds), ["a"]);
  const taken = { ...empty, players: ["a"], spectatorIds: ["b"], gomokuSeats: [null, "a"] };
  assert.equal(projectRoleMove(taken, state.getSnapshot().move), taken);
  state.cancel();
  assert.equal(state.move(joined, "a", "player", async () => {}, 2), false);
});


for (const gameType of ["chess", "janggi", "go", "othello"]) {
  test(`${gameType}: explicit side selection and host exchange reconcile with authoritative seats`, async () => {
    const original = room({gameType, players: ["a"], boardSeats: [null, "a"]});
    const controller = createRoleMoveController(), ack = deferred();
    assert.equal(controller.move(original, "c", "player", () => ack.promise, 1), true);
    const joined = projectRoleMove(original, controller.getSnapshot().move);
    assert.deepEqual(plain(joined.boardSeats), ["c", "a"]);
    assert.deepEqual(plain(joined.players), ["c", "a"]);
    ack.resolve(); await tick(); controller.sync(joined, true);
    assert.equal(controller.getSnapshot().move, null);
    const next = deferred();
    controller.move(joined, "a", "player", () => next.promise, 1);
    const swapped = projectRoleMove(joined, controller.getSnapshot().move);
    assert.deepEqual(plain(swapped.boardSeats), ["a", "c"]);
    next.resolve(); await tick(); controller.sync(swapped, true);
    assert.equal(controller.getSnapshot().move, null);
  });
}
test("side presentation respects chess and janggi engine ordering", () => {
  assert.equal(types.duelSide("chess",0).label,"백");
  assert.equal(types.duelSide("chess",1).label,"흑");
  assert.equal(types.duelSide("janggi",0).label,"초");
  assert.equal(types.duelSide("janggi",1).label,"한");
});
