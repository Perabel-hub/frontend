"use client";
import "../lobby/lobby.css";
import { GomokuGame } from "../games/gomoku/gomoku-game";
import { PokerGame } from "../games/poker/poker-game";
import { LogoutButton } from "@/features/auth/logout-button";
import { RoomOptions } from "./room-options";
import Link from "next/link";
import { RoomChat } from "./room-chat";
import { RoomRoster } from "./room-roster";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Copy, LogOut, Spade, Grid3X3 } from "lucide-react";
import { useGameClient } from "../shared/room-provider";

function RoomSettings({ gomoku = false }: { gomoku?: boolean }) {
  if (gomoku)
    return (
      <>
        <div className="arena-section-title">
          <h2>오목 규칙</h2>
        </div>
        <dl className="arena-settings">
          <div>
            <dt>오목판</dt>
            <dd>15 × 15</dd>
          </div>
          <div>
            <dt>대국 인원</dt>
            <dd>2명</dd>
          </div>
          <div>
            <dt>선공</dt>
            <dd>첫 번째 참가자 · 흑</dd>
          </div>
          <div>
            <dt>승리 조건</dt>
            <dd>5개 이상 연결 · 금수 없음</dd>
          </div>
          <div>
            <dt>대국자 퇴장</dt>
            <dd>기권패</dd>
          </div>
        </dl>
      </>
    );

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
          <dd>자유 금액 · 올인 · 사이드 팟</dd>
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
  const reduced = useReducedMotion();
  const entrance = {
    initial: reduced ? (false as const) : { opacity: 0, y: 12 },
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
      className={`pb-page pb-room-page ${playing ? `pb-game-page${room?.gameType === "gomoku" ? " gm-room-page" : ""}` : "arena-room"}`}
    >
      <header
        hidden={playing && room?.gameType === "gomoku"}
        className={playing ? "arena-playbar" : "arena-topbar"}
      >
        <span
          className="arena-wordmark"
          hidden={playing && room?.gameType === "gomoku"}
        >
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
                  showCopyStatus("방 링크 복사됨");
                } catch {
                  showCopyStatus("복사 실패");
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
            <summary>설정</summary>
            <div>
              {room.hostId === viewerId && (
                <button
                  className="secondary-button arena-stop-game"
                  disabled={pending || !connected}
                  onClick={() => void client.stopGame().catch(() => {})}
                >
                  게임 즉시 중단 · 대기방으로
                </button>
              )}
              <LogoutButton />
              <RoomSettings gomoku={room.gameType === "gomoku"} />
              <RoomRoster room={room} />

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
          <LogoutButton />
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
          {room.gameType === "gomoku" && room.gomoku ? (
            <GomokuGame key={room.gomoku.id} room={room} game={room.gomoku} />
          ) : (
            room.poker && <PokerGame room={room} game={room.poker} />
          )}
        </>
      ) : (
        <>
          <motion.div className="arena-title" {...entrance}>
            <div>
              <span className="arena-game-badge">
                {room.gameType === "gomoku" ? (
                  <Grid3X3 size={15} aria-hidden="true" />
                ) : (
                  <Spade size={15} aria-hidden="true" />
                )}
                {room.gameType === "gomoku" ? "오목" : "7홀덤"}
              </span>
              <h1>{room.name}</h1>
            </div>
            <button
              className="arena-exit"
              disabled={pending || !connected}
              onClick={() => void leave()}
            >
              <LogOut size={16} aria-hidden="true" />방 나가기
            </button>
          </motion.div>
          <div className="arena-layout">
            <motion.section
              className="arena-panel arena-center"
              aria-label="참가자와 관전자"
              {...entrance}
              transition={{ duration: 0.35, delay: reduced ? 0 : 0.08 }}
            >
              <RoomRoster room={room} />
            </motion.section>
            <motion.aside
              className="arena-panel arena-config"
              {...entrance}
              transition={{ duration: 0.35, delay: reduced ? 0 : 0.16 }}
            >
              <RoomSettings gomoku={room.gameType === "gomoku"} />
              <fieldset
                className="pb-game-select"
                disabled={pending || !connected || room.hostId !== viewerId}
              >
                <legend>게임 선택</legend>
                {(["gomoku", "poker"] as const).map((type) => (
                  <label key={type} data-selected={room.gameType === type}>
                    <input
                      type="radio"
                      name="roomGame"
                      checked={room.gameType === type}
                      onChange={() =>
                        void client.selectGame(type).catch(() => {})
                      }
                    />
                    <strong>{type === "gomoku" ? "오목" : "7홀덤"}</strong>
                    <small>{type === "gomoku" ? "2인 대국" : "2~7인"}</small>
                  </label>
                ))}
              </fieldset>
              <RoomOptions room={room} />
              <Link className="text-button" href="/">
                전체 로비 · 방 설정
              </Link>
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
                  <p>방장 시작 대기</p>
                )}
                {room.players.length < 2 && <small>최소 2명 필요</small>}
              </div>
              <RoomChat room={room} />
            </motion.aside>
          </div>
        </>
      )}
    </main>
  );
}
