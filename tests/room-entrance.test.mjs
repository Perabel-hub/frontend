import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../features/perabel/${path}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => dependencies[name] ?? {}, ...globals });
  return exports;
}
/** Runs the hook like React would, with a clock that only moves when it is told to. */
function entrance() {
  const slots = [], effects = [], timers = new Map();
  let cursor = 0, again = false, now = 0, id = 0;
  const react = {
    createContext: value => value, useContext: value => value,
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], next => { again ||= slots[i] !== next; slots[i] = next; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
    useEffect(run, list) { const i = cursor++; effects[i] ??= {}; if (effects[i].list?.every((value, at) => Object.is(value, list[at]))) return; effects[i].next = { run, list }; },
  };
  const { useRoomEntrance: run } = load("room/room-entrance.tsx", { react }, {
    performance: { now: () => now }, setTimeout: (run, wait) => { timers.set(++id, { run, at: now + wait }); return id; }, clearTimeout: old => timers.delete(old),
  });
  let scene = "none", still = false, waiting = false, seen;
  function render() {
    do {
      do { cursor = 0; again = false; seen = run(scene, still, waiting); } while (again);
      for (const effect of effects) if (effect?.next) { const { run, list } = effect.next; effect.next = null; effect.stop?.(); effect.list = list; effect.stop = run(); }
    } while (again);
    return seen.phase;
  }
  return {
    show(next, calm = false) { scene = next; still = calm; return render(); },
    others(next) { waiting = next; return render(); },
    loaded: () => seen.loaded,
    ready() { seen.onReady(true); return render(); },
    wait(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort(([, a], [, b]) => a.at - b.at)[0];
        if (!due) break;
        timers.delete(due[0]); now = due[1].at; due[1].run(); render();
      }
      now = end;
      return seen.phase;
    },
  };
}

test("the doors close over the waiting room and open once the table is there", () => {
  const h = entrance();
  h.show("none"); assert.equal(h.show("lounge"), null);
  assert.equal(h.show("game"), "closing");
  assert.equal(h.wait(700), "closed");
  assert.equal(h.wait(2500), "closed");
  assert.equal(h.ready(), "closed");
  assert.equal(h.wait(600), "opening");
  assert.equal(h.wait(1000), null);
});

test("a table that is ready at once still leaves time to see the players", () => {
  const h = entrance();
  h.show("lounge"); h.show("game"); h.wait(620); h.ready();
  assert.equal(h.wait(1200), "closed");
  assert.equal(h.wait(400), "opening");
});

test("the doors stay closed until the others are ready as well", () => {
  const h = entrance();
  h.show("lounge"); h.others(true); h.show("game"); h.wait(620);
  assert.equal(h.loaded(), false);
  h.ready();
  // Nobody hears of it before everyone had time to see who plays.
  assert.equal(h.wait(1000), "closed"); assert.equal(h.loaded(), false);
  assert.equal(h.wait(600), "closed"); assert.equal(h.loaded(), true);
  assert.equal(h.wait(15000), "closed");
  h.others(false);
  // The check mark of the last one is seen before the doors open.
  assert.equal(h.wait(500), "closed");
  assert.equal(h.wait(60), "opening");
  assert.equal(h.wait(1000), null);
});

test("a viewer whose own table is late sees its loading screen, and after a reload it is reported at once", () => {
  const h = entrance();
  h.show("lounge"); h.others(true); h.show("game");
  assert.equal(h.wait(6700), "opening");
  assert.equal(h.loaded(), false);
  h.ready(); assert.equal(h.loaded(), true);
  const reloaded = entrance();
  reloaded.others(true); reloaded.show("none"); assert.equal(reloaded.show("game"), null);
  reloaded.ready(); assert.equal(reloaded.loaded(), true);
});

test("a table that never arrives does not keep the doors closed", () => {
  const h = entrance();
  h.show("lounge"); h.show("game");
  assert.equal(h.wait(6000), "closed");
  assert.equal(h.wait(700), "opening");
});

test("a reload, a return to the waiting room and reduced motion play nothing", () => {
  const h = entrance();
  h.show("none"); assert.equal(h.show("game"), null);
  h.show("lounge"); assert.equal(h.show("game", true), null);
  h.show("lounge"); assert.equal(h.show("game"), "closing");
  assert.equal(h.show("lounge"), null);
});
