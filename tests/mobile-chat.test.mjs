import assert from "node:assert/strict";
import { catalog } from './helpers/game-catalog.mjs';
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
const positioning = load("../features/perabel/room/chat-button-position.ts");

function buttonHarness(storage = new Map()) {
  let opened = 0, cursor = 0, effect;
  const states = [], listeners = new Map(), captures = new Set();
  const navigation = { bottom: 56, getBoundingClientRect() { return { bottom: this.bottom }; } };
  const window = { innerWidth: 400, innerHeight: 800, addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) };
  const target = { offsetWidth: 56, style: {}, closest: () => ({ querySelector: () => navigation }), setPointerCapture: id => captures.add(id), hasPointerCapture: id => captures.has(id), releasePointerCapture: id => captures.delete(id), getBoundingClientRect() { return { left: parseFloat(this.style.left ?? "324"), top: parseFloat(this.style.top ?? "72") }; } };
  const { MobileChatButton } = load("../features/perabel/room/mobile-chat-button.tsx", {
    react: { useRef(initial) { return states[cursor++] ??= { current: initial }; }, useEffect: fn => { effect = fn; } },
    "react/jsx-runtime": jsx,
    "lucide-react": { MessageCircle: "chat-icon" },
    "@/features/perabel/room/chat-button-position": positioning,
  }, { window, sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) } });
  function render(unread = 0) { cursor = 0; return MobileChatButton({ unread, open: false, onOpen: () => opened++ }); }
  const button = render(); button.props.ref.current = target;
  const cleanup = effect();
  const event = (x, y, change = {}) => ({ clientX: x, clientY: y, currentTarget: target, pointerId: 1, button: 0, isPrimary: true, ...change });
  return { button, target, navigation, render, event, storage, window, listeners, cleanup, opened: () => opened };
}

test("one tap opens chat and small touch movement does not count as a drag", () => {
  const h = buttonHarness(), p = h.button.props;
  p.onPointerDown(h.event(340, 660)); p.onPointerUp(h.event(343, 663)); p.onClick({ detail: 1 });
  assert.equal(h.opened(), 1);
  assert.equal(h.storage.size, 0);
});

test("dragging relocates the button without opening chat, clamps it inside the screen, and remembers its position", () => {
  const h = buttonHarness(), p = h.button.props;
  p.onPointerDown(h.event(340, 660)); p.onPointerMove(h.event(-200, -200)); p.onPointerUp(h.event(-200, -200)); p.onClick({ detail: 1 });
  assert.equal(h.opened(), 0);
  assert.equal(h.target.style.left, "12px"); assert.equal(h.target.style.top, "68px");
  p.onPointerDown(h.event(25, 25)); p.onPointerMove(h.event(999, 999)); p.onPointerUp(h.event(999, 999)); p.onClick({ detail: 1 });
  assert.equal(h.target.style.left, "332px"); assert.equal(h.target.style.top, "732px");
  const next = buttonHarness(h.storage);
  assert.equal(next.target.style.left, "332px"); assert.equal(next.target.style.top, "732px");
  next.window.innerWidth = 200; next.window.innerHeight = 300; next.listeners.get("resize")();
  assert.ok(parseFloat(next.target.style.left) <= 132);
  assert.ok(parseFloat(next.target.style.top) <= 232);
  next.cleanup(); assert.equal(next.listeners.size, 0);
});

test("dragged and restored chat buttons stay below navigation as it reappears", () => {
  const h = buttonHarness(), p = h.button.props;
  p.onPointerDown(h.event(340, 90)); p.onPointerMove(h.event(200, -500)); p.onPointerUp(h.event(200, -500));
  assert.equal(h.target.style.top, "68px");
  h.navigation.bottom = 100; h.listeners.get("scroll")();
  assert.equal(h.target.style.top, "112px");
  h.navigation.bottom = -20;
  p.onPointerDown(h.event(200, 120)); p.onPointerMove(h.event(200, -100)); p.onPointerUp(h.event(200, -100));
  assert.equal(h.target.style.top, "12px");
  const restored = buttonHarness(h.storage);
  assert.equal(restored.target.style.top, "68px");
});

test("cancelled gestures never open chat, while a later tap and keyboard activation still work", () => {
  const h = buttonHarness(), p = h.button.props;
  p.onPointerDown(h.event(340, 660)); p.onPointerCancel(h.event(300, 600)); p.onClick({ detail: 1 });
  assert.equal(h.opened(), 0);
  p.onPointerDown(h.event(340, 660)); p.onPointerUp(h.event(340, 660)); p.onClick({ detail: 1 });
  p.onClick({ detail: 0 });
  assert.equal(h.opened(), 2);
  const badge = h.render(150).props.children[1];
  assert.equal(badge.props.children, 99);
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

test("the waiting-room lounge places inline chat below the players on all devices", () => {
  const stub = () => null;
  const { RoomLounge } = load("../features/perabel/room/room-lounge.tsx", {
    "next/image": { default: "img" },
    '@/features/perabel/shared/game-catalog': catalog,
    '@/features/perabel/lobby/game-choice-icon': {GameChoiceIcon:stub},
    '@/features/perabel/shared/game-preview': {GamePreview:stub},
    react: { useState: value => [value, stub] },
    "react/jsx-runtime": jsx,
    "motion/react": { motion: { div: "div" }, useReducedMotion: () => true },
    "lucide-react": new Proxy({}, { get: () => stub }),
    "@/features/perabel/shared/perabel-header": { PerabelHeader: stub },
    "@/features/perabel/room/room-roster": { RoomRoster: "room-roster" },
    "@/features/perabel/room/room-chat": { RoomChat: "room-chat" },
    "@/features/perabel/room/mobile-room-chat": { MobileRoomChat: "mobile-room-chat" },
    "@/features/perabel/room/room-options": { RoomOptions: stub },
    "@/features/perabel/room/room-profile": { RoomIdentity: stub, useRoomProfile: () => ({ profile: { name: "me" } }) },
    "@/features/perabel/shared/game-dialog": { GameDialog: stub },
    "@/features/perabel/shared/room-provider": { useGameClient: () => ({ viewerId: "me", status: "connected", client: {} }) },
    "@/features/perabel/room/room-lounge.css": {},
  });
  const room = { hostId: "me", players: ["me"], status: "watting" };
  const tree = RoomLounge({ room, leave: stub, onCopy: stub, copyStatus: "" });
  const all = (node, type) => !node || typeof node !== "object" ? [] : [...(node.type === type ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, type))];
  const roster = all(tree, "room-roster")[0];
  assert.equal(roster.props.playerChat.props.room, room);
  assert.equal(roster.props.playerChat.type, "room-chat");
  assert.equal(all(tree, "mobile-room-chat").length, 0);
});
