import { memo, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { GameContext, useGameClient, useGameSelector } from "@/features/perabel/shared/room-provider";
import { GomokuGame } from "@/features/perabel/games/gomoku/gomoku-game";
import { CreateRoomForm } from "@/features/perabel/lobby/create-room-form";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
import { RoomOptions } from "@/features/perabel/room/room-options";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/room/room-lounge.css";
import "@/styles/shared.css";
import "@/features/perabel/styles/wood-theme.css";
import "@/components/layout/main-layout.css";
import "@/features/perabel/styles/perabel.css";
import "@/features/perabel/room/room-arena.css";
import "@/features/perabel/styles/game-theme.css";
import "@/features/perabel/styles/table-theme.css";
import type { GameClient, GameSnapshot } from "@/features/perabel/shared/room-socket";
import type { GameRoom, GomokuView } from "@/features/perabel/shared/types";

const now = Date.now();
const game: GomokuView = {
  id: "fixture", size: 15, allowUndo: true, phase: "playing", players: ["a", "b"],
  board: Array(225).fill(0), moves: [], turnId: "a", winnerId: null, winningCells: [], result: "",
  turnSeconds: 180, endsAt: now + 180000, startedAt: now - 90000, pausedAt: null, pausedDurationMs: 0,
};
const room: GameRoom = {
  id: "fixture", roomCode: "TEST01", name: "달빛 아래 오목 한 판", hostId: "a", maxPlayer: 2,
  status: "playing", gameType: "gomoku", players: ["a", "b"], spectatorIds: [], disconnected: {},
  memberProfiles: { a: { name: "나", photo: "" }, b: { name: "상대", photo: "" } }, gomoku: game,
  chat: Array.from({ length: 30 }, (_, i) => ({ id: `history-${i}`, playerId: "b", text: `이전 대화 ${i + 1}`, sentAt: now - (30 - i) * 1000 })),
};
let snapshot: GameSnapshot = { room, rooms: [], viewerId: "a", status: "connected", loading: false, pending: false, replaced: false, error: "", chatOutbox: [] };
const listeners = new Set<() => void>();
let nextId = 0;
let moves = 0;
let selectorCommits = 0;
let leaves = 0;
function update(change: Partial<GameSnapshot>) {
  if (change.room?.gomoku) change = { ...change, room: { ...change.room, gomoku: { ...change.room.gomoku, serverNow: Date.now() } } };
  snapshot = { ...snapshot, ...change };
  listeners.forEach(listener => listener());
}
const client = {
  getSnapshot: () => snapshot,
  getServerSnapshot: () => snapshot,
  subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
  sendChat(text: string) {
    const id = `outgoing-${++nextId}`;
    update({ chatOutbox: [...snapshot.chatOutbox, { id, clientMessageId: id, roomCode: room.roomCode, playerId: "a", text, sentAt: Date.now(), delivery: "sending" }] });
    return Promise.resolve();
  },
  gomokuMove() { moves++; return Promise.resolve(); },
  gomokuUndo() { return Promise.resolve(); },
  gomokuResign() { return Promise.resolve(); },
  stopGame() { return Promise.resolve(); },
  returnToRoom() { return Promise.resolve(); },
  reconnect() {},
  leave() {
    leaves++;
    update({ room: null, rooms: [
      { ...room, roomCode: "OMOK01", name: "Ivory Gomoku", chat: [] },
      { ...room, roomCode: "CARD01", name: "Ivory Cards", gameType: "poker", gomoku: undefined, chat: [] },
    ] });
    return Promise.resolve();
  },
} as unknown as GameClient;
const SelectorProbe = memo(function SelectorProbe() {
  const status = useGameSelector(state => state.status);
  useEffect(() => { selectorCommits++; });
  return <span hidden>{status}</span>;
});
function Fixture() {
  const { room } = useGameClient();
  if (!room) return <div data-lobby><PerabelLobby /></div>;
  return <><SelectorProbe /><main className="pb-page pb-room-page pb-game-page gm-room-page">
    <PerabelHeader roomCode={room.roomCode} />
    <GomokuGame room={room!} game={room!.gomoku!} />
  </main></>;
}
let modalRoot: ReturnType<typeof createRoot> | null = null;
let modalElement: HTMLDivElement | null = null;
function openModal(children: ReactNode) {
  modalElement = document.createElement("div");
  document.querySelector("main")!.append(modalElement);
  modalRoot = createRoot(modalElement);
  modalRoot.render(<GameContext value={client}>{children}</GameContext>);
}
const fixture = {
  openRules() { openModal(<RoomOptions room={{ ...snapshot.room!, status: "watting" }} mode="game" open hideTrigger />); },
  openCreate() { openModal(<CreateRoomForm onClose={() => {}} onCreated={() => {}} />); },
  closeModal() { modalRoot?.unmount(); modalElement?.remove(); modalRoot = null; modalElement = null; },
  setSize(size: number) { update({ room: { ...snapshot.room!, boardSize: size, gomoku: { ...snapshot.room!.gomoku!, size, board: Array(size * size).fill(0), moves: [] } } }); },
  send: (text: string) => client.sendChat(text),
  acknowledge() {
    const pending = snapshot.chatOutbox;
    update({ chatOutbox: [], room: { ...snapshot.room!, chat: [...snapshot.room!.chat!, ...pending.map(message => ({ id: `server-${message.id}`, clientMessageId: message.clientMessageId, playerId: message.playerId, text: message.text, sentAt: Date.now() }))] } });
  },
  pause() { update({ room: { ...snapshot.room!, disconnected: { b: Date.now() + 20000 }, gomoku: { ...snapshot.room!.gomoku!, pausedAt: Date.now() } } }); },
  resume() {
    const game = snapshot.room!.gomoku!;
    const paused = Date.now() - game.pausedAt!;
    update({ room: { ...snapshot.room!, disconnected: {}, gomoku: { ...game, pausedAt: null, pausedDurationMs: (game.pausedDurationMs ?? 0) + paused, endsAt: game.endsAt! + paused } } });
  },
  finish() {
    const game = snapshot.room!.gomoku!, size = game.size ?? 15;
    const moves = Array.from({ length: 9 }, (_, i) => ({ x: 3 + Math.floor(i / 2), y: i % 2 ? 8 : 7, stone: (i % 2 ? 2 : 1) as 1 | 2 }));
    const board = Array(size * size).fill(0);
    moves.forEach(move => { board[move.y * size + move.x] = move.stone; });
    update({ room: { ...snapshot.room!, gomoku: { ...game, board, moves, phase: "finished", finishedAt: Date.now(), winnerId: "a", result: "흑 승리", endsAt: 0 } } });
  },
  startAgain() { update({ room: { ...snapshot.room!, gomoku: { ...snapshot.room!.gomoku!, id: "next-game", phase: "playing", winnerId: null, result: "", startedAt: Date.now(), finishedAt: null, pausedDurationMs: 0, endsAt: Date.now() + 180000 } } }); },
  counters: () => ({ moves, selectorCommits, leaves }),
};
Object.assign(window, { fixture });
document.body.classList.add("perabel-wood");
createRoot(document.getElementById("root")!).render(<GameContext value={client}><div className="main-shell"><div className="activity-shell"><Fixture /></div></div></GameContext>);
