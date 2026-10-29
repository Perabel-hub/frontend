"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Crown, Layers3, Users } from "lucide-react";
import { useGameClient } from "./room-provider";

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
  const roomPath = `/perabel/rooms/${encodeURIComponent(roomCode)}`;
  const connected = status === "connected";
  const room = currentRoom?.roomCode === roomCode ? currentRoom : null;

  useEffect(() => {
    if (!connected || !room) return;
    if (room.status === "playing" && !game) router.replace(`${roomPath}/game`);
    if (room.status === "watting" && game) router.replace(roomPath);
  }, [connected, room, game, roomPath, router]);

  async function leave() {
    try {
      await client.leave();
      router.push("/perabel/lobby");
    } catch {
      /* The shared client displays the server error. */
    }
  }

  return (
    <main className="pb-page">
      <div className="pb-room-navigation">
        {room ? (
          <button
            className="text-button"
            disabled={pending || !connected}
            onClick={() => void leave()}
          >
            <ArrowLeft size={16} />방 나가기 · 로비로
          </button>
        ) : (
          <Link href="/perabel/lobby" className="text-button">
            <ArrowLeft size={16} />
            로비로 돌아가기
          </Link>
        )}
        <span
          className={`pb-badge ${connected ? "pb-badge-green" : ""}`}
          role="status"
        >
          {
            {
              connecting: "방에 연결 중",
              connected: "실시간 연결됨",
              reconnecting: "재연결 중 · 조작 일시 중지",
              closed: "연결 종료",
            }[status]
          }
        </span>
      </div>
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
        <section className="pb-panel pb-empty">
          <Layers3 size={38} />
          <h1>
            {error ? "방에 입장하지 못했어요" : "테이블에 입장하고 있어요"}
          </h1>
          <p>서버에서 참가자 정보를 받으면 대기방이 표시됩니다.</p>
          {connected && !pending && (
            <button
              className="secondary-button"
              onClick={() => void client.join(roomCode).catch(() => {})}
            >
              입장 다시 시도
            </button>
          )}
        </section>
      ) : (
        <>
          <header className="pb-room-heading">
            <p className="pb-eyebrow">
              {game && room.status === "playing"
                ? "GAME TABLE"
                : "WAITING ROOM"}
            </p>
            <h1>{room.name}</h1>
            <p className="pb-room-meta">초대할 친구에게 방 코드를 알려주세요: <strong>{room.roomCode}</strong></p>
            <p className="pb-description">함께할 플레이어를 기다려주세요.</p>
          </header>
          <div className="pb-table-layout">
            <section className="pb-panel" aria-labelledby="pb-players-title">
              <div className="pb-section-heading">
                <h2 id="pb-players-title">테이블의 플레이어</h2>
                <span className="pb-room-meta">
                  <Users size={16} />
                  {room.players.length} / {room.maxPlayer}
                </span>
              </div>
              <ul className="pb-seats">
                {Array.from({ length: room.maxPlayer }, (_, index) => {
                  const playerId = room.players[index];
                  return (
                    <li
                      key={playerId ?? `empty-${index}`}
                      className={`pb-seat ${playerId ? "" : "pb-seat-empty"}`}
                    >
                      <div className="pb-avatar" aria-hidden="true">
                        {playerId ? index + 1 : <Users size={24} />}
                      </div>
                      {playerId ? (
                        <>
                          <h3>
                            {playerId === viewerId
                              ? "나"
                              : `플레이어 ${index + 1}`}
                          </h3>
                          <p className="pb-seat-role">
                            {playerId === room.hostId ? (
                              <>
                                <Crown size={13} />
                                방장
                              </>
                            ) : (
                              "플레이어"
                            )}
                          </p>
                          <p className="pb-player-id" title={playerId}>
                            {playerId}
                          </p>
                          <span className="pb-badge pb-badge-green">
                            참여 중
                          </span>
                        </>
                      ) : (
                        <>
                          <h3>빈자리</h3>
                          <p>다음 플레이어를 기다려요</p>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
              {game && room.status === "playing" && (
                <div className="pb-game-table">
                  <Layers3 size={42} />
                  <h2>Perabel 게임 테이블</h2>
                  <p>게임 규칙·턴·보드 UI를 이 영역에 연결하면 됩니다.</p>
                </div>
              )}
            </section>
            <aside className="pb-panel pb-ready-panel">
              <p className="pb-eyebrow">YOUR TABLE</p>
              <h2>함께 시작할 준비</h2>
              <p>
                참가자 {room.players.length} / {room.maxPlayer}명
              </p>
              <p className="pb-ready-help">
                현재 서버는 방 생성·조회·입장·퇴장을 지원합니다. 레디와 게임
                시작은 서버 이벤트가 추가되면 연결됩니다.
              </p>
              <button className="secondary-button" disabled>
                준비 완료 · 연동 예정
              </button>
              {room.hostId === viewerId && (
                <button className="primary-button" disabled>
                  게임 시작 · 연동 예정
                </button>
              )}
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
