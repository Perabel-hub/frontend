import assert from "node:assert/strict";
import { catalog, gameOptions, types } from './helpers/game-catalog.mjs';
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => {if(name==='@/features/i18n/language-provider') return {useTranslation:()=>key=>key}; if (!(name in dependencies)) throw new Error(name); return dependencies[name]; }, ...globals });
  return exports;
}
test("the mobile chat button opens from its toolbar and displays the unread count", () => {
  let opened = 0;
  const { MobileChatButton } = load("../features/perabel/room/mobile-chat-button.tsx", {
    "react/jsx-runtime": jsx, "lucide-react": { MessageCircle: "chat-icon" },
  });
  const button = MobileChatButton({ unread: 150, open: false, onOpen: () => opened++ });
  assert.equal(button.props.onPointerDown, undefined);
  assert.equal(button.props.children[1].props.children, 99);
  button.props.onClick();
  assert.equal(opened, 1);
  const expanded = MobileChatButton({ unread: 0, open: true, onOpen: () => {} });
  assert.equal(expanded.props["aria-controls"], "mobile-room-chat");
});

test("shared mobile chat opens and closes, preserves reading position, and marks read only at the bottom", () => {
  let cursor = 0, reading = false, opens = 0;
  const states = [];
  const { MobileRoomChat } = load("../features/perabel/room/mobile-room-chat.tsx", {
    react: { memo: component => component, useState(initial) { const index = cursor++; if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial; return [states[index], value => { states[index] = value; }]; } },
    "react/jsx-runtime": jsx,
    "@/features/perabel/shared/room-provider": { useGameActions: () => ({}) },
    "@/features/perabel/shared/room-drawer": { RoomDrawer: "drawer" },
    "@/features/perabel/room/mobile-chat-button": { MobileChatButton: "chat-button" },
    "@/features/perabel/room/room-chat": { RoomChat: "chat" },
    "@/features/perabel/room/use-room-chat-unread": { useRoomChatUnread: (_, value) => { reading = value; return 5; } },
    "@/features/perabel/room/mobile-room-chat.css": {},
  });
  function render(status = "watting") { cursor = 0; return MobileRoomChat({ room: { status }, onOpen: () => opens++ }).props.children; }
  let [button, drawer] = render(); assert.equal(drawer, false);
  button.props.onOpen(); [button, drawer] = render();
  assert.equal(opens, 1); assert.equal(drawer.props.title, "대기방 채팅"); assert.equal(reading, false);
  const chat = drawer.props.children, saved = chat.props.scrollPosition;
  saved.anchorId = "last-read";
  chat.props.onAtBottomChange(true); render(); assert.equal(reading, true);
  drawer.props.onClose(); [button, drawer] = render(); assert.equal(drawer, false); assert.equal(reading, false);
  button.props.onOpen(); [, drawer] = render("playing");
  assert.equal(drawer.props.title, "대국 채팅");
  assert.equal(drawer.props.children.props.scrollPosition, saved);
  assert.equal(reading, false);
});

test("the waiting-room lounge offers desktop chat and a mobile toolbar trigger", () => {
  const stub = () => null;
  const { RoomLounge } = load("../features/perabel/room/room-lounge.tsx", {
    "next/image": { default: "img" },
    "@/features/perabel/guide/guide-window": { GuideWindow: "game-guide" },
    "@/features/perabel/room/warm-game": { waitingFor: () => [] }, "@/features/perabel/shared/warm": { useWarm() {} },
    '@/features/perabel/shared/game-categories': { GameCategories: stub },
    '@/features/perabel/shared/game-catalog': catalog,
    '@/features/perabel/shared/types': types,
    '@/features/perabel/shared/game-options': gameOptions,
    '@/features/perabel/lobby/game-choice-icon': {GameChoiceIcon:stub},
    '@/features/perabel/shared/game-preview': {GamePreview:stub},
    react: { useState: value => [value, stub], useMemo: make => make() },
    "react/jsx-runtime": jsx,
    "motion/react": { motion: { div: "div" }, useReducedMotion: () => true },
    "lucide-react": new Proxy({}, { get: () => stub }),
    "@/features/perabel/shared/perabel-header": { PerabelHeader: stub },
    "@/features/perabel/room/room-roster": { RoomRoster: "room-roster" },
    "@/features/perabel/room/room-chat": { RoomChat: "room-chat" },
    "@/features/perabel/room/mobile-room-chat": { MobileRoomChat: "mobile-room-chat" },
    "@/features/perabel/room/room-options": { RoomOptions: stub }, "@/features/perabel/room/turn-time-slider": { turnTimeLabel: seconds => `${seconds}초` },
    "@/features/perabel/room/room-profile": { RoomIdentity: stub, useRoomProfile: () => ({ profile: { name: "me" } }) },
    "@/features/perabel/shared/game-dialog": { GameDialog: stub }, "@/features/perabel/shared/reconnect-dialog": { ConnectionDialog: stub },
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId: "me", status: "connected", client: {} }) },
    "@/features/perabel/room/room-lounge.css": {},
  });
  const room = { hostId: "me", players: ["me"], status: "watting" };
  const tree = RoomLounge({ room, leave: stub, onCopy: stub, copyStatus: "" });
  const all = (node, type) => !node || typeof node !== "object" ? [] : [...(node.type === type ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, type))];
  const roster = all(tree, "room-roster")[0];
  assert.equal(roster.props.playerChat.props.room, room);
  assert.equal(roster.props.playerChat.type, "room-chat");
  assert.equal(all(roster.props.actions, "mobile-room-chat").length, 1);
});
