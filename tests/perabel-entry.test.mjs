import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function entryHarness(initial) {
  let state = initial;
  const attempts = [];
  const ref = { current: "" };
  const client = {
    subscribe() {},
    getSnapshot: () => state,
    getServerSnapshot: () => state,
    join: async code => { attempts.push(code); },
  };
  const exports = {};
  const dependencies = {
    "@/features/auth/use-auth-session": {},
    react: {
      createContext: () => ({}), useContext: () => client,
      useEffect: effect => effect(), useRef: () => ref,
      useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    },
    "react/jsx-runtime": { jsx: () => null },
    "@/features/perabel/shared/room-socket": {},
    "@/features/perabel/room/room-profile": {},
    "@/features/perabel/shared/room-destination": {},
    "next/navigation": {},
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/room-provider.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  } });
  return { attempts, render(next) {
    state = next ?? state;
    return exports.RoomEntry({ roomCode: "ABC123", children: "room content" });
  } };
}

const connected = { status: "connected", viewerId: "guest", room: null, pending: false };

test("a rejected recovery waits for an explicit password retry instead of immediately joining again", () => {
  const h = entryHarness({ ...connected, error: "방 비밀번호를 확인해 주세요." });
  h.render(); h.render();
  assert.deepEqual(h.attempts, []);
});

test("a direct room URL waits for connection and automatically joins once per connection", () => {
  const h = entryHarness({ ...connected, status: "connecting" });
  assert.equal(h.render(), "room content");
  assert.equal(h.attempts.length, 0);
  h.render({ ...connected, pending: true });
  assert.equal(h.attempts.length, 0);
  h.render(connected); h.render(connected);
  assert.deepEqual(h.attempts, ["ABC123"]);
  h.render({ ...connected, viewerId: "reconnected-guest" });
  assert.deepEqual(h.attempts, ["ABC123", "ABC123"]);
});

test("navigation after creation avoids a duplicate join and leaving does not rejoin", () => {
  const h = entryHarness({ ...connected, room: { roomCode: "ABC123" } });
  h.render();
  assert.equal(h.attempts.length, 0);
  h.render(connected);
  assert.equal(h.attempts.length, 0);
});

test("an existing recovered membership never attempts to join a different room", () => {
  const h = entryHarness({ ...connected, room: { roomCode: "OTHER1" } });
  h.render();
  assert.deepEqual(h.attempts, []);
});
