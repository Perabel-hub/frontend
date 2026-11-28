// Explicit integration check: creates one temporary room at a time, then leaves it.
// Run only against a development server: npm run test:perabel:live
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { io } from "socket.io-client";

function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, process, setTimeout, clearTimeout, require: name => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  } });
  return exports;
}
const types = load("../features/perabel/shared/types.ts");
const { createGameClient, gameServerUrl } = load("../features/perabel/shared/room-socket.ts", {
  "@/features/perabel/shared/types": types, "socket.io-client": { io },
});
const clients = [createGameClient(), createGameClient()];
function until(client, predicate) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { unsubscribe(); reject(new Error("Timed out waiting for server state")); }, 12_000);
    const check = () => {
      if (!predicate(client.getSnapshot())) return;
      clearTimeout(timer); unsubscribe(); resolve();
    };
    const unsubscribe = client.subscribe(check);
    check();
  });
}

try {
  clients.forEach(client => client.start());
  await Promise.all(clients.map(client => until(client, state => state.status === "connected" && !state.loading)));
  const [host, guest] = clients;
  const created = await host.create({ name: `Frontend integration ${Date.now()}`, maxPlayers: 2 });
  assert.ok(created);
  assert.equal(created.hostId, host.getSnapshot().viewerId);
  assert.equal(created.maxPlayer, 2);
  await until(guest, state => state.rooms.some(room => room.roomCode === created.roomCode));
  await guest.join(created.roomCode);
  await until(host, state => state.room?.players.length === 2);
  await guest.leave();
  await until(host, state => state.room?.players.length === 1);
  await host.leave();
  await until(host, state => state.status === "connected" && !state.loading && !state.rooms.some(room => room.roomCode === created.roomCode));
  const next = await host.create({ name: `Frontend reentry ${Date.now()}`, maxPlayers: 4 });
  assert.ok(next);
  await host.leave();
  await until(host, state => state.status === "connected" && !state.loading && !state.rooms.some(room => room.roomCode === next.roomCode));
  console.log(`PASS: ${gameServerUrl} create → list broadcast → join → participant update → leave → room removal → create again`);
} finally {
  for (const client of clients) {
    if (client.getSnapshot().room && client.getSnapshot().status === "connected") {
      await client.leave().catch(() => {});
    }
    client.stop();
  }
}
