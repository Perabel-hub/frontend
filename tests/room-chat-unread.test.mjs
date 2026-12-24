import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name], ...globals });
  return exports;
}
const trackerModule = load("../features/perabel/room/room-chat-unread.ts");
const message = (id, playerId = "other") => ({ id: String(id), playerId, text: "hello", sentAt: Number(id) });

test("unread messages exclude initial history, own messages, and duplicate broadcasts", () => {
  const tracker = trackerModule.createRoomChatUnread();
  tracker.update("ROOM01", [message(1)], "me", false);
  assert.equal(tracker.getSnapshot(), 0);
  const chat = [message(1), message(2), message(3, "me")];
  tracker.update("ROOM01", chat, "me", false);
  tracker.update("ROOM01", chat, "me", false);
  assert.equal(tracker.getSnapshot(), 1);
});

test("the count increases through the rolling history limit and stops at 99", () => {
  const tracker = trackerModule.createRoomChatUnread();
  const chat = Array.from({ length: 100 }, (_, index) => message(index));
  tracker.update("ROOM01", chat, "me", false);
  for (let index = 100; index < 205; index++) {
    chat.push(message(index)); chat.shift();
    tracker.update("ROOM01", chat, "me", false);
    assert.equal(tracker.getSnapshot(), Math.min(index - 99, 99));
  }
});

test("opening chat clears the badge, visible arrivals remain read, and room changes reset it", () => {
  const tracker = trackerModule.createRoomChatUnread();
  tracker.update("ROOM01", [], "me", false);
  tracker.update("ROOM01", [message(1)], "me", false);
  assert.equal(tracker.getSnapshot(), 1);
  tracker.update("ROOM01", [message(1), message(2)], "me", true);
  assert.equal(tracker.getSnapshot(), 0);
  tracker.update("ROOM01", [message(3)], "me", false);
  assert.equal(tracker.getSnapshot(), 1);
  tracker.update("ROOM02", [message(4)], "me", false);
  assert.equal(tracker.getSnapshot(), 0);
  tracker.update("ROOM02", [message(4), message(5)], "me", false);
  tracker.update(null, [], "me", false);
  assert.equal(tracker.getSnapshot(), 0);
});

test("replaying older snapshots does not count previously received messages again", () => {
  const tracker = trackerModule.createRoomChatUnread();
  tracker.update("ROOM01", [message(1)], "me", false);
  tracker.update("ROOM01", [message(2)], "me", false);
  tracker.update("ROOM01", [message(1)], "me", false);
  assert.equal(tracker.getSnapshot(), 1);
});

test("mobile chat visibility, desktop layout, and background tabs update read state and clean up listeners", () => {
  let snapshot = { room: { roomCode: "ROOM01", chat: [] }, viewerId: "me" };
  let store, readSnapshot, effect, cleanup;
  const events = new Map(), subscribers = new Set();
  const media = { matches: false, addEventListener: (_, fn) => events.set("media", fn), removeEventListener: () => events.delete("media") };
  const document = { visibilityState: "visible", addEventListener: (_, fn) => events.set("visibility", fn), removeEventListener: () => events.delete("visibility") };
  const client = { getSnapshot: () => snapshot, subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); } };
  const { useRoomChatUnread: renderUnreadHook } = load("../features/perabel/room/use-room-chat-unread.ts", {
    react: {
      useState: factory => [store ??= factory()],
      useEffect: fn => { effect = fn; },
      useSyncExternalStore: (_, getSnapshot) => { readSnapshot = getSnapshot; return getSnapshot(); },
    },
    "@/features/perabel/room/room-chat-unread": trackerModule,
  }, { window: { matchMedia: () => media }, document });
  function render(open) { cleanup?.(); renderUnreadHook(client, open); cleanup = effect(); }
  function receive(id) { snapshot = { ...snapshot, room: { ...snapshot.room, chat: [...snapshot.room.chat, message(id)] } }; subscribers.forEach(fn => fn()); }
  render(false);
  receive(1);
  assert.equal(readSnapshot(), 1);
  render(true);
  assert.equal(readSnapshot(), 0);
  receive(2);
  assert.equal(readSnapshot(), 0);
  document.visibilityState = "hidden"; events.get("visibility")();
  receive(3);
  assert.equal(readSnapshot(), 1);
  document.visibilityState = "visible"; events.get("visibility")();
  assert.equal(readSnapshot(), 0);
  render(false); receive(4);
  media.matches = true; events.get("media")();
  assert.equal(readSnapshot(), 0);
  receive(5);
  assert.equal(readSnapshot(), 0);
  cleanup();
  assert.equal(subscribers.size, 0);
  assert.equal(events.size, 0);
});
