import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

const exports = {}, stub = () => null;
const dependencies = {
  react: { useEffect: stub, useRef: () => ({ current: null }) },
  "react/jsx-runtime": jsx,
  "motion/react": { motion: { div: "div" }, useReducedMotion: () => true },
  "lucide-react": { X: stub, TriangleAlert: stub },
  "@/features/perabel/shared/game-dialog.css": {},
  "@/features/perabel/shared/game-pictures": { bannerPicture: game => `/textures/game-banners/${game}.webp` },
};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/game-dialog.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });

test("blocking reconnect dialogs prevent Escape and backdrop dismissal and omit the close button", () => {
  let closed = 0, prevented = false;
  const dialog = exports.GameDialog({ title: "재접속 대기", dismissible: false, onClose: () => closed++, children: "paused" });
  dialog.props.onCancel({ preventDefault() { prevented = true; } });
  const target = { getBoundingClientRect: () => ({ left: 50, top: 50, right: 250, bottom: 200 }) };
  const outside = { target, currentTarget: target, clientX: 10, clientY: 10 };
  dialog.props.onPointerDownCapture(outside);
  dialog.props.onClick(outside);
  assert.equal(prevented, true);
  assert.equal(closed, 0);
  assert.equal(dialog.props.role, "alertdialog");
  assert.equal(dialog.props.children[1].props.children[0].props.children[2], false);
});

test("ordinary dialogs retain their Escape, backdrop and close-button behavior", () => {
  let closed = 0;
  const dialog = exports.GameDialog({ title: "기록", onClose: () => closed++, children: "history" });
  dialog.props.onCancel({ preventDefault() {} });
  const target = { getBoundingClientRect: () => ({ left: 50, top: 50, right: 250, bottom: 200 }) };
  const outside = { target, currentTarget: target, clientX: 10, clientY: 10 };
  dialog.props.onPointerDownCapture(outside);
  dialog.props.onClick(outside);
  dialog.props.children[1].props.children[0].props.children[2].props.onClick();
  assert.equal(closed, 3);
});

test("dragging from a field or dialog padding onto the backdrop preserves edits", () => {
  const { props } = exports.GameDialog({ title: "Settings", onClose: () => assert.fail("unexpected close") });
  const target = { getBoundingClientRect: () => ({ left: 50, top: 50, right: 250, bottom: 200 }) };
  const outside = { target, currentTarget: target, clientX: 10, clientY: 10 };
  for (const origin of [{}, target]) {
    props.onPointerDownCapture({ ...outside, target: origin, clientX: 60, clientY: 60 });
    props.onClick(outside);
  }
});

test("a dialog that fills the window closes beside its card, not on it", () => {
  let closed = 0;
  const { props } = exports.GameDialog({ title: "게임 결과", onClose: () => closed++, scenery: "rays" });
  const card = { getBoundingClientRect: () => ({ left: 50, top: 50, right: 250, bottom: 200 }) };
  const target = { getBoundingClientRect: () => ({ left: 0, top: 0, right: 300, bottom: 300 }), querySelector: () => card };
  for (const [clientX, count] of [[100, 0], [10, 1]]) {
    const press = { target, currentTarget: target, clientX, clientY: 100 };
    props.onPointerDownCapture(press);
    props.onClick(press);
    assert.equal(closed, count);
  }
});

test("a dialog about a game shows its photo behind the title", () => {
  const heading = exports.GameDialog({ title: "오목 설정", photo: "gomoku", onClose() {} }).props.children[1].props.children[0];
  assert.equal(heading.props["data-photo"], "gomoku");
  assert.match(heading.props.style["--photo"], /game-banners\/gomoku\.webp/);
  assert.ok(existsSync(new URL("../public/textures/game-banners/gomoku.webp", import.meta.url)));
});
