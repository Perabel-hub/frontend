"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Crown, Layers3, Users } from "lucide-react";
import { useGameClient } from "./room-provider";
import { DrawingGame } from "./drawing-game";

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
    <main
      className={`pb-page ${room?.status === "playing" ? "pb-game-page" : ""}`}
    >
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
            <p className="pb-room-meta">
              초대할 친구에게 방 코드를 알려주세요:{" "}
              <strong>{room.roomCode}</strong>
            </p>
            <p className="pb-description">
              {room.status === "playing"
                ? "한 명씩 그리고, 나머지 플레이어는 정답을 맞혀요."
                : "모두 준비를 마치면 방장이 게임을 시작할 수 있어요."}
            </p>
          </header>
          {room.status === "playing" && room.game && (
            <DrawingGame key={room.game.turnId} room={room} game={room.game} />
          )}
          {room.status === "watting" && (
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
                        className={`pb-seat ${!playerId ? "pb-seat-empty" : room.readyPlayerIds?.includes(playerId) ? "pb-seat-ready" : ""}`}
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
                            <span className="pb-badge pb-badge-green">
                              {room.readyPlayerIds?.includes(playerId)
                                ? "준비 완료"
                                : "준비 중"}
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
              </section>
              <aside className="pb-panel pb-ready-panel">
                <p className="pb-eyebrow">YOUR TABLE</p>
                <h2>함께 시작할 준비</h2>
                <p>
                  참가자 {room.players.length} / {room.maxPlayer}명 · 준비{" "}
                  {room.readyPlayerIds?.length ?? 0}명
                </p>
                <progress
                  value={room.readyPlayerIds?.length ?? 0}
                  max={room.players.length}
                  aria-label="준비 완료한 참가자 비율"
                />
                <p className="pb-ready-help">
                  최소 2명, 방장을 포함한 전원이 준비하면 시작할 수 있어요. 한
                  사람당 60초씩, 입장 순서대로 한 번씩 그립니다.
                </p>
                {room.readyPlayerIds === undefined && (
                  <p role="alert" className="pb-alert">
                    게임 서버 업데이트가 필요합니다. 최신 게임 서버를 실행해
                    주세요.
                  </p>
                )}
                {room.status === "watting" && (
                  <>
                    <button
                      className={
                        room.readyPlayerIds?.includes(viewerId)
                          ? "secondary-button"
                          : "primary-button"
                      }
                      aria-pressed={
                        room.readyPlayerIds?.includes(viewerId) ?? false
                      }
                      disabled={!connected || pending || !room.readyPlayerIds}
                      onClick={() =>
                        void client
                          .ready(!room.readyPlayerIds?.includes(viewerId))
                          .catch(() => {})
                      }
                    >
                      {room.readyPlayerIds?.includes(viewerId)
                        ? "준비 취소"
                        : "준비 완료"}
                    </button>
                    {room.hostId === viewerId && (
                      <button
                        className="primary-button"
                        disabled={
                          !connected ||
                          pending ||
                          room.players.length < 2 ||
                          !room.players.every((id) =>
                            room.readyPlayerIds?.includes(id),
                          )
                        }
                        onClick={() => void client.startGame().catch(() => {})}
                      >
                        게임 시작
                      </button>
                    )}
                    <p className="pb-ready-help" role="status">
                      {room.players.length < 2
                        ? "함께할 친구가 한 명 더 필요해요."
                        : room.players.every((id) =>
                              room.readyPlayerIds?.includes(id),
                            )
                          ? room.hostId === viewerId
                            ? "모두 준비됐어요. 게임을 시작해 주세요!"
                            : "모두 준비됐어요. 방장의 시작을 기다리고 있어요."
                          : "아직 준비하지 않은 플레이어를 기다리고 있어요."}
                    </p>
                  </>
                )}
              </aside>
            </div>
          )}
        </>
      )}
    </main>
  );
}
