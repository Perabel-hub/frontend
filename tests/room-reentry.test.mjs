import { loadRoomClient } from "./helpers/room-client.mjs";
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

function load(file, dependencies) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, process: { env: {} }, setTimeout, clearTimeout, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });
  return exports;
}
const { createGameClient } = loadRoomClient({}, { "socket.io-client": {} });
const tick = () => new Promise(resolve => setImmediate(resolve));

function harness(recover = () => ({ success: true, room: null })) {
  const handlers = new Map(), calls = [], refs = [], effects = [];
  let cursor = 0, rejectJoin = false, payloads = [];
  const socket = {
    id: 'viewer', connected: false, active: true, io: { on() {} },
    on: (name, callback) => handlers.set(name, callback),
    timeout() { return this; },
    async emitWithAck(name, payload) {
      calls.push(name); payloads.push(payload);
      if (name === 'room:recover') return recover();
      if (name === 'room:list') return [];
      if (name === 'room:join') return rejectJoin ? { success: false, message: rejectJoin === true ? 'Room is full' : rejectJoin } : {
        success: true, room: {
          id: 'room', roomCode: payload.roomCode, name: 'Room', hostId: 'viewer',
          players: ['viewer'], maxPlayer: 2, status: 'watting',
        },
      };
      return { success: true };
    },
    connect() { this.connected = true; handlers.get('connect')?.(); },
    disconnect() { this.connected = false; handlers.get('disconnect')?.(); },
  };
  const client = createGameClient(socket);
  const { RoomEntry } = load('../features/perabel/shared/room-provider.tsx', {
    react: {
      createContext: () => ({}), useContext: () => client,
      useRef(initial) { const index = cursor++; return refs[index] ??= { current: initial }; },
      useEffect(callback, dependencies) {
        const index = cursor++, previous = effects[index];
        if (!previous?.dependencies || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i]))) {
          effects[index] = { callback, dependencies, cleanup: previous?.cleanup, pending: true };
        }
      },
      useSyncExternalStore: (_subscribe, snapshot) => snapshot(),
    },
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null }, '@/features/perabel/shared/localize-room': { localizeRoom: room => room },
    'next/navigation': {},
  });
  client.start();
  return {
    client, calls, payloads, socket,
    rejectJoin(value) { rejectJoin = value; },
    render() {
      cursor = 0;
      RoomEntry({ roomCode: 'ABC123', children: null });
      for (const effect of effects.filter(Boolean)) if (effect.pending) {
        effect.pending = false;
        effect.cleanup?.();
        effect.cleanup = effect.callback();
      }
    },
    hide() {
      // Activity cleans up effects while preserving the component's refs.
      for (const effect of effects.filter(Boolean)) {
        effect.cleanup?.();
        effect.cleanup = undefined;
        effect.dependencies = undefined;
      }
    },
    replayEffects() {
      // Strict Mode reuses effect closures from the same render.
      for (const effect of effects.filter(Boolean)) effect.cleanup?.();
      for (const effect of effects.filter(Boolean)) effect.cleanup = effect.callback();
    },
  };
}

test('returning to a preserved room sends a fresh join after each explicit leave', async () => {
  const h = harness(); await tick();
  for (let visit = 1; visit <= 3; visit++) {
    h.render(); await tick(); h.render();
    assert.equal(h.calls.filter(name => name === 'room:join').length, visit);
    assert.equal(h.client.getSnapshot().room?.roomCode, 'ABC123');
    await h.client.leave(); h.render(); await tick();
    assert.equal(h.client.getSnapshot().room, null, 'leaving must not immediately rejoin the visible page');
    assert.equal(h.calls.filter(name => name === 'room:join').length, visit);
    h.hide();
  }
  h.client.stop(); await tick();
});

test('Strict Mode effect replay does not duplicate an in-flight join', async () => {
  const h = harness(); await tick();
  h.render(); h.replayEffects(); await tick(); h.render();
  assert.equal(h.calls.filter(name => name === 'room:join').length, 1);
  assert.equal(h.client.getSnapshot().room?.roomCode, 'ABC123');
  h.client.stop(); await tick();
});

test('a rejected entry retries on a new visit without looping on the same visit', async () => {
  const h = harness(); await tick(); h.rejectJoin(true);
  h.render(); await tick(); h.render(); await tick();
  assert.equal(h.calls.filter(name => name === 'room:join').length, 1);
  assert.equal(h.client.getSnapshot().room, null);
  h.hide(); h.rejectJoin(false); h.render(); await tick(); h.render();
  assert.equal(h.calls.filter(name => name === 'room:join').length, 2);
  assert.equal(h.client.getSnapshot().room?.roomCode, 'ABC123');
  h.client.stop(); await tick();
});

test('a preserved lobby recovers current membership once without joining a second room', async () => {
  let room = null;
  const h = harness(() => ({ success: true, room }));
  await tick();
  room = { id: 'room', roomCode: 'ABC123', name: 'Room', hostId: 'viewer', players: ['viewer'], maxPlayer: 2, status: 'watting' };
  await Promise.all([h.client.recoverLobbyRoom(), h.client.recoverLobbyRoom()]);
  assert.equal(h.calls.filter(c => c === 'room:recover').length, 2);
  assert.equal(h.client.getSnapshot().room.roomCode, 'ABC123');
  assert.equal(h.calls.includes('room:join'), false);
  await h.client.leave();
  room = null;
  await h.client.recoverLobbyRoom();
  assert.equal(h.client.getSnapshot().room, null);
});

test('a room that is gone is remembered, so that its page sends the viewer to the lobby', async () => {
  const h = harness(); await tick(); h.rejectJoin('Room not found');
  h.render(); await tick(); h.render(); await tick();
  assert.equal(h.client.getSnapshot().goneRoom, 'ABC123');
  assert.match(h.client.getSnapshot().error, /사라진 방/);
  assert.equal(h.calls.filter(name => name === 'room:join').length, 1);
  h.client.stop(); await tick();
});

test('coming back after a long absence enters a private room again, or reports once that it is gone', async () => {
  const h = harness(); await tick();
  await h.client.join('ABC123', 'secret');
  h.socket.disconnect(); h.socket.connect(); await tick(); await tick();
  assert.equal(h.payloads.filter(Boolean).at(-1).password, 'secret');
  assert.equal(h.client.getSnapshot().room.roomCode, 'ABC123');
  h.rejectJoin('Room not found'); h.socket.disconnect(); h.socket.connect(); await tick(); await tick();
  const joins = h.calls.filter(name => name === 'room:join').length;
  h.render(); await tick();
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().goneRoom, 'ABC123');
  assert.equal(h.calls.filter(name => name === 'room:join').length, joins);
  h.client.stop(); await tick();
});
