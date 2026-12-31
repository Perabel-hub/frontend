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
      useLayoutEffect: stub,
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
    "lucide-react": { ChevronRight: stub, X: stub },
    "@/features/perabel/shared/room-drawer.css": {},
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/room-drawer.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, window: { matchMedia: () => ({ matches: reduced }) }, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });
  function render(options = {}) {
    cursor = 0;
    const dialog = exports.RoomDrawer({ title: "menu", id: "menu", onClose: () => closed++, children: "content", ...options });
    return { dialog, surface: dialog.props.children };
  }
  return { render, closed: () => closed };
}

function swipe(dialog, x, y = 0, target = { closest: () => null }) {
  dialog.props.onTouchStart({ target, timeStamp: 0, touches: [{ clientX: 0, clientY: 0 }] });
  dialog.props.onTouchEnd({ timeStamp: 200, touches: [], changedTouches: [{ clientX: x, clientY: y }] });
}

test("a right swipe dismisses after its exit animation, while short and left swipes remain open", () => {
  for (const offset of [-25, 30, 100]) {
    const h = harness();
    swipe(h.render().dialog, offset);
    const { surface } = h.render();
    assert.equal(surface.props["data-closing"], offset > 64);
    assert.equal(h.closed(), 0);
    surface.props.onAnimationEnd({ target: surface, currentTarget: surface });
    assert.equal(h.closed(), offset > 64 ? 1 : 0);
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

test("touching a chat input does not start a dismiss gesture", () => {
  const h = harness(true);
  swipe(h.render().dialog, 100, 0, { closest: () => ({}) });
  assert.equal(h.closed(), 0);
});

test("the menu keeps a close button and accessible name beside the name of the room, without a swipe hint", () => {
  const { dialog, surface } = harness().render({ heading: "우리 방" });
  const header = surface.props.children[0];
  const [heading, name] = header.props.children[0].props.children;
  assert.equal(name.props.children, "우리 방");
  assert.equal(heading.type, "h2");
  assert.equal(heading.props.className, "sr-only");
  assert.equal(heading.props.id, dialog.props["aria-labelledby"]);
  assert.equal(header.props.children[1].type, "button");
  assert.equal(header.props.children[1].props["aria-label"], "menu · 닫기");
});

test("vertical scrolling does not dismiss the right drawer", () => {
  const h = harness(true);
  swipe(h.render().dialog, 90, 180);
  assert.equal(h.closed(), 0);
});
