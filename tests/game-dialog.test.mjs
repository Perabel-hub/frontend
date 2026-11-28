import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

const exports = {}, stub = () => null;
const dependencies = {
  react: { useEffect: stub, useRef: () => ({ current: null }) },
  "react/jsx-runtime": jsx,
  "motion/react": { motion: { div: "div" }, useReducedMotion: () => true },
  "lucide-react": { X: stub },
  "@/features/perabel/shared/game-dialog.css": {},
};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/game-dialog.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports, require: name => dependencies[name] });

test("blocking reconnect dialogs prevent Escape and backdrop dismissal and omit the close button", () => {
  let closed = 0, prevented = false;
  const dialog = exports.GameDialog({ title: "재접속 대기", dismissible: false, onClose: () => closed++, children: "paused" });
  dialog.props.onCancel({ preventDefault() { prevented = true; } });
  const backdrop = {};
  dialog.props.onClick({ target: backdrop, currentTarget: backdrop });
  assert.equal(prevented, true);
  assert.equal(closed, 0);
  assert.equal(dialog.props.role, "alertdialog");
  assert.equal(dialog.props.children.props.children[0].props.children[1], false);
});

test("ordinary dialogs retain their Escape, backdrop and close-button behavior", () => {
  let closed = 0;
  const dialog = exports.GameDialog({ title: "기록", onClose: () => closed++, children: "history" });
  dialog.props.onCancel({ preventDefault() {} });
  const backdrop = {};
  dialog.props.onClick({ target: backdrop, currentTarget: backdrop });
  dialog.props.children.props.children[0].props.children[1].props.onClick();
  assert.equal(closed, 3);
});
