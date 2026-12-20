"use client";
import "@/features/perabel/lobby/lobby.css";
import { RoomLounge } from "@/features/perabel/room/room-lounge";
import dynamic from "next/dynamic";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useGameClient } from "@/features/perabel/shared/room-provider";

function GameLoading() {
  return <p role="status" aria-live="polite">게임 화면을 불러오는 중이에요.</p>;
}

const GomokuGame = dynamic(
  () => import("@/features/perabel/games/gomoku/gomoku-game").then((module) => module.GomokuGame),
  { loading: GameLoading },
);
const PokerGame = dynamic(
  () => import("@/features/perabel/games/poker/poker-game").then((module) => module.PokerGame),
  { loading: GameLoading },
);
const boardGames = {
  chess: dynamic(
    () => import("@/features/perabel/games/chess/chess-game").then((module) => module.ChessGame),
    { loading: GameLoading },
  ),
  janggi: dynamic(
    () => import("@/features/perabel/games/janggi/janggi-game").then((module) => module.JanggiGame),
    { loading: GameLoading },
  ),
  go: dynamic(
    () => import("@/features/perabel/games/go/go-game").then((module) => module.GoGame),
    { loading: GameLoading },
  ),
  othello: dynamic(
    () => import("@/features/perabel/games/othello/othello-game").then((module) => module.OthelloGame),
    { loading: GameLoading },
  ),
};

export function PerabelRoom({
  roomCode,
}: {
  roomCode: string;
  game?: boolean;
}) {
  const {
    room: currentRoom,
    viewerId,
    status,
    error,
    pending,
    client,
  } = useGameClient();
  const router = useRouter();
  const [copyStatus, setCopyStatus] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  function showCopyStatus(message: string) {
    clearTimeout(copyTimer.current);
    setCopyStatus(message);
    copyTimer.current = setTimeout(() => setCopyStatus(""), 2200);
  }
  const roomPath = `/rooms/${encodeURIComponent(roomCode)}`;
  const connected = status === "connected";
  const room = currentRoom?.roomCode === roomCode ? currentRoom : null;
  const returned = room?.returnedIds?.includes(viewerId) ?? false;
  const BoardGame = room?.boardGame && boardGames[room.boardGame.type];
  const playing = room?.status === "playing" && !returned;
  async function leave() {
    try {
      await client.leave();
      router.push("/");
    } catch {}
  }
  return (
    <main
      className={`pb-page pb-room-page ${playing ? `pb-game-page${room?.gameType === "gomoku" ? " gm-room-page" : " match-room-page"}` : "arena-room"}`}
    >
      {playing && (
        <PerabelHeader
          roomName={room?.name}
          roomCode={room?.roomCode}
          copyStatus={copyStatus}
          onCopy={async () => {
            try {
              await navigator.clipboard.writeText(
                new URL(roomPath, window.location.origin).href,
              );
              showCopyStatus("방 링크 복사됨");
            } catch {
              showCopyStatus("복사 실패");
            }
          }}
        />
      )}
      {error && (
        <div className="pb-alert" role="alert">
          {error}
        </div>
      )}
      {room && status !== "connected" && !(playing && room.gomoku?.phase === "playing") && (
        <div className="pb-reconnect-notice" role="status" aria-live="polite">
          <span className="pb-reconnect-dot" aria-hidden="true" />
          <span>{status === "closed" ? "연결이 끊겼어요. 판은 그대로 보관 중이에요." : "연결을 복구하고 있어요. 잠시만 기다려 주세요."}</span>
          {status === "closed" && <button className="secondary-button" onClick={client.reconnect}>다시 연결</button>}
        </div>
      )}
      {!room ? (
        <section className="arena-missing">
          <h1>{error ? "방에 입장하지 못했어요" : "입장 중"}</h1>
          {connected && error && (
            <form
              className="room-password-entry"
              onSubmit={(e) => {
                e.preventDefault();
                void client.join(roomCode, joinPassword).catch(() => {});
              }}
            >
              <label>
                방 비밀번호
                <input
                  type="password"
                  autoComplete="current-password"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  maxLength={32}
                />
              </label>
              <button className="primary-button" disabled={pending}>
                입장하기
              </button>
            </form>
          )}
          <Link href="/">방 찾기로</Link>
        </section>
      ) : playing ? (
        <>
          {BoardGame && room.boardGame ? <BoardGame key={room.boardGame.id} room={room} game={room.boardGame}/> : room.gameType === "gomoku" && room.gomoku ? (
            <GomokuGame key={room.gomoku.id} room={room} game={room.gomoku} />
          ) : (
            room.poker && <PokerGame room={room} game={room.poker} />
          )}
        </>
      ) : (
        <RoomLounge
          room={room}
          leave={leave}
          copyStatus={copyStatus}
          onCopy={async () => {
            try {
              await navigator.clipboard.writeText(
                new URL(roomPath, window.location.origin).href,
              );
              showCopyStatus("방 링크 복사됨");
            } catch {
              showCopyStatus("복사 실패");
            }
          }}
        />
      )}
    </main>
  );
}
