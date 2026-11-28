import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function harness(reduced = false) {
  let cursor = 0, closed = 0;
  const states = [], exports = {};
  const stub = () => null;
  const dependencies = {
    react: {
      useEffect: stub,
      useRef: initial => {
        const index = cursor++;
        return states[index] ??= { current: initial };
      },
      useState: initial => {
        const index = cursor++;
        if (!(index in states)) states[index] = initial;
        return [states[index], value => { states[index] = value; }];
      },
    },
    "react/jsx-runtime": jsx,
    "motion/react": { motion: { div: "div" }, useReducedMotion: () => reduced, useDragControls: () => ({ start: stub }) },
    "lucide-react": { ChevronLeft: stub, X: stub },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/games/gomoku/gomoku-drawer.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => dependencies[name] });
  function render() {
    cursor = 0;
    const dialog = exports.GomokuDrawer({ title: "menu", id: "menu", onClose: () => closed++, children: "content" });
    return { dialog, surface: dialog.props.children };
  }
  return { render, closed: () => closed };
}

test("a left swipe dismisses after its exit animation, while short and right swipes remain open", () => {
  for (const offset of [25, -30, -100]) {
    const h = harness();
    h.render().surface.props.onDragEnd(null, { offset: { x: offset }, velocity: { x: 0 } });
    const { surface } = h.render();
    assert.equal(surface.props.animate.x, offset < -70 ? "-100%" : 0);
    assert.equal(h.closed(), 0);
    surface.props.onAnimationComplete();
    assert.equal(h.closed(), offset < -70 ? 1 : 0);
  }
});

test("a deliberate quick flick dismisses but a tap does not", () => {
  for (const offset of [-5, -25]) {
    const h = harness(true);
    h.render().surface.props.onDragEnd(null, { offset: { x: offset }, velocity: { x: -600 } });
    assert.equal(h.closed(), offset < -20 ? 1 : 0);
  }
});

test("Escape and backdrop dismiss the drawer, while content clicks keep it open", () => {
  const h = harness(true);
  const { dialog } = h.render();
  dialog.props.onClick({ target: {}, currentTarget: {} });
  assert.equal(h.closed(), 0);
  const backdrop = {};
  dialog.props.onClick({ target: backdrop, currentTarget: backdrop });
  assert.equal(h.closed(), 1);
  let prevented = false;
  dialog.props.onCancel({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(h.closed(), 2);
});
