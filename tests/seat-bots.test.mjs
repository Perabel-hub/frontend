import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
import { types } from "./helpers/game-catalog.mjs";

function render({ viewerId = "host", ...changes } = {}) {
  const exports = {}, calls = [];
  const dependencies = {
    "react/jsx-runtime": jsx, react: { useId: () => "menu", useRef: () => ({ current: null }) },
    "lucide-react": { Bot: () => null },
    "@/features/i18n/language-provider": { useTranslation: () => (key) => key },
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId, client: { addBot: async (...args) => { calls.push(args); } } }) },
    "@/features/perabel/shared/types": types,
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/room/seat-bots.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (name) => dependencies[name] });
  const room = { hostId: "host", status: "watting", gameType: "tichu", maxPlayer: 4, players: ["host"], spectatorIds: [], ...changes };
  const tree = exports.SeatBotMenu({ room, seat: 3, disabled: false });
  return { tree, calls, buttons: tree ? Array.from(tree.props.children[1].props.children) : [] };
}

test("the host of a waiting room chooses the level of a bot in an empty seat", () => {
  assert.equal(render({ viewerId: "guest" }).tree, null);
  assert.equal(render({ status: "playing" }).tree, null);
  const { buttons, calls } = render();
  buttons.forEach((button) => button.props.onClick());
  assert.deepEqual(calls, [["easy", 3], ["medium", 3], ["hard", 3]]);
});

test("the buttons rest when the room is full", () => {
  const states = (room) => render(room).buttons.map((button) => button.props.disabled);
  assert.deepEqual(states({ players: ["host", "b"], spectatorIds: ["c"] }), [false, false, false]);
  assert.deepEqual(states({ players: ["host", "b"], spectatorIds: ["c", "d"] }), [true, true, true]);
});
