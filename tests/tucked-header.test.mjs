import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

/** Runs the hook against a header of 64 pixels; `wait` lets its timer end. */
function harness(tucked = true) {
  const on = {}, listen = (where) => (type, run) => { on[`${where}:${type}`] = run; };
  const state = { busy: false, timer: null };
  const header = { dataset: {}, offsetHeight: 64, querySelector: () => state.busy ? {} : null,
    addEventListener: listen("header"), removeEventListener: (type) => { delete on[`header:${type}`]; } };
  const exports = {};
  let dispose;
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/use-tucked-header.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, require: () => ({ useEffect: (run) => { dispose = run(); } }),
    setTimeout: (run) => { state.timer = run; return 1; }, clearTimeout: () => { state.timer = null; },
    addEventListener: listen("window"), removeEventListener: (type) => { delete on[`window:${type}`]; },
    document: { documentElement: { addEventListener: listen("page"), removeEventListener: (type) => { delete on[`page:${type}`]; } } },
  });
  exports.useTuckedHeader({ current: header }, tucked);
  const event = (clientY, more) => ({ pointerType: "mouse", buttons: 0, clientY, target: { closest: () => null }, ...more });
  return { on, state, dispose: () => dispose?.(), shown: () => header.dataset.shown === "true",
    move: (y, more) => on["window:pointermove"](event(y, more)), leave: (y) => on["page:pointerleave"](event(y)),
    wait: () => { const run = state.timer; state.timer = null; run?.(); } };
}

test("the mouse at the upper edge calls the header, and it goes once the mouse is away", () => {
  const h = harness();
  h.move(40); assert.equal(h.shown(), false);
  h.move(2); assert.equal(h.shown(), true);
  h.move(60); h.wait(); assert.equal(h.shown(), true);
  h.move(300); assert.equal(h.shown(), true);
  h.wait(); assert.equal(h.shown(), false);
});

test("a finger and a turned table do not call the header", () => {
  const h = harness();
  h.move(2, { pointerType: "touch" }); assert.equal(h.shown(), false);
  h.move(2, { buttons: 1 }); assert.equal(h.shown(), false);
});

test("the header stays for its open menu and for the buttons that gave way to it", () => {
  const h = harness();
  h.move(0);
  h.state.busy = true; h.move(200); h.wait(); assert.equal(h.shown(), true);
  h.state.busy = false; h.move(200, { target: { closest: () => ({}) } }); h.wait(); assert.equal(h.shown(), true);
  h.move(200); h.wait(); assert.equal(h.shown(), false);
});

test("a quick mouse that leaves over the upper edge still sees the header for a moment", () => {
  const h = harness();
  h.leave(-6); assert.equal(h.shown(), true);
  h.wait(); assert.equal(h.shown(), false);
  h.leave(400); assert.equal(h.shown(), false);
});

test("outside a game the header listens to nothing, and a left game cleans up", () => {
  assert.deepEqual(Object.keys(harness(false).on), []);
  const h = harness(); h.move(0); h.dispose();
  assert.deepEqual(Object.keys(h.on), []); assert.equal(h.shown(), false);
});
