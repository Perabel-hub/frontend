import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key,useLanguage:()=>({locale:'ko'})} : dependencies[name], ...globals });
  return exports;
}
const scroll = load("../features/perabel/room/room-chat-scroll.ts");
const delivery = load("../features/perabel/room/room-chat-messages.ts");
const position = () => ({ initialized: false, anchorId: null, offset: 0, scrollTop: 0 });
function log(count, own = []) {
  let top = 0;
  const result = { clientHeight: 150, scrollHeight: count * 50, getBoundingClientRect: () => ({ top: 100 }) };
  Object.defineProperty(result, "scrollTop", { get: () => top, set: value => { top = Math.min(Math.max(0, result.scrollHeight - result.clientHeight), Math.max(0, value)); } });
  const items = Array.from({ length: count }, (_, index) => ({
    dataset: { chatMessage: String(index), playerId: own.includes(index) ? "me" : "other" },
    getBoundingClientRect: () => ({ top: 100 + index * 50 - top, bottom: 150 + index * 50 - top }),
  }));
  result.querySelectorAll = () => items;
  return result;
}

test("reopening chat restores the same message and offset despite new arrivals", () => {
  const saved = position(), original = log(20);
  original.scrollTop = 275;
  scroll.rememberRoomChatScroll(original, saved);
  assert.equal(saved.anchorId, "5");
  assert.equal(saved.offset, -25);
  const reopened = log(25);
  scroll.restoreRoomChatScroll(reopened, saved, 5, "me");
  assert.equal(reopened.scrollTop, 275);
});

test("first opening starts at the last read message before unread arrivals, excluding own messages", () => {
  const element = log(20, [16, 18]);
  scroll.restoreRoomChatScroll(element, position(), 3, "me");
  assert.equal(element.scrollTop, 700);
});

test("fully read history opens at the bottom and an expired saved anchor falls back to retained history", () => {
  const element = log(20);
  scroll.restoreRoomChatScroll(element, position(), 0, "me");
  assert.equal(element.scrollTop, 850);
  scroll.restoreRoomChatScroll(element, { ...position(), initialized: true, anchorId: "expired", scrollTop: 600 }, 10, "me");
  assert.equal(element.scrollTop, 0);
});

function chatHarness() {
  const states = [], effects = [], calls = [];
  let cursor = 0, tree, props = { room: { roomCode: "ROOM01", status: "playing", chat: [] } };
  let notifyResize, cleanup;
  const pending = [];
  const connection = { viewerId: "me", status: "connected", chatOutbox: [] };
  const client = { getSnapshot: () => connection, sendChat(text) {
    const id = `outgoing-${calls.length + 1}`;
    const message = { id, clientMessageId: id, roomCode: props.room.roomCode, playerId: "me", text, sentAt: 1, delivery: "sending" };
    calls.push(text); connection.chatOutbox = [...connection.chatOutbox, message];
    return new Promise((resolve, reject) => pending.push({ message, resolve, reject }));
  } };
  const stub = () => null;
  const { RoomChat } = load("../features/perabel/room/room-chat.tsx", {
    react: {
      memo: component => component,
      useMemo: factory => factory(),
      useContext: () => ({ profile: { name: "나" } }),
      useState(initial) { const index = cursor++; if (!(index in states)) states[index] = initial; return [states[index], next => { states[index] = typeof next === "function" ? next(states[index]) : next; }]; },
      useRef(initial) { const index = cursor++; return states[index] ??= { current: initial }; },
      useLayoutEffect: effect => effects.push(effect),
    },
    "react/jsx-runtime": jsx,
    "lucide-react": { LoaderCircle: stub, MessageCircle: stub, Send: stub },
    "@/components/ui/button": { Button: stub },
    "@/features/perabel/shared/room-provider": { useGameActions: () => client, useGameSelector: (select) => select(connection) },
    "@/features/perabel/shared/types": { memberName: () => "name", roomMembers: () => ["me", "other"], ROOM_CHAT_PENDING_LIMIT: 5 },
    "@/features/perabel/room/room-profile": { RoomAvatar: stub, RoomIdentity: {} },
    "@/features/perabel/room/room-chat-scroll": scroll,
    "@/features/perabel/room/room-chat-messages": delivery,
    "@/features/perabel/room/room-chat.css": {},
  }, { ResizeObserver: class { constructor(callback) { notifyResize = callback; } observe() {} disconnect() {} } });
  function all(node, predicate) {
    if (!node || typeof node !== "object") return [];
    return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(child => all(child, predicate))];
  }
  function render(next = {}) { props = { ...props, ...next }; cursor = 0; effects.length = 0; tree = RoomChat(props); }
  render();
  return { render, calls, find: predicate => all(tree, predicate)[0],
    resolve(index = 0) {
      const item = pending[index], message = item.message;
      connection.chatOutbox = connection.chatOutbox.filter(other => other.clientMessageId !== message.clientMessageId);
      props.room = { ...props.room, chat: [...props.room.chat, { id: `server-${index}`, clientMessageId: message.clientMessageId, playerId: message.playerId, text: message.text, sentAt: 1000 }] };
      item.resolve();
    },
    fail(index = 0) {
      const item = pending[index];
      connection.chatOutbox = connection.chatOutbox.map(message => message.clientMessageId === item.message.clientMessageId ? { ...message, delivery: "failed", error: "offline" } : message);
      item.reject(new Error("offline"));
    },
    attach(element) { cleanup?.(); all(tree, node => node.props?.className === "room-chat-log")[0].props.ref.current = element; cleanup = effects[0](); },
    resize: () => notifyResize(),
  };
}

test("chat immediately displays pending messages and accepts more messages before earlier sends finish", async () => {
  const h = chatHarness();
  h.find(node => node.type === "input").props.onChange({ target: { value: "first" } }); h.render();
  const submit = h.find(node => node.type === "form").props.onSubmit;
  submit({ preventDefault() {} });
  submit({ preventDefault() {} });
  h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.find(node => node.type === "input").props.value, "");
  assert.equal(h.find(node => node.props?.className === "room-chat-delivery").props.role, "status");
  assert.equal(h.find(node => node.type === "time"), undefined);
  h.find(node => node.type === "input").props.onChange({ target: { value: "second" } }); h.render();
  assert.equal(h.find(node => node.props?.type === "submit").props.disabled, false);
  h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} }); h.render();
  assert.deepEqual(h.calls, ["first", "second"]);
  h.find(node => node.type === "input").props.onChange({ target: { value: "next draft" } });
  h.resolve(0); await Promise.resolve(); h.render();
  assert.equal(h.find(node => node.type === "input").props.value, "next draft");
  assert.ok(h.find(node => node.type === "time"));
  assert.ok(h.find(node => node.props?.className === "room-chat-delivery"));
  h.resolve(1); h.render();
  assert.equal(h.find(node => node.props?.className === "room-chat-delivery"), undefined);
});

test("a failed message keeps its text and shows a failure indicator instead of a permanent spinner", async () => {
  const h = chatHarness();
  h.find(node => node.type === "input").props.onChange({ target: { value: "keep this message" } }); h.render();
  h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} });
  h.fail(); await Promise.resolve(); h.render();
  assert.equal(h.find(node => node.type === "p" && node.props.children === "keep this message").props.children, "keep this message");
  assert.equal(h.find(node => node.props?.className === "room-chat-delivery"), undefined);
  assert.equal(h.find(node => node.props?.className === "room-chat-failed").props.children, "전송 실패");
});

test("five pending sends disable chat until one completes, preserving the blocked draft", () => {
  const h = chatHarness();
  const input = h.find(node => node.type === "input"), submit = h.find(node => node.type === "form").props.onSubmit;
  for (let index = 1; index <= 6; index++) {
    input.props.onChange({ target: { value: `message-${index}` } });
    submit({ preventDefault() {} });
  }
  h.render();
  assert.equal(h.calls.length, 5);
  assert.equal(h.find(node => node.type === "input").props.disabled, true);
  assert.equal(h.find(node => node.props?.type === "submit").props.disabled, true);
  assert.equal(h.find(node => node.props?.className === "room-chat-waiting").props.role, "status");
  assert.equal(h.find(node => node.type === "input").props.value, "message-6");
  h.resolve(0); h.render();
  assert.equal(h.find(node => node.type === "input").props.disabled, false);
  assert.equal(h.find(node => node.props?.type === "submit").props.disabled, false);
  h.find(node => node.type === "form").props.onSubmit({ preventDefault() {} }); h.render();
  assert.equal(h.calls.length, 6);
  assert.equal(h.find(node => node.type === "input").props.disabled, true);
});

test("new messages do not scroll a mobile reader away from restored history", () => {
  const h = chatHarness(), saved = { ...position(), initialized: true, anchorId: "5", offset: -25, scrollTop: 275 };
  const element = log(20);
  h.render({ scrollPosition: saved, unreadCount: 3 }); h.attach(element);
  assert.equal(element.scrollTop, 275);
  element.scrollHeight += 50;
  h.render({ room: { roomCode: "ROOM01", status: "playing", chat: [{ id: "new", playerId: "other", text: "new", sentAt: 0 }] }, unreadCount: 0 }); h.attach(element);
  assert.equal(element.scrollTop, 275);
});

test("a fully read chat reopens at the bottom even when an older scroll anchor was saved", () => {
  const saved = { ...position(), initialized: true, anchorId: "5", offset: -25, scrollTop: 275 };
  const element = log(20);
  scroll.restoreRoomChatScroll(element, saved, 0, "me");
  assert.equal(element.scrollTop, 850);
});

test("chat reports fully read only when the reader reaches the bottom", () => {
  const h = chatHarness(), seen = [];
  const saved = { ...position(), initialized: true, anchorId: "5", offset: -25, scrollTop: 275 };
  const element = log(20);
  h.render({ scrollPosition: saved, unreadCount: 3, onAtBottomChange: value => seen.push(value) }); h.attach(element);
  assert.equal(seen.at(-1), false);
  element.scrollTop = element.scrollHeight;
  h.find(node => node.props?.className === "room-chat-log").props.onScroll();
  assert.equal(seen.at(-1), true);
});

test("a hidden drawer waits for its visible height before showing the last message when nothing is unread", () => {
  const h = chatHarness(), saved = { ...position(), initialized: true, anchorId: "5", offset: -25, scrollTop: 275 }, seen = [];
  const element = log(20);
  element.clientHeight = 0; element.scrollHeight = 0;
  h.render({ scrollPosition: saved, unreadCount: 0, onAtBottomChange: value => seen.push(value) }); h.attach(element);
  assert.equal(saved.anchorId, "5");
  assert.equal(seen.length, 0);
  element.clientHeight = 150; element.scrollHeight = 1000;
  h.resize();
  assert.equal(element.scrollTop, 850);
  assert.equal(seen.at(-1), true);
  element.clientHeight = 100; h.resize();
  assert.equal(element.scrollTop, 900);
});

test("an initially hidden drawer still restores unread history after it becomes visible", () => {
  const h = chatHarness(), saved = { ...position(), initialized: true, anchorId: "5", offset: -25, scrollTop: 275 };
  const element = log(20);
  element.clientHeight = 0; element.scrollHeight = 0;
  h.render({ scrollPosition: saved, unreadCount: 3 }); h.attach(element);
  element.clientHeight = 150; element.scrollHeight = 1000;
  h.resize();
  assert.equal(element.scrollTop, 275);
});
