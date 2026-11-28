"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Menu, MessageCircle, ArrowLeft, Flag, Undo2, Check, History, LogOut, Clock3, Target, Trophy, Unplug, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { useRoomChatUnread } from "@/features/perabel/room/use-room-chat-unread";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { memberName } from "@/features/perabel/shared/types";
import type { GameRoom, GomokuView } from "@/features/perabel/shared/types";
import { GomokuDrawer } from "@/features/perabel/games/gomoku/gomoku-drawer";
import { GomokuBoard } from "@/features/perabel/games/gomoku/gomoku-board";
import { formatGomokuClock, gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import "@/features/perabel/games/gomoku/gomoku.css";
import "@/features/perabel/games/gomoku/gomoku-wood.css";
import "@/features/perabel/games/gomoku/gomoku-responsive.css";

export function GomokuGame({ room, game }: { room: GameRoom; game: GomokuView }) {
  const { viewerId, client, pending, status } = useGameClient();
  const router = useRouter();
  const { profile } = useRoomProfile();
  const reduced = useReducedMotion();
  const size = game.size ?? 15;
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, size);
  const [drawer, setDrawer] = useState<"menu" | "chat" | null>(null);
  const unreadChat = useRoomChatUnread(client, drawer === "chat");
  const [numbers, setNumbers] = useState(false);
  const confirmPlacement = useTouchDevice();
  const [panel, setPanel] = useState<"history" | "return" | "leave" | "resign" | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const finished = game.phase === "finished";
  const deadline = Math.min(...Object.values(room.disconnected ?? {}));
  const paused = Number.isFinite(deadline);
  const connectionBlocked = !finished && (paused || status !== "connected");
  const turnSeconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const clockRunning = !finished && (paused || (status === "connected" && turnSeconds > 0 && !!game.endsAt));
  useEffect(() => {
    if (!clockRunning) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [clockRunning]);
  const spectator = !game.players.includes(viewerId);
  const actionCount = 3 + Number(!finished && !spectator) + Number(!finished && !spectator && game.allowUndo) + Number(finished || room.hostId === viewerId);
  const desktopActions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = desktopActions.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const updateColumns = () => {
      const menu = element.querySelector("nav");
      if (!menu) return;
      const buttons = Array.from(menu.children).filter((child) => child.tagName === "BUTTON");
      const gap = parseFloat(getComputedStyle(menu).rowGap) || 0;
      const singleColumnHeight = buttons.reduce((height, button) => height + button.getBoundingClientRect().height, 0) + Math.max(0, buttons.length - 1) * gap;
      element.dataset.columns = element.clientHeight >= singleColumnHeight ? "1" : "2";
    };
    const observer = new ResizeObserver(updateColumns);
    observer.observe(element);
    updateColumns();
    return () => observer.disconnect();
  }, [finished, spectator, game.allowUndo, room.hostId, viewerId]);
  const myTurn = !finished && !paused && game.turnId === viewerId;
  const effectiveNow = paused ? deadline - 60_000 : now;
  const remaining = game.endsAt ? Math.min(turnSeconds, Math.max(0, Math.ceil((game.endsAt - effectiveNow) / 1000))) : turnSeconds;
  const unlimited = turnSeconds === 0;
  const canPlay = myTurn && (unlimited || remaining > 0) && !pending && status === "connected";
  async function undo(action: "request" | "accept" | "reject") {
    try {
      await client.gomokuUndo(game.id, game.moves.length, action);
    } catch {}
  }
  const last = game.moves.at(-1);
  const name = (id: string) => memberName(room, id, viewerId, profile.name);
  const won = game.winnerId === viewerId;
  const resultTitle = !game.winnerId ? "무승부" : spectator ? `${name(game.winnerId)} 승리` : won ? "승리!" : "패배";
  async function returnToRoom() {
    try {
      if (finished) await client.returnToRoom();
      else await client.stopGame();
      setPanel(null);
    } catch {}
  }
  const placeStone = useCallback((index: number) => client.gomokuMove(game.id, index % size, Math.floor(index / size), game.moves.length), [client, game.id, game.moves.length, size]);
  function openPanel(next: "history" | "return" | "leave" | "resign") {
    setDrawer(null);
    setPanel(next);
  }
  const sequenceToggle = (<label className="gm-sequence-toggle">
              <span>
                수순 표시<small>돌 위에 착수 순서를 표시합니다</small>
              </span>
              <input type="checkbox" aria-label="수순 표시" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} />
            </label>);
  const actions = (<nav className="gm-actions" aria-label="대국 메뉴">
            <GameSpectators room={room} />
            <button aria-label="착수 기록" onClick={() => openPanel("history")}>
              <History size={17} />
              <span>착수 기록</span>
            </button>
            {!finished && !spectator && (
              <>
                {game.allowUndo && (
                  <button
                    className="gm-undo"
                    aria-label="무르기 요청"
                    disabled={pending || paused || status !== "connected" || !!game.undoRequest || !game.moves.some((m) => m.stone === game.players.indexOf(viewerId) + 1)}
                    onClick={() => void undo("request")}
                  >
                    <Undo2 size={17} />
                    <span>{game.undoRequest?.playerId === viewerId ? "요청 중" : "무르기 요청"}</span>
                  </button>
                )}
                <button className="gm-surrender" aria-label="대국 포기" disabled={pending || status !== "connected"} onClick={() => openPanel("resign")}>
                  <Flag size={17} />
                  <span>포기</span>
                </button>
              </>
            )}
            {(finished || room.hostId === viewerId) && (
              <button
                aria-label={finished ? "대기실로" : "대기방"}
                disabled={pending || status !== "connected" || (!finished && paused)}
                onClick={() => (finished ? void returnToRoom() : openPanel("return"))}
              >
                <ArrowLeft size={17} />
                <span>대기방</span>
              </button>
            )}
            <button aria-label="방 나가기" onClick={() => openPanel("leave")}>
              <LogOut size={17} />
              <span>나가기</span>
            </button>
          </nav>);
  const detailEntrance = reduced ? false : { opacity: 0, y: 6 };
  const detailTransition = {
    duration: reduced ? 0 : 0.45,
    ease: "easeOut" as const,
  };
  return (
    <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
      <motion.section className="gm-game" data-my-turn={myTurn && status === "connected"} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
        <header className="gm-mobile-header">
          <h2 className="gm-mobile-room-title" title={room.name}>{room.name}</h2>
          <nav className="gm-mobile-toolbar" aria-label="오목 도구">
          <button type="button" aria-label="더보기" aria-haspopup="dialog" aria-expanded={drawer === "menu"} aria-controls={drawer === "menu" ? "gm-menu-drawer" : undefined} onClick={() => setDrawer(drawer === "menu" ? null : "menu")}>
            <Menu size={19} /><span>더보기</span>
          </button>
          <button type="button" aria-label="채팅" aria-describedby={unreadChat > 0 ? "gm-chat-unread" : undefined} aria-haspopup="dialog" aria-expanded={drawer === "chat"} aria-controls={drawer === "chat" ? "gm-chat-drawer" : undefined} onClick={() => setDrawer(drawer === "chat" ? null : "chat")}>
            <MessageCircle size={19} /><span>채팅</span>
            {unreadChat > 0 && <span id="gm-chat-unread" className="gm-chat-badge" role="status" aria-label={`안 읽은 채팅 ${unreadChat}개`}>{unreadChat}</span>}
          </button>
          </nav>
        </header>
        <aside className="gm-controls" aria-label="대국 정보와 메뉴">
          <header className="gm-controls-heading">
            <h2>{room.name}</h2>
          </header>
          <div className="gm-players">
            {game.players.map((id, i) => (
              <motion.div layout={!reduced} transition={{ layout: { duration: reduced ? 0 : 0.45 } }} key={id} className="gm-player" data-active={!finished && game.turnId === id && !paused}>
                <RoomAvatar id={id} number={i + 1} />
                <div className="gm-player-identity">
                  <span className="gm-player-stone" data-stone={i + 1} />
                  <strong>{name(id)}</strong>
                  <span className="gm-stone-name">{i === 0 ? "흑" : "백"}</span>
                </div>
                {!finished && (
                  <span
                    className="gm-player-clock"
                    data-active={game.turnId === id}
                    data-urgent={!unlimited && game.turnId === id && remaining <= 10 && !paused}
                    role="timer"
                    aria-label={unlimited ? `${name(id)} 착수 시간 무제한` : `${name(id)} 남은 착수 시간 ${game.turnId === id ? remaining : turnSeconds}초`}
                  >
                    <Clock3 size={12} aria-hidden="true" />
                    {unlimited ? "∞" : formatGomokuClock(game.turnId === id ? remaining : turnSeconds)}
                  </span>
                )}
                <motion.small
                  className="gm-turn-status"
                  key={`${game.turnId}:${paused}:${finished}:${room.disconnected?.[id] ?? 0}`}
                  initial={detailEntrance}
                  animate={{ opacity: 1, y: 0 }}
                  transition={detailTransition}
                  aria-live="polite"
                >
                  {room.disconnected?.[id]
                    ? "연결 끊김"
                    : paused
                      ? "재접속 대기"
                      : !finished && game.turnId === id
                        ? id === viewerId
                          ? "내 차례"
                          : "상대 차례"
                        : finished && game.winnerId === id
                          ? "승리"
                          : finished
                            ? "대국 종료"
                            : "대기 중"}
                </motion.small>
                {!finished && !unlimited && (
                  <span className="gm-time-track" data-active={game.turnId === id} data-urgent={game.turnId === id && remaining <= 10 && !paused}>
                    <span
                      style={{
                        width: `${(game.turnId === id ? remaining / turnSeconds : 1) * 100}%`,
                      }}
                    />
                  </span>
                )}
              </motion.div>
            ))}
          </div>
          <div className="gm-board-footer">
            <div className="gm-move-count">
              <span>진행 수</span>
              <motion.strong
                key={`${game.id}:${game.moves.length}`}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 1.06 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={detailTransition}
                aria-live="polite"
              >
                {game.moves.length}
                <small>수</small>
              </motion.strong>
            </div>
            <div className="gm-last-move">
              <span>
                <Target size={14} /> 마지막 수
              </span>
              <motion.div
                className="gm-last-move-value"
                key={`${game.id}:${game.moves.length}`}
                initial={detailEntrance}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...detailTransition, delay: reduced ? 0 : 0.06 }}
                aria-live="polite"
              >
                <strong>{last ? `${last.stone === 1 ? "흑" : "백"} ${coordinate(last.x, last.y)}` : "첫 수를 기다리는 중"}</strong>
                {last && <small>{game.moves.length}번째 착수</small>}
              </motion.div>
            </div>
            <div className="gm-desktop-sequence">{sequenceToggle}</div>
          </div>
          <div ref={desktopActions} className="gm-desktop-actions" style={{ "--gm-action-rows": Math.ceil(actionCount / 2) } as CSSProperties}>{actions}</div>
        </aside>
        <GomokuBoard game={game} canPlay={canPlay} numbers={numbers} confirmPlacement={confirmPlacement} showPlacement={!spectator && !finished} onMove={placeStone} />
        <aside className="gm-sidebar">
          <section className="gm-ad-slot" aria-label="광고 예정 공간" data-ad-placeholder>
            <span>광고</span>
          </section>
          <RoomChat room={room} />
        </aside>
        {drawer && (
          <GomokuDrawer key={drawer} id={drawer === "menu" ? "gm-menu-drawer" : "gm-chat-drawer"} title={drawer === "menu" ? "더보기" : "대국 채팅"} showHeading={drawer !== "menu"} onClose={() => setDrawer(null)}>
            {drawer === "menu" ? (
              <div className="gm-drawer-menu">
                <div className="gm-drawer-room"><strong>{room.name}</strong></div>
                <ul className="gm-drawer-players" aria-label="대국 플레이어">
                  {game.players.map((id, index) => (
                    <li key={id} data-player-id={id}>
                      <RoomAvatar id={id} number={index + 1} />
                      <strong title={name(id)}>{name(id)}</strong>
                    </li>
                  ))}
                </ul>
                {actions}
                {sequenceToggle}
              </div>
            ) : <div className="gm-sidebar gm-drawer-chat"><RoomChat room={room} /></div>}
          </GomokuDrawer>
        )}
        {panel === "resign" && !finished && (
          <GameDialog title="대국을 포기할까요?" onClose={() => setPanel(null)}>
            <p>상대의 승리로 대국이 끝납니다. 방에는 그대로 남아 결과를 확인할 수 있어요.</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setPanel(null)}>
                계속 두기
              </button>
              <button
                className="primary-button"
                disabled={pending || status !== "connected"}
                onClick={() =>
                  void client
                    .gomokuResign(game.id)
                    .then(() => setPanel(null))
                    .catch(() => {})
                }
              >
                포기하기
              </button>
            </div>
          </GameDialog>
        )}
        {!finished && !spectator && game.undoRequest && game.undoRequest.playerId !== viewerId && (
          <GameDialog title="상대가 무르기를 요청했어요" onClose={() => void undo("reject")}>
            <p>수락하면 상대의 마지막 수까지 되돌립니다. 요청 중에도 착수 시간은 흐릅니다.</p>
            <div className="dialog-actions">
              <button className="secondary-button" disabled={pending || paused || status !== "connected"} onClick={() => void undo("reject")}>
                거절
              </button>
              <button className="primary-button" disabled={pending || paused || status !== "connected"} onClick={() => void undo("accept")}>
                수락
              </button>
            </div>
          </GameDialog>
        )}
        {panel === "history" && (
          <GameDialog title="착수 기록" onClose={() => setPanel(null)}>
            <ol className="gm-moves">
              {game.moves
                .map((m, i) => ({ ...m, number: i + 1 }))
                .reverse()
                .map((m) => (
                  <li key={m.number}>
                    <span>{String(m.number).padStart(2, "0")}</span>
                    <i className="gm-player-stone" data-stone={m.stone} />
                    <strong>{coordinate(m.x, m.y)}</strong>
                    {m.number === game.moves.length && <small>마지막</small>}
                  </li>
                ))}
            </ol>
            {!last && <p className="gm-empty">아직 둔 돌이 없어요.</p>}
          </GameDialog>
        )}
        {panel === "return" && (
          <GameDialog title="대국을 중단할까요?" onClose={() => setPanel(null)}>
            <p>진행 중인 판을 마치고 모두 대기방으로 돌아갑니다.</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setPanel(null)}>
                계속 두기
              </button>
              <button className="primary-button" disabled={pending || paused || status !== "connected"} onClick={() => void returnToRoom()}>
                대기방으로
              </button>
            </div>
          </GameDialog>
        )}
        {panel === "leave" && (
          <GameDialog title="방에서 나갈까요?" onClose={() => setPanel(null)}>
            <p>대국 중 직접 나가면 기권패로 처리됩니다. 잠시 연결이 끊긴 경우에는 1분 동안 복귀할 수 있어요.</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setPanel(null)}>
                취소
              </button>
              <button
                className="primary-button"
                disabled={pending || status !== "connected"}
                onClick={() =>
                  void client
                    .leave()
                    .then(() => router.push("/"))
                    .catch(() => {})
                }
              >
                방 나가기
              </button>
            </div>
          </GameDialog>
        )}
        {finished && !resultDismissed && (
          <GameDialog title="대국 결과" className={`gm-result ${won ? "is-win" : ""}`} onClose={() => setResultDismissed(true)}>
            <div className="gm-result-content">
              {won && !reduced && (
                <div className="gm-confetti" aria-hidden="true">
                  {Array.from({ length: 18 }, (_, i) => (
                    <motion.i
                      key={i}
                      style={
                        {
                          "--confetti-color": ["#2563eb", "#60a5fa", "#facc15", "#a78bfa"][i % 4],
                        } as CSSProperties
                      }
                      initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                      animate={{
                        opacity: 0,
                        x: Math.cos(i) * 160,
                        y: -90 + Math.sin(i) * 150,
                        rotate: i * 75,
                      }}
                      transition={{ duration: 1.6, delay: 0.15 }}
                    />
                  ))}
                </div>
              )}
              <motion.div
                className="gm-result-icon"
                initial={reduced ? false : { scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 240,
                  damping: 12,
                  delay: 0.1,
                }}
              >
                {!game.winnerId ? <Check size={36} /> : won || spectator ? <Trophy size={36} /> : <X size={36} />}
              </motion.div>
              <h3>{resultTitle}</h3>
              <p>{game.result}</p>
              <div className="dialog-actions">
                <button className="secondary-button" onClick={() => setResultDismissed(true)}>
                  판 살펴보기
                </button>
                <button className="primary-button" disabled={pending || status !== "connected"} onClick={() => void returnToRoom()}>
                  대기실로
                </button>
              </div>
            </div>
          </GameDialog>
        )}
        {connectionBlocked && (
          <GameDialog title="재접속 대기" className="gm-reconnect-dialog" dismissible={false} onClose={() => {}}>
            <div className="gm-reconnect-icon"><Unplug size={28} aria-hidden="true" /></div>
            <p className="gm-reconnect-description">
              {status !== "connected"
                ? status === "closed" ? "연결이 끊어졌어요. 다시 연결해 주세요." : "서버에 다시 연결하고 있어요."
                : `${game.players.filter((id) => room.disconnected?.[id]).map(name).join(", ") || "참가자"}님의 재접속을 기다리고 있어요.`}
            </p>
            <p>게임이 일시 정지되었습니다. 연결이 복구되면 자동으로 이어집니다.</p>
            {paused && <div className="gm-reconnect-countdown" role="timer" aria-label="재접속 남은 시간">
              <Clock3 size={18} aria-hidden="true" />
              <strong>{Math.min(60, Math.max(0, Math.ceil((deadline - now) / 1000)))}</strong><span>초</span>
            </div>}
            {status === "closed" && <div className="dialog-actions"><button className="primary-button" onClick={client.reconnect}>다시 연결</button></div>}
          </GameDialog>
        )}
      </motion.section>
    </RoomIdentity>
  );
}
