"use client";
import "@/features/perabel/lobby/lobby.css";
import { RoomLounge } from "@/features/perabel/room/room-lounge";
import dynamic from "next/dynamic";
import { gameDetails } from '@/features/perabel/shared/game-catalog';
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import Link from "next/link";
import { RoomRoster } from "@/features/perabel/room/room-roster";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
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
const BoardGame = dynamic(
  () => import("@/features/perabel/games/board/board-game").then((module) => module.BoardGame),
  { loading: GameLoading },
);

function RoomSettings({
  gomoku = false,
  turnSeconds = 60,
  boardSize = 15,
  forbidDoubleThree = true,
}: {
  gomoku?: boolean;
  turnSeconds?: number;
  boardSize?: number;
  forbidDoubleThree?: boolean;
}) {
  if (gomoku)
    return (
      <>
        <div className="arena-section-title">
          <h2>오목 규칙</h2>
        </div>
        <dl className="arena-settings">
          <div>
            <dt>오목판</dt>
            <dd>{boardSize} × {boardSize}</dd>
          </div>
          <div>
            <dt>한 수 제한 시간</dt>
            <dd>
              {turnSeconds === 0
                ? "무제한"
                : turnSeconds < 60
                  ? `${turnSeconds}초`
                  : turnSeconds % 60 === 0
                    ? `${turnSeconds / 60}분`
                    : `${Math.floor(turnSeconds / 60)}분 ${turnSeconds % 60}초`}
            </dd>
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
            <dd>5개 이상 연결 · {forbidDoubleThree ? "흑·백 3·3 금수" : "금수 없음"}</dd>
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
  const playing = room?.status === "playing" && !returned;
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
      <header
        hidden={!playing || room?.gameType === "gomoku"}
        className="arena-playbar"
      >
        {playing && room ? (
          <details className="arena-live-menu">
            <summary>설정</summary>
            <div>
              {room.poker?.phase === "finished" ||
              room.gomoku?.phase === "finished" || room.boardGame?.phase === "finished" ? (
                <button
                  className="secondary-button"
                  disabled={pending || !connected}
                  onClick={() => void client.returnToRoom().catch(() => {})}
                >
                  대기실로
                </button>
              ) : (
                room.hostId === viewerId && (
                  <button
                    className="secondary-button arena-stop-game"
                    disabled={pending || !connected}
                    onClick={() => void client.stopGame().catch(() => {})}
                  >
                    게임 즉시 중단 · 대기방으로
                  </button>
                )
              )}
              {room.boardGame ? <p>{gameDetails(room.gameType).rules}</p> : <RoomSettings
                gomoku={room.gameType === "gomoku"}
                turnSeconds={room.gomokuTurnSeconds}
                boardSize={room.boardSize}
                forbidDoubleThree={room.gomokuForbidDoubleThree}
              />}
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
        ) : null}
      </header>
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
          {room.boardGame ? <BoardGame key={room.boardGame.id} room={room} game={room.boardGame}/> : room.gameType === "gomoku" && room.gomoku ? (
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
