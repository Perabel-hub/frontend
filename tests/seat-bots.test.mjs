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
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId, client: { addBots: async (...args) => { calls.push(args); } } }) },
    "@/features/perabel/shared/types": types,
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/room/seat-bots.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (name) => dependencies[name] });
  const room = { hostId: "host", status: "watting", gameType: "tichu", maxPlayer: 4, players: ["host"], spectatorIds: [], ...changes };
  const tree = exports.SeatBotMenu({ room, seat: 3, disabled: false });
  // One group for this seat and, in games for more than two, one for all of them.
  const groups = tree ? Array.from(tree.props.children[1].props.children).filter(Boolean) : [];
  return { tree, calls, groups: groups.map((group) => Array.from(group.props.children[1].props.children)) };
}

test("the host of a waiting room chooses the level of a bot in an empty seat", () => {
  assert.equal(render({ viewerId: "guest" }).tree, null);
  assert.equal(render({ status: "playing" }).tree, null);
  const { groups, calls } = render();
  groups.flat().forEach((button) => button.props.onClick());
  // One bot takes this seat; filling the room needs none.
  assert.deepEqual(calls, [
    ["easy", false, 3], ["medium", false, 3], ["hard", false, 3],
    ["easy", true, undefined], ["medium", true, undefined], ["hard", true, undefined],
  ]);
});

test("the buttons rest when no bot fits", () => {
  const states = (room) => render(room).groups.map((group) => group.map((button) => button.props.disabled));
  const all = (value) => [value, value, value];
  assert.deepEqual(states({}), [all(false), all(false)]);
  assert.deepEqual(states({ players: ["host", "b"], spectatorIds: ["c"] }), [all(false), all(true)]);
  // With one opponent both groups would do the same.
  assert.deepEqual(states({ gameType: "chess", maxPlayer: 4 }), [all(false)]);
});
