"use client";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type CSSProperties,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Flag,
  Undo2,
  Check,
  History,
  LogOut,
  Clock3,
  Target,
  Trophy,
  Unplug,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useGameClient } from "../../shared/room-provider";
import { useTouchDevice } from "../../shared/use-touch-device";
import {
  RoomAvatar,
  RoomIdentity,
  useRoomProfile,
} from "../../room/room-profile";
import { RoomChat } from "../../room/room-chat";
import { GameSpectators } from "../../shared/game-spectators";
import { GameDialog } from "../../shared/game-dialog";
import type { GameRoom, GomokuView } from "../../shared/types";
import "./gomoku.css";

const alphabet = "ABCDEFGHIJKLMNOPQRS";
export function GomokuGame({
  room,
  game,
}: {
  room: GameRoom;
  game: GomokuView;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const router = useRouter();
  const { profile } = useRoomProfile();
  const reduced = useReducedMotion();
  const size = game.size ?? 15;
  const coordinate = (x: number, y: number) => `${alphabet[x]}${size - y}`;
  const [numbers, setNumbers] = useState(false);
  const confirmPlacement = useTouchDevice();
  const [candidate, setCandidate] = useState<{
    index: number;
    gameId: string;
    moveNumber: number;
  } | null>(null);
  const [focus, setFocus] = useState(Math.floor((size * size) / 2));
  const [panel, setPanel] = useState<
    "history" | "return" | "leave" | "resign" | null
  >(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const board = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);
  const handledPointer = useRef(false);
  const finished = game.phase === "finished";
  const deadline = Math.min(...Object.values(room.disconnected ?? {}));
  const paused = Number.isFinite(deadline);
  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [finished]);
  const spectator = !game.players.includes(viewerId);
  const myTurn = !finished && !paused && game.turnId === viewerId;
  const turnSeconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const effectiveNow = paused ? deadline - 60_000 : now;
  const remaining = game.endsAt
    ? Math.min(
        turnSeconds,
        Math.max(0, Math.ceil((game.endsAt - effectiveNow) / 1000)),
      )
    : turnSeconds;
  const clock = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const unlimited = turnSeconds === 0;
  const canPlay =
    myTurn &&
    (unlimited || remaining > 0) &&
    !pending &&
    status === "connected";
  const selected =
    confirmPlacement &&
    candidate &&
    candidate.gameId === game.id &&
    candidate.moveNumber === game.moves.length &&
    canPlay &&
    !game.board[candidate.index]
      ? candidate.index
      : null;
  function choose(index: number) {
    if (!canPlay || game.board[index]) return;
    if (confirmPlacement)
      setCandidate({ index, gameId: game.id, moveNumber: game.moves.length });
    else
      void client
        .gomokuMove(
          game.id,
          index % size,
          Math.floor(index / size),
          game.moves.length,
        )
        .catch(() => {});
  }
  function pointAt(event: PointerEvent<HTMLDivElement>) {
    if (!canPlay) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(
        size - 1,
        Math.floor(((event.clientX - rect.left) / rect.width) * size),
      ),
    );
    const y = Math.max(
      0,
      Math.min(
        size - 1,
        Math.floor(((event.clientY - rect.top) / rect.height) * size),
      ),
    );
    const index = y * size + x;
    setCandidate(
      game.board[index]
        ? null
        : { index, gameId: game.id, moveNumber: game.moves.length },
    );
  }
  async function undo(action: "request" | "accept" | "reject") {
    try {
      await client.gomokuUndo(game.id, game.moves.length, action);
    } catch {}
  }
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * size + last.x : -1;
  const name = (id: string) =>
    id === viewerId ? profile.name : `플레이어 ${game.players.indexOf(id) + 1}`;
  const won = game.winnerId === viewerId;
  const resultTitle = !game.winnerId
    ? "무승부"
    : spectator
      ? `${name(game.winnerId)} 승리`
      : won
        ? "승리!"
        : "패배";
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const x = index % size,
      y = Math.floor(index / size);
    const offsets: Record<string, number> = {
      ArrowLeft: y * size + Math.max(0, x - 1),
      ArrowRight: y * size + Math.min(size - 1, x + 1),
      ArrowUp: Math.max(0, y - 1) * size + x,
      ArrowDown: Math.min(size - 1, y + 1) * size + x,
      Home: y * size,
      End: y * size + size - 1,
    };
    const next = offsets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setFocus(next);
    board.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  }
  async function returnToRoom() {
    try {
      if (finished) await client.returnToRoom();
      else await client.stopGame();
      setPanel(null);
    } catch {}
  }
  const starPoints = [3, Math.floor(size / 2), size - 4];
  return (
    <RoomIdentity value={{ viewerId, profile }}>
      <motion.section
        className="gm-game"
        data-my-turn={myTurn && status === "connected"}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {(paused || status !== "connected") && (
          <div className="gm-connection-message" role="status">
            <Unplug size={15} />
            {status !== "connected"
              ? "재연결 중"
              : `재접속 대기 · ${Math.min(60, Math.max(0, Math.ceil((deadline - now) / 1000)))}초`}
          </div>
        )}
        <div className="gm-main">
          <div className="gm-players">
            {game.players.map((id, i) => (
              <div
                key={id}
                className="gm-player"
                data-active={!finished && game.turnId === id && !paused}
              >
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
                    data-urgent={
                      !unlimited &&
                      game.turnId === id &&
                      remaining <= 10 &&
                      !paused
                    }
                    role="timer"
                    aria-label={
                      unlimited
                        ? `${name(id)} 착수 시간 무제한`
                        : `${name(id)} 남은 착수 시간 ${game.turnId === id ? remaining : turnSeconds}초`
                    }
                  >
                    <Clock3 size={12} aria-hidden="true" />
                    {unlimited
                      ? "∞"
                      : clock(game.turnId === id ? remaining : turnSeconds)}
                  </span>
                )}
                <small>
                  {room.disconnected?.[id]
                    ? "연결 끊김"
                    : !finished && game.turnId === id
                      ? "차례"
                      : finished && game.winnerId === id
                        ? "승리"
                        : ""}
                </small>
                {!finished && !unlimited && (
                  <span
                    className="gm-time-track"
                    data-active={game.turnId === id}
                    data-urgent={
                      !unlimited &&
                      game.turnId === id &&
                      remaining <= 10 &&
                      !paused
                    }
                  >
                    <span
                      style={{
                        width: `${(game.turnId === id ? remaining / turnSeconds : 1) * 100}%`,
                      }}
                    />
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="gm-board-scroll">
            <div className="gm-board-surface">
              <div className="gm-board-frame">
                <div
                  className="gm-rows"
                  style={{ gridTemplateRows: `repeat(${size},1fr)` }}
                  aria-hidden="true"
                >
                  {Array.from({ length: size }, (_, i) => (
                    <span key={i}>{size - i}</span>
                  ))}
                </div>
                <div
                  ref={board}
                  className="gm-board"
                  style={{
                    gridTemplateColumns: `repeat(${size},minmax(0,1fr))`,
                  }}
                  role="group"
                  aria-label={`${size}×${size} 오목판. 방향키로 이동하고 Enter 또는 Space로 ${confirmPlacement ? "자리 선택 후 착수 버튼으로 확인" : "착수"}`}
                  data-can-play={canPlay}
                  data-touch={confirmPlacement}
                  onPointerDown={(event) => {
                    if (
                      !confirmPlacement ||
                      !canPlay ||
                      event.button !== 0 ||
                      activePointer.current !== null
                    )
                      return;
                    event.preventDefault();
                    activePointer.current = event.pointerId;
                    handledPointer.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    pointAt(event);
                  }}
                  onPointerMove={(event) => {
                    if (activePointer.current === event.pointerId)
                      pointAt(event);
                  }}
                  onPointerUp={(event) => {
                    if (activePointer.current !== event.pointerId) return;
                    pointAt(event);
                    activePointer.current = null;
                    if (event.currentTarget.hasPointerCapture(event.pointerId))
                      event.currentTarget.releasePointerCapture(
                        event.pointerId,
                      );
                  }}
                  onPointerCancel={() => {
                    activePointer.current = null;
                    setCandidate(null);
                  }}
                  data-next-stone={(game.moves.length % 2) + 1}
                >
                  <svg
                    className="gm-grid"
                    viewBox={`0 0 ${size} ${size}`}
                    aria-hidden="true"
                  >
                    {Array.from({ length: size }, (_, i) => (
                      <g key={i}>
                        <line
                          x1=".5"
                          y1={i + 0.5}
                          x2={size - 0.5}
                          y2={i + 0.5}
                        />
                        <line
                          x1={i + 0.5}
                          y1=".5"
                          x2={i + 0.5}
                          y2={size - 0.5}
                        />
                      </g>
                    ))}
                    {starPoints.flatMap((y) =>
                      starPoints.map((x) => (
                        <circle
                          key={`${x}-${y}`}
                          cx={x + 0.5}
                          cy={y + 0.5}
                          r=".065"
                        />
                      )),
                    )}
                  </svg>
                  {game.board.map((stone, index) => {
                    const x = index % size,
                      y = Math.floor(index / size),
                      move = stone
                        ? game.moves.findIndex((m) => m.x === x && m.y === y) +
                          1
                        : 0;
                    return (
                      <button
                        type="button"
                        className="gm-cell"
                        key={index}
                        tabIndex={focus === index ? 0 : -1}
                        data-selected={selected === index}
                        aria-pressed={selected === index}
                        aria-disabled={!canPlay || !!stone}
                        aria-label={`${coordinate(x, y)}${stone ? ` ${stone === 1 ? "흑" : "백"}, ${move}수${lastIndex === index ? ", 마지막 착수" : ""}` : " 빈 자리"}`}
                        onFocus={() => setFocus(index)}
                        onKeyDown={(e) => navigate(e, index)}
                        onClick={(event) => {
                          if (
                            confirmPlacement &&
                            handledPointer.current &&
                            event?.detail !== 0
                          )
                            return;
                          choose(index);
                        }}
                      >
                        {stone ? (
                          <motion.span
                            className="gm-stone"
                            data-stone={stone}
                            data-winning={game.winningCells.includes(index)}
                            initial={
                              reduced
                                ? false
                                : { scale: 0.4, opacity: 0, y: -10 }
                            }
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 480,
                              damping: 23,
                            }}
                          >
                            {numbers ? (
                              <span className="gm-move-number">{move}</span>
                            ) : lastIndex === index ? (
                              <span className="gm-last-dot" />
                            ) : null}
                            {lastIndex === index && (
                              <span className="gm-last-ring" />
                            )}
                          </motion.span>
                        ) : selected === index ? (
                          <span
                            className="gm-selected-stone"
                            data-stone={(game.moves.length % 2) + 1}
                          >
                            <span />
                          </span>
                        ) : (
                          <span className="gm-preview" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="gm-columns"
                  style={{ gridTemplateColumns: `repeat(${size},1fr)` }}
                  aria-hidden="true"
                >
                  {[...alphabet.slice(0, size)].map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {confirmPlacement && !spectator && !finished && (
            <div className="gm-placement" aria-label="착수 확인">
              <button
                className="gm-place-button"
                disabled={selected === null}
                onClick={() => {
                  if (selected === null) return;
                  void client
                    .gomokuMove(
                      game.id,
                      selected % size,
                      Math.floor(selected / size),
                      game.moves.length,
                    )
                    .then(() => setCandidate(null))
                    .catch(() => {});
                }}
              >
                <Check size={18} />
                {selected === null
                  ? "착수"
                  : `${coordinate(selected % size, Math.floor(selected / size))} 착수`}
              </button>
            </div>
          )}
          <div className="gm-board-footer">
            <span>
              <Target size={14} />
              {last
                ? `마지막 착수 ${last.stone === 1 ? "흑" : "백"} ${coordinate(last.x, last.y)}`
                : ""}
            </span>
            <span>{game.moves.length}수</span>
            <label>
              <input
                type="checkbox"
                checked={numbers}
                onChange={(e) => setNumbers(e.target.checked)}
              />
              수순 표시
            </label>
          </div>
        </div>
        <aside className="gm-sidebar">
          <nav className="gm-actions" aria-label="대국 메뉴">
            <GameSpectators room={room} />
            <button aria-label="착수 기록" onClick={() => setPanel("history")}>
              <History size={17} />
              <span>착수 기록</span>
            </button>
            {!finished && !spectator && (
              <>
                {game.allowUndo && (
                  <button
                    className="gm-undo"
                    aria-label="무르기 요청"
                    disabled={
                      pending ||
                      paused ||
                      status !== "connected" ||
                      !!game.undoRequest ||
                      !game.moves.some(
                        (m) => m.stone === game.players.indexOf(viewerId) + 1,
                      )
                    }
                    onClick={() => void undo("request")}
                  >
                    <Undo2 size={17} />
                    <span>
                      {game.undoRequest?.playerId === viewerId
                        ? "요청 중"
                        : "무르기"}
                    </span>
                  </button>
                )}
                <button
                  className="gm-surrender"
                  aria-label="대국 포기"
                  disabled={pending || status !== "connected"}
                  onClick={() => setPanel("resign")}
                >
                  <Flag size={17} />
                  <span>포기</span>
                </button>
              </>
            )}
            {(finished || room.hostId === viewerId) && (
              <button
                aria-label={finished ? "대기실로" : "대기방"}
                disabled={
                  pending || status !== "connected" || (!finished && paused)
                }
                onClick={() =>
                  finished ? void returnToRoom() : setPanel("return")
                }
              >
                <ArrowLeft size={17} />
                <span>{finished ? "대기실로" : "대기방"}</span>
              </button>
            )}
            <button aria-label="방 나가기" onClick={() => setPanel("leave")}>
              <LogOut size={17} />
            </button>
          </nav>
          <RoomChat room={room} />
        </aside>
        {panel === "resign" && !finished && (
          <GameDialog title="대국을 포기할까요?" onClose={() => setPanel(null)}>
            <p>
              상대의 승리로 대국이 끝납니다. 방에는 그대로 남아 결과를 확인할 수
              있어요.
            </p>
            <div className="dialog-actions">
              <button
                className="secondary-button"
                onClick={() => setPanel(null)}
              >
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
        {!finished &&
          !spectator &&
          game.undoRequest &&
          game.undoRequest.playerId !== viewerId && (
            <GameDialog
              title="상대가 무르기를 요청했어요"
              onClose={() => void undo("reject")}
            >
              <p>
                수락하면 상대의 마지막 수까지 되돌립니다. 요청 중에도 착수
                시간은 흐릅니다.
              </p>
              <div className="dialog-actions">
                <button
                  className="secondary-button"
                  disabled={pending || paused || status !== "connected"}
                  onClick={() => void undo("reject")}
                >
                  거절
                </button>
                <button
                  className="primary-button"
                  disabled={pending || paused || status !== "connected"}
                  onClick={() => void undo("accept")}
                >
                  수락
                </button>
              </div>
            </GameDialog>
          )}
        {panel === "history" && (
          <GameDialog title="착수 기록" onClose={() => setPanel(null)}>
            <ol className="gm-moves">
              {[...game.moves]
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
              <button
                className="secondary-button"
                onClick={() => setPanel(null)}
              >
                계속 두기
              </button>
              <button
                className="primary-button"
                disabled={pending || paused}
                onClick={() => void returnToRoom()}
              >
                대기방으로
              </button>
            </div>
          </GameDialog>
        )}
        {panel === "leave" && (
          <GameDialog title="방에서 나갈까요?" onClose={() => setPanel(null)}>
            <p>
              대국 중 직접 나가면 기권패로 처리됩니다. 잠시 연결이 끊긴 경우에는
              1분 동안 복귀할 수 있어요.
            </p>
            <div className="dialog-actions">
              <button
                className="secondary-button"
                onClick={() => setPanel(null)}
              >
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
          <GameDialog
            title="대국 결과"
            className={`gm-result ${won ? "is-win" : ""}`}
            onClose={() => setResultDismissed(true)}
          >
            <div className="gm-result-content">
              {won && !reduced && (
                <div className="gm-confetti" aria-hidden="true">
                  {Array.from({ length: 18 }, (_, i) => (
                    <motion.i
                      key={i}
                      style={
                        {
                          "--confetti-color": [
                            "#2563eb",
                            "#60a5fa",
                            "#facc15",
                            "#a78bfa",
                          ][i % 4],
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
                {!game.winnerId ? (
                  <Check size={36} />
                ) : won || spectator ? (
                  <Trophy size={36} />
                ) : (
                  <X size={36} />
                )}
              </motion.div>
              <h3>{resultTitle}</h3>
              <p>{game.result}</p>
              <div className="dialog-actions">
                <button
                  className="secondary-button"
                  onClick={() => setResultDismissed(true)}
                >
                  판 살펴보기
                </button>
                <button
                  className="primary-button"
                  disabled={pending || status !== "connected"}
                  onClick={() => void returnToRoom()}
                >
                  대기실로
                </button>
              </div>
            </div>
          </GameDialog>
        )}
      </motion.section>
    </RoomIdentity>
  );
}
