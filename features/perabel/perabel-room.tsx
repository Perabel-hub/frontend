"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Copy,
  Crown,
  Eye,
  LogOut,
  Pencil,
  Circle,
  UserRound,
} from "lucide-react";
import { useGameClient } from "./room-provider";
import { GomokuGame } from "./gomoku-game";
import { DrawingSettingsDialog } from "./drawing-settings";
import { DrawingGame } from "./drawing-game";
import { defaultDrawingSettings, roomMembers, type GameRoom } from "./types";

function RoomRoster({ room }: { room: GameRoom }) {
  const { viewerId, client, pending, status } = useGameClient();
  const host = room.hostId === viewerId;
  const disabled = pending || status !== "connected";
  const members = roomMembers(room);
  function card(id: string, spectator = false) {
    return (
      <li className="arena-member" key={id}>
        <span className="arena-avatar">
          {spectator ? <Eye size={20} /> : <UserRound size={22} />}
        </span>
        <div className="arena-member-name">
          <strong>
            {id === viewerId ? "나" : `플레이어 ${members.indexOf(id) + 1}`}
          </strong>
          {id === room.hostId && (
            <span className="arena-host">
              <Crown size={12} /> 방장
            </span>
          )}
        </div>
        {host && id !== viewerId && (
          <details className="arena-member-menu">
            <summary aria-label={`플레이어 ${members.indexOf(id) + 1} 관리`}>
              •••
            </summary>
            <div>
              <button
                disabled={disabled}
                onClick={() => void client.transferHost(id).catch(() => {})}
              >
                방장 전달
              </button>
              <button
                className="arena-danger"
                disabled={disabled}
                onClick={() => void client.kick(id).catch(() => {})}
              >
                강퇴
              </button>
            </div>
          </details>
        )}
      </li>
    );
  }
  return (
    <div className="arena-roster">
      <div className="arena-roster-bar">
        <span>
          {room.players.length} /{" "}
          {room.gameType === "gomoku" ? 2 : room.maxPlayer}
        </span>
        {room.status === "watting" && (
          <button
            className="arena-role"
            disabled={
              disabled ||
              (!room.players.includes(viewerId) &&
                room.players.length >=
                  (room.gameType === "gomoku" ? 2 : room.maxPlayer))
            }
            onClick={() =>
              void client
                .changeRole(
                  room.players.includes(viewerId) ? "spectator" : "player",
                )
                .catch(() => {})
            }
          >
            {room.players.includes(viewerId) ? "관전으로 이동" : "게임 참가"}
          </button>
        )}
      </div>
      <ul className="arena-members">
        {room.players.map((id) => card(id))}
        {room.players.length === 0 && <li className="arena-vacant">빈자리</li>}
      </ul>
      <div className="arena-spectators-title">
        <Eye size={16} /> 관전 <span>{room.spectatorIds?.length ?? 0}</span>
      </div>
      <ul className="arena-members arena-spectators">
        {room.spectatorIds?.map((id) => card(id, true))}
      </ul>
    </div>
  );
}
function RoomSettings({ room }: { room: GameRoom }) {
  const settings = room.drawingSettings ?? defaultDrawingSettings;
  return (
    <>
      <div className="arena-section-title">
        <h2>설정</h2>
        {room.gameType !== "gomoku" && <DrawingSettingsDialog room={room} />}
      </div>
      <dl className="arena-settings" key={room.gameType}>
        {room.gameType === "gomoku" ? (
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
                  ] as const
                ).map(([type, title]) => (
                  <button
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
                  </button>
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
            </section>
            <aside className="arena-panel arena-config">
              <RoomSettings room={room} />
              <div className="arena-start">
                {room.hostId === viewerId ? (
                  <button
                    className="arena-start-button"
                    disabled={pending || !connected || room.players.length < 2}
                    onClick={() => void client.startGame().catch(() => {})}
                  >
                    게임 시작 <span>↗</span>
                  </button>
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
