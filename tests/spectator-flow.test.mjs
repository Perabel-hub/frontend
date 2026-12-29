import { catalog } from './helpers/game-catalog.mjs';
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, { exports, require: name => {if(name==='@/features/i18n/language-provider') return {useTranslation:()=>key=>key}; if (name in dependencies) return dependencies[name]; throw new Error(name); } });
  return exports;
}
const types = load("../features/perabel/shared/types.ts");
const stub = () => null;
const room = { id: "room", roomCode: "ABC123", name: "대국", gameType: "gomoku", status: "playing", hostId: "a", players: ["a", "b"], spectatorIds: ["watcher"], maxPlayer: 4 };
function all(node, predicate) {
  if (!node || typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))];
}
const lobby = load("../features/perabel/lobby/lobby-room-list.tsx", {
  "@/features/perabel/shared/use-click-guard": { useClickGuard: () => ({}) },
  "@/features/perabel/shared/types": types, "@/features/perabel/shared/game-catalog": catalog,
  "react/jsx-runtime": jsx, "next/image": { default: "img" }, "next/link": { default: "room-link" },
  "lucide-react": new Proxy({}, { get: () => stub }), "motion/react": { AnimatePresence: "presence", motion: { li: "li" }, useReducedMotion: () => true },
});
test("ongoing games expose a spectator entry link while full rooms remain closed", () => {
  const render = value => lobby.LobbyRoomList({ rooms: [lobby.getLobbyRoom(value)], canEnter: true });
  const link = all(render(room), node => node.props?.href)[0];
  assert.equal(link.props.href, "/rooms/ABC123");
  assert.equal(link.props["aria-label"], "대국 · 관전하기");
  assert.equal(all(render({ ...room, maxPlayer: 3 }), node => node.props?.href).length, 0);
});
test("room profiles validate membership, names and safe image data", () => {
  const photo = "data:image/png;base64,iVBORw0KGgo=";
  const value = { ...room, memberProfiles: { watcher: { name: "관전자", photo } } };
  assert.equal(types.isGameRoom(value), true);
  assert.equal(types.memberName(value, "watcher"), "관전자");
  assert.equal(types.isGameRoom({ ...room, memberProfiles: { outsider: { name: "외부인", photo } } }), false);
  for (const bad of ["javascript:alert(1)", "https://example.com/a.png", "data:image/svg+xml;base64,PHN2Zz4="]) {
    assert.equal(types.isMemberProfile({ name: "관전자", photo: bad }), false);
  }
  assert.equal(types.isMemberProfile({ name: "a\nb", photo: "" }), false);
});
test("the spectator list uses the configured name and photo, including one's own identity", () => {
  const value = { ...room, memberProfiles: { watcher: { name: "구경하는 고양이", photo: "data:image/png;base64,iVBORw0KGgo=" } } };
  const spectators = load("../features/perabel/shared/game-spectators.tsx", {
    react: { useState: () => [true, stub] }, "react/jsx-runtime": jsx,
    "lucide-react": { Eye: stub, Crown: stub }, "@/features/perabel/shared/types": types,
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId: "watcher" }) },
    "@/features/perabel/shared/game-dialog": { GameDialog: "dialog" }, "@/features/perabel/room/room-profile": { RoomAvatar: "avatar" }, "@/features/perabel/shared/game-spectators.css": {},
  });
  const tree = spectators.GameSpectators({ room: value });
  const avatar = all(tree, node => node.type === "avatar")[0];
  assert.equal(avatar.props.person.photo, value.memberProfiles.watcher.photo);
  assert.equal(all(tree, node => node.type === "strong")[0].props.children, "구경하는 고양이");
  assert.equal(all(tree, node => node.type === "dialog")[0].props.className, "game-spectators-dialog");
  assert.equal(all(tree, node => node.props?.className === "spectator-kick").length, 0);
});

test("only the host can confirm removal of another spectator", async () => {
  const kicked = [];
  let viewerId = "a";
  let selected = null;
  const spectators = load("../features/perabel/shared/game-spectators.tsx", {
    react: { useState: initial => initial === false ? [true, stub] : [selected, value => { selected = value; }] },
    "react/jsx-runtime": jsx, "lucide-react": { Crown: stub },
    "@/features/perabel/shared/types": types,
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({
      viewerId, status: "connected", client: { kick: async id => { kicked.push(id); } },
    }) },
    "@/features/perabel/shared/game-dialog": { GameDialog: "dialog" },
    "@/features/perabel/room/room-profile": { RoomAvatar: "avatar" },
    "@/features/perabel/shared/game-spectators.css": {},
  });
  const buttons = () => all(spectators.GameSpectators({ room }), n => n.props?.className === "spectator-kick");
  buttons()[0].props.onClick();
  assert.deepEqual(kicked, []);
  buttons()[0].props.onClick();
  await Promise.resolve();
  assert.deepEqual(kicked, ["watcher"]);
  for (viewerId of ["b", "watcher"]) assert.equal(buttons().length, 0);
});
