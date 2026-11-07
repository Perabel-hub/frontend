"use client";
import { PokerGame } from "../games/poker/poker-game";
import { RoomOptions } from "./room-options";
import Link from "next/link";
import { RoomChat } from "./room-chat";
import { RoomRoster } from "./room-roster";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Copy, LogOut, Spade } from "lucide-react";
import { useGameClient } from "../shared/room-provider";

function RoomSettings() {
  return (
    <>
      <div className="arena-section-title">
        <h2>홀덤 규칙</h2>
      </div>
      <dl className="arena-settings">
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
          <dd>2~7명</dd>
        </div>
        <div>
          <dt>카드</dt>
          <dd>개인 2장 + 공용 5장</dd>
        </div>
        <div>
          <dt>베팅</dt>
          <dd>프리플롭 · 플롭 · 턴 · 리버</dd>
        </div>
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
  const reduced = useReducedMotion();
  const entrance = {
    initial: reduced ? false as const : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35 },
  };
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
              <RoomSettings />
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
        <>{room.poker && <PokerGame room={room} game={room.poker} />}</>
      ) : (
        <>
          <motion.div className="arena-title" {...entrance}>
            <span>7 HOLD’EM / ROOM</span>
            <h1>{room.name}</h1>
            <p>자리를 정하고, 준비가 되면 한 판을 시작하세요.</p>
          </motion.div>
          <div className="arena-layout">
            <motion.aside className="arena-panel arena-games" {...entrance}>
              <h2>오늘의 게임</h2>
              <div className="arena-game-list">
                <motion.div
                  className="arena-holdem-card"
                  whileHover={reduced ? undefined : { y: -3 }}
                >
                  <Spade size={28} />
                  <strong>7홀덤</strong>
                  <span>개인 카드 2장으로 시작하는 홀덤</span>
                  <small>2~7명 · 개인 2장 + 공용 5장</small>
                </motion.div>
              </div>
              <button
                className="arena-exit"
                disabled={pending || !connected}
                onClick={() => void leave()}
              >
                <LogOut size={17} />방 나가기
              </button>
            </motion.aside>
            <motion.section
              className="arena-panel arena-center"
              aria-label="참가자와 관전자"
              {...entrance}
              transition={{ duration: 0.35, delay: reduced ? 0 : 0.08 }}
            >
              <RoomRoster room={room} />
              <RoomChat room={room} />
            </motion.section>
            <motion.aside
              className="arena-panel arena-config"
              {...entrance}
              transition={{ duration: 0.35, delay: reduced ? 0 : 0.16 }}
            >
              <RoomSettings />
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
            </motion.aside>
          </div>
        </>
      )}
    </main>
  );
}
