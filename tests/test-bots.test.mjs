import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
import { types } from "./helpers/game-catalog.mjs";

function render({ testBots = true, viewerId = "host", ...changes } = {}) {
  const exports = {}, calls = [];
  const dependencies = {
    "react/jsx-runtime": jsx, react: { useId: () => "menu", useRef: () => ({ current: null }) },
    "lucide-react": { Bot: () => null, Settings2: () => null, UsersRound: () => null },
    "@/features/auth/use-auth-session": { useAuthSession: () => ({ testBots }) },
    "@/features/i18n/language-provider": { useTranslation: () => (key) => key },
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId, client: { addBots: async (...args) => { calls.push(args); } } }) },
    "@/features/perabel/shared/types": types,
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/room/test-bots.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: (name) => dependencies[name] });
  const room = { hostId: "host", status: "watting", gameType: "tichu", maxPlayer: 4, players: ["host"], spectatorIds: [], ...changes };
  const tree = exports.SeatBotMenu({ room, seat: 3, disabled: false });
  return { tree, calls, buttons: tree ? Array.from(tree.props.children[1].props.children).filter((child) => child.type === "button") : [] };
}

test("only an administrator who hosts a waiting room sees the bot menu of an empty seat", () => {
  assert.equal(render({ testBots: false }).tree, null);
  assert.equal(render({ viewerId: "guest" }).tree, null);
  assert.equal(render({ status: "playing" }).tree, null);
  const { buttons, calls } = render();
  buttons.forEach((button) => button.props.onClick());
  // One bot takes this seat; filling the room needs none.
  assert.deepEqual(calls, [[false, 3], [true, undefined]]);
});

test("the buttons rest when no bot fits", () => {
  const states = (room) => [...render(room).buttons].map((button) => button.props.disabled);
  assert.deepEqual(states({}), [false, false]);
  assert.deepEqual(states({ players: ["host", "b"], spectatorIds: ["c"] }), [false, true]);
  // With one opponent both buttons would do the same.
  assert.deepEqual(states({ gameType: "chess", maxPlayer: 4 }), [false]);
});
