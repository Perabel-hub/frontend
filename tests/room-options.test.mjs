import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
import { catalog } from './helpers/game-catalog.mjs';
function harness(mode, gameType = "gomoku") {
  const calls = [], stub = () => null, exports = {};
  const room = { name: "room", hostId: "a", maxPlayer: 4, gameType, status: "watting", hasPassword: true, gomokuTurnSeconds: 60, gomokuAllowUndo: false };
  const dependencies = { "@/features/perabel/shared/game-catalog": catalog, react: { useState: value => [value, stub], useId: () => "capacity", useRef: current => ({ current }) }, "react/jsx-runtime": jsx, "@/features/perabel/room/turn-time-slider": { TurnTimeSlider: "time-slider" }, "@/features/perabel/shared/game-dialog": { GameDialog: stub }, "lucide-react": { Settings2: stub }, "@/features/perabel/shared/room-provider": { useGameClient: () => ({ client: { configureRoom: async settings => calls.push(settings) }, viewerId: "a", pending: false, status: "connected" }) } };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/room/room-options.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText, { exports, FormData: class { constructor(values) { this.values = values; } get(name) { return this.values[name] ?? null; } }, require: name => {if(name==='@/features/i18n/language-provider') return {useTranslation:()=>key=>key}; if (name in dependencies) return dependencies[name]; throw new Error(name); } });
  const tree = exports.RoomOptions({ room, mode, open: true });
  function all(node, predicate) { if (!node || typeof node !== "object") return []; return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))]; }
  return { calls, fields: all(tree, node => node.props?.name || node.type === "time-slider").map(node => node.type === "time-slider" ? "gomokuTurnSeconds" : node.props.name), save: values => all(tree, node => node.type === "form")[0].props.onSubmit({ preventDefault() {}, currentTarget: values }) };
}
test("game settings expose board size, both-color double-three, time and takeback without changing protection", async () => {
  const h = harness("game"); assert.deepEqual(h.fields, ["gomokuTurnSeconds", "boardSize", "gomokuForbidDoubleThree", "gomokuAllowUndo"]);
  await h.save({ boardSize: "9", gomokuForbidDoubleThree: "on", gomokuTurnSeconds: "30", gomokuAllowUndo: "on", name: "injected", password: "" });
  assert.equal(h.calls[0].boardSize, 9); assert.equal(h.calls[0].gomokuForbidDoubleThree, true);
  assert.equal(h.calls[0].name, "room"); assert.equal(h.calls[0].gomokuTurnSeconds, 30); assert.equal(h.calls[0].gomokuAllowUndo, true); assert.equal("password" in h.calls[0], false);
});
test("room settings preserve existing protection until the password field is changed", async () => {
  const h = harness("room"); assert.deepEqual(h.fields, ["name", "maxPlayers", "password"]);
  await h.save({ name: "renamed", maxPlayers: "4", password: "" });
  assert.equal("password" in h.calls[0], false); assert.equal(h.calls[0].name, "renamed"); assert.equal("gomokuAllowUndo" in h.calls[0], false);
});
