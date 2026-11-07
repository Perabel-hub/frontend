"use client";
import { PokerGame } from "../games/poker/poker-game";
import { RoomOptions } from "./room-options";
import Link from "next/link";
import { RoomChat } from "./room-chat";
import { RoomRoster } from "./room-roster";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, LogOut, Pencil, Circle } from "lucide-react";
import { useGameClient } from "../shared/room-provider";
import { GomokuGame } from "../games/gomoku/gomoku-game";
import { DrawingSettingsDialog } from "../games/drawing/drawing-settings";
import { DrawingGame } from "../games/drawing/drawing-game";
import { defaultDrawingSettings, type GameRoom } from "../shared/types";

function RoomSettings({ room }: { room: GameRoom }) {
  const settings = room.drawingSettings ?? defaultDrawingSettings;
  return (
    <>
      <div className="arena-section-title">
        <h2>설정</h2>
        {room.gameType === "drawing" && <DrawingSettingsDialog room={room} />}
      </div>
      <dl className="arena-settings" key={room.gameType}>
        {room.gameType === "poker" ? (
          <>
            <div>
              <dt>시작 골드</dt>
              <dd>1,000 G</dd>
            </div>
            <div>
              <dt>라운드</dt>
              <dd>10</dd>
            </div>
            <div>
              <dt>참가 인원</dt>
              <dd>2–7명</dd>
            </div>
          </>
        ) : room.gameType === "gomoku" ? (
          <>
            <div>
              <dt>게임</dt>
              <dd>오목</dd>
            </div>
            <div>
              <dt>참가 인원</dt>
              <dd>2명</dd>
            </div>
            <div>
              <dt>보드</dt>
              <dd>15 × 15</dd>
            </div>
            <div>
              <dt>승리 조건</dt>
              <dd>5목 이상</dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>라운드</dt>
              <dd>
                {settings.rounds}
                <small>ROUND</small>
              </dd>
            </div>
            <div>
              <dt>그리기 시간</dt>
              <dd>
                {settings.drawSeconds}
                <small>초</small>
              </dd>
            </div>
            <div>
              <dt>제시어 입력</dt>
              <dd>
                {settings.wordSeconds}
                <small>초</small>
              </dd>
            </div>
          </>
        )}
      </dl>
    </>
  );
}
export function PerabelRoom({
  roomCode,
  game = false,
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
  const roomPath = `/rooms/${encodeURIComponent(roomCode)}`;
  const connected = status === "connected";
  const room = currentRoom?.roomCode === roomCode ? currentRoom : null;
  const playing = room?.status === "playing";
  useEffect(() => {
    if (!connected || !room) return;
    if (room.status === "playing" && !game) router.replace(`${roomPath}/game`);
    if (room.status === "watting" && game) router.replace(roomPath);
  }, [connected, room, game, roomPath, router]);
  async function leave() {
    try {
      await client.leave();
      router.push("/");
    } catch {}
  }
  return (
    <main
      className={`pb-page pb-room-page ${playing ? "pb-game-page" : "arena-room"}`}
    >
      <header className={playing ? "arena-playbar" : "arena-topbar"}>
        <span className="arena-wordmark">
          PERABEL<span> / {playing ? "LIVE" : "LOBBY"}</span>
        </span>
        {room && (
          <div className="arena-invite">
            <button
              aria-label={`방 코드 ${room.roomCode}, 방 링크 복사`}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    new URL(roomPath, window.location.origin).href,
                  );
                  setCopyStatus("방 링크 복사됨");
                } catch {
                  setCopyStatus("복사에 실패했어요.");
                }
              }}
            >
              <span>ROOM</span>
              <strong>{room.roomCode}</strong>
              <Copy size={14} />
            </button>
            <span role="status">{copyStatus}</span>
          </div>
        )}
        {playing && room ? (
          <details className="arena-live-menu">
            <summary>방 관리 · {room.spectatorIds?.length ?? 0}명 관전</summary>
            <div>
              <RoomSettings room={room} />
              <RoomRoster room={room} />
              {room.hostId === viewerId && (
                <button
                  className="secondary-button"
                  disabled={pending || !connected}
                  onClick={() => void client.stopGame().catch(() => {})}
                >
                  대기방으로
                </button>
              )}
              <button
                className="arena-exit"
                disabled={pending || !connected}
                onClick={() => void leave()}
              >
                <LogOut size={16} />방 나가기
              </button>
            </div>
          </details>
        ) : (
          <span />
        )}
      </header>
      {error && (
        <div className="pb-alert" role="alert">
          {error}
        </div>
      )}
      {status === "closed" && (
        <button className="secondary-button" onClick={client.reconnect}>
          다시 연결
        </button>
      )}
      {!room ? (
        <section className="arena-missing">
          <h1>{error ? "방에 입장하지 못했어요" : "입장 중"}</h1>
          <Link href="/">방 찾기로</Link>
        </section>
      ) : playing ? (
        <>
          {room.poker && <PokerGame room={room} game={room.poker} />}
          {room.gomoku && <GomokuGame room={room} game={room.gomoku} />}
          {room.game && (
            <DrawingGame key={room.game.turnId} room={room} game={room.game} />
          )}
        </>
      ) : (
        <>
          <div className="arena-title">
            <span>ROOM / {room.gameType === "gomoku" ? "02" : "01"}</span>
            <h1>{room.name}</h1>
          </div>
          <div className="arena-layout">
            <aside className="arena-panel arena-games">
              <h2>game</h2>
              <div className="arena-game-list">
                {(
                  [
                    ["drawing", "그림 맞히기"],
                    ["gomoku", "오목"],
                    ["poker", "7포커"],
                  ] as const
                ).map(([type, title]) => (
                  <motion.button
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.96 }}
                    key={type}
                    aria-pressed={(room.gameType ?? "drawing") === type}
                    disabled={room.hostId !== viewerId || pending || !connected}
                    onClick={() => void client.selectGame(type).catch(() => {})}
                  >
                    {type === "drawing" ? (
                      <Pencil size={28} />
                    ) : (
                      <Circle size={28} />
                    )}
                    <strong>{title}</strong>
                    <span>{type === "drawing" ? "01" : "02"}</span>
                  </motion.button>
                ))}
              </div>
              <button
                className="arena-exit"
                disabled={pending || !connected}
                onClick={() => void leave()}
              >
                <LogOut size={17} />방 나가기
              </button>
            </aside>
            <section
              className="arena-panel arena-center"
              aria-label="참가자와 관전자"
            >
              <RoomRoster room={room} />
              <RoomChat room={room} />
            </section>
            <aside className="arena-panel arena-config">
              <RoomSettings room={room} />
              <RoomOptions room={room} />
              <div className="arena-start">
                {room.hostId === viewerId ? (
                  <Button
                    className="arena-start-button h-auto rounded-2xl"
                    disabled={pending || !connected || room.players.length < 2}
                    onClick={() => void client.startGame().catch(() => {})}
                  >
                    게임 시작 <span>↗</span>
                  </Button>
                ) : (
                  <p>방장이 시작할 때까지 대기 중</p>
                )}
                {room.players.length < 2 && (
                  <small>참가자 2명이 필요해요</small>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
