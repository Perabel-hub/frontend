import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function harness(reduced = false) {
  let cursor = 0, closed = 0;
  const states = [], exports = {}, dragStarts = [];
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
    "motion/react": { motion: { div: "div" }, useReducedMotion: () => reduced, useDragControls: () => ({ start: event => dragStarts.push(event) }) },
    "lucide-react": { ChevronRight: stub, X: stub },
    "@/features/perabel/shared/room-drawer.css": {},
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/room-drawer.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });
  function render(options = {}) {
    cursor = 0;
    const dialog = exports.RoomDrawer({ title: "menu", id: "menu", onClose: () => closed++, children: "content", ...options });
    return { dialog, surface: dialog.props.children };
  }
  return { render, dragStarts, closed: () => closed };
}

test("a right swipe dismisses after its exit animation, while short and left swipes remain open", () => {
  for (const offset of [-25, 30, 100]) {
    const h = harness();
    h.render().surface.props.onDragEnd(null, { offset: { x: offset, y: 0 }, velocity: { x: 0 } });
    const { surface } = h.render();
    assert.equal(surface.props.animate.x, offset > 70 ? "100%" : 0);
    assert.equal(h.closed(), 0);
    surface.props.onAnimationComplete();
    assert.equal(h.closed(), offset > 70 ? 1 : 0);
  }
});

test("a deliberate quick flick dismisses but a tap does not", () => {
  for (const offset of [5, 25]) {
    const h = harness(true);
    h.render().surface.props.onDragEnd(null, { offset: { x: offset, y: 0 }, velocity: { x: 600 } });
    assert.equal(h.closed(), offset > 20 ? 1 : 0);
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

test("swipes can start from the menu body or full-screen backdrop without using the heading", () => {
  const h = harness();
  const { dialog } = h.render({ showHeading: false });
  const root = {};
  for (const target of [root, { closest: () => root }]) {
    root.closest = () => root;
    const event = { button: 0, isPrimary: true, currentTarget: root, target };
    dialog.props.onPointerDownCapture(event);
    assert.equal(h.dragStarts.at(-1), event);
  }
  assert.equal(h.dragStarts.length, 2);
  dialog.props.onPointerDownCapture({ button: 0, isPrimary: false });
  dialog.props.onPointerDownCapture({ button: 0, isPrimary: true, currentTarget: root, target: { closest: () => ({}) } });
  assert.equal(h.dragStarts.length, 2);
});

test("the menu keeps a close button and accessible name without a visible title or swipe hint", () => {
  const { dialog, surface } = harness().render({ showHeading: false });
  const header = surface.props.children[0];
  const heading = header.props.children[0];
  assert.equal(heading.type, "h2");
  assert.equal(heading.props.className, "sr-only");
  assert.equal(heading.props.id, dialog.props["aria-labelledby"]);
  assert.equal(header.props.children[1].type, "button");
  assert.equal(header.props.children[1].props["aria-label"], "menu 닫기");
});

test("vertical scrolling does not dismiss the right drawer", () => {
  const h = harness(true);
  h.render().surface.props.onDragEnd(null, { offset: { x: 90, y: 180 }, velocity: { x: 600 } });
  assert.equal(h.closed(), 0);
});
