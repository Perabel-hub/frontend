"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { ArrowUpRight, Check, Coins, Spade, Trophy, X } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import type { ConnectionStatus, GameRoom, PokerView } from "@/features/perabel/shared/types";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { GameResultDialog } from "@/features/perabel/shared/game-result-dialog";
import { memberName } from "@/features/perabel/shared/types";
import { GoldMotion } from "@/features/perabel/games/poker/gold-motion";
import { bettingOptions, tableOpponents } from "@/features/perabel/games/poker/betting";
import "@/features/perabel/games/poker/poker.css";
import "@/features/perabel/games/poker/poker-table.css";

const suits = ["♣", "♦", "♥", "♠"];
const suitNames = ["클로버", "다이아몬드", "하트", "스페이드"];
const ranks = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];
const format = (value: number) => value.toLocaleString("ko-KR");

function Gold({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const controls = animate(previous.current, value, {
      duration: reduced ? 0 : 0.45,
      ease: "easeOut",
      onUpdate: (next) => {
        previous.current = next;
        setDisplay(Math.round(next));
      },
    });
    return () => controls.stop();
  }, [value, reduced]);
  return <span className="pk-number">{format(display)}</span>;
}

function PlayingCard({
  card,
  index,
  folded,
}: {
  card: number | null;
  index: number;
  folded: boolean;
}) {
  const reduced = useReducedMotion();
  const hidden = card === null;
  const suit = hidden ? 0 : Math.floor(card / 13);
  return (
    <motion.div
      className={`pk-card ${!hidden && (suit === 1 || suit === 2) ? "pk-card-red" : ""}`}
      initial={reduced ? false : { opacity: 0, y: -35, scale: 0.8, rotate: -8 }}
      animate={{ opacity: folded ? 0.45 : 1, y: 0, scale: 1, rotate: 0 }}
      transition={{
        type: "spring",
        stiffness: 280,
        damping: 24,
        delay: reduced ? 0 : index * 0.065,
      }}
      whileHover={
        folded || reduced
          ? undefined
          : { y: -7, transition: { duration: 0.15 } }
      }
      role="img"
      aria-label={
        hidden ? "비공개 카드" : `${suitNames[suit]} ${ranks[card % 13]}`
      }
    >
      <motion.div
        className="pk-card-flipper"
        initial={{ rotateY: hidden ? 180 : 0 }}
        animate={{ rotateY: hidden ? 180 : 0 }}
        transition={{ duration: reduced ? 0 : 0.5 }}
      >
        <div className="pk-card-front" aria-hidden="true">
          {!hidden && (
            <>
              <span className="pk-card-corner">
                <b>{ranks[card % 13]}</b>
                <i>{suits[suit]}</i>
              </span>
              <span className="pk-card-pip">{suits[suit]}</span>
              <span className="pk-card-corner pk-card-corner-bottom">
                <b>{ranks[card % 13]}</b>
                <i>{suits[suit]}</i>
              </span>
            </>
          )}
        </div>
        <div className="pk-card-back" aria-hidden="true">
          <Spade size={20} fill="currentColor" />
        </div>
      </motion.div>
    </motion.div>
  );
}

function ChipStack({ amount }: { amount: number }) {
  const reduced = useReducedMotion();
  return (
    <div className="pk-chips" aria-hidden="true">
      {Array.from(
        { length: Math.min(5, Math.ceil(amount / 40)) },
        (_, index) => (
          <motion.i
            key={index}
            className={`pk-chip pk-chip-${index % 3}`}
            initial={reduced ? false : { y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: reduced ? 0 : index * 0.06,
              type: "spring",
              stiffness: 350,
              damping: 20,
            }}
            style={{ bottom: index * 4 }}
          />
        ),
      )}
    </div>
  );
}

function PlayerSeat({
  id,
  game,
  viewerId,
  now,
}: {
  id: string;
  game: PokerView;
  viewerId: string;
  now: number | null;
}) {
  const reduced = useReducedMotion();
  const mine = id === viewerId;
  const index = game.players.indexOf(id);
  const folded = game.folded.includes(id);
  const playing = game.phase === "betting";
  const active = playing && game.turnId === id && !folded;
  const winner = !playing && game.winners.includes(id);
  const cards = game.hands[id] ?? [];
  const bet = game.bets[id] ?? 0;
  const state = winner
    ? "WINNER"
    : !cards.length
      ? "대기"
      : folded
        ? "폴드"
        : playing && game.gold[id] === 0
          ? "올인"
          : active
            ? "차례"
            : playing
              ? "대기"
              : "공개";
  return (
    <motion.article
      layout={!reduced}
      data-player-id={id}
      className={`pk-seat ${mine ? "pk-seat-mine" : ""} ${active ? "pk-seat-active" : ""} ${folded ? "pk-seat-folded" : ""} ${winner ? "pk-seat-winner" : ""}`}
      aria-label={`${mine ? "나" : `플레이어 ${index + 1}`} · ${state}`}
    >
      <div className="pk-seat-identity">
        <div className={`pk-avatar pk-avatar-${index % 4}`}>
          {winner ? <Trophy size={20} /> : suits[index % 4]}
          {mine && <span>ME</span>}
        </div>
        <div className="pk-player-name">
          <strong>{mine ? "나" : `플레이어 ${index + 1}`}</strong>
          <span>
            <Coins size={12} />
            <Gold value={game.gold[id] ?? 0} />
            <small>G</small>
          </span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            className="pk-seat-status"
            key={state}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <i />
            {state}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="pk-hand" key={game.id}>
        {cards.map((card, i) => (
          <PlayingCard key={i} card={card} index={i} folded={folded} />
        ))}
        {!cards.length && <span className="pk-empty-hand">대기</span>}
      </div>
      <div className="pk-seat-bottom">
        <AnimatePresence mode="wait" initial={false}>
          <motion.strong
            key={`${game.id}-${game.street}-${bet}`}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -8 }}
          >
            {bet > 0 && (
              <>
                <span className="pk-mini-chip" />
                {format(bet)} G
              </>
            )}
          </motion.strong>
        </AnimatePresence>
      </div>
      {active && <TurnTimer endsAt={game.endsAt} now={now} />}
    </motion.article>
  );
}

function TurnTimer({ endsAt, now }: { endsAt: number; now: number | null }) {
  const bar = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const remaining = Math.max(
    0,
    Math.min(1, (endsAt - (now ?? endsAt - 30000)) / 30000),
  );
  useEffect(() => {
    if (!bar.current || reduced) return;
    const fraction = Math.max(0, Math.min(1, (endsAt - Date.now()) / 30000));
    const animation = animate(
      bar.current,
      { scaleX: [fraction, 0] },
      { duration: fraction * 30, ease: "linear" },
    );
    return () => animation.stop();
  }, [endsAt, reduced]);
  return (
    <div
      className={`pk-turn-timer ${remaining <= 1 / 6 ? "is-urgent" : ""}`}
      role="progressbar"
      aria-label="남은 턴 시간"
      aria-valuemin={0}
      aria-valuemax={30}
      aria-valuenow={Math.ceil(remaining * 30)}
    >
      <div
        ref={bar}
        style={{ width: reduced ? `${remaining * 100}%` : "100%" }}
      />
    </div>
  );
}

type PokerTableProps = {
  room: GameRoom;
  game: PokerView;
  viewerId: string;
  pending: boolean;
  status: ConnectionStatus;
  onAction: (
    id: string,
    action: "fold" | "call" | "raise",
    amount?: number,
  ) => Promise<unknown>;
  onReset: () => Promise<unknown>;
};

function BettingControls({
  game,
  viewerId,
  pending,
  onAction,
}: Pick<PokerTableProps, "game" | "viewerId" | "pending" | "onAction">) {
  const [percent, setPercent] = useState(25);
  const present = useIsPresent();
  const disabled = pending || !present;
  const { gold, call, minimum, amount, canRaise } = bettingOptions(
    game,
    viewerId,
    percent,
  );
  const minPercent = gold ? Math.ceil((minimum / gold) * 100) : 100;
  const act = (action: "fold" | "call" | "raise") => {
    if (!disabled && Date.now() < game.endsAt)
      void onAction(
        game.id,
        action,
        action === "raise" ? amount : undefined,
      ).catch(() => {});
  };
  return (
    <div className="pk-betting-controls">
      <div className="pk-raise-picker">
        <div className="pk-raise-value">
          <label htmlFor="pk-raise-percent">베팅 금액</label>
          <strong>
            {format(amount)} G{" "}
            <small>{gold ? Math.round((amount / gold) * 100) : 0}%</small>
          </strong>
        </div>
        <input
          id="pk-raise-percent"
          type="range"
          aria-label="보유 골드 중 베팅 비율"
          min={minPercent}
          max={100}
          step={1}
          value={Math.max(percent, minPercent)}
          disabled={disabled || !canRaise}
          onChange={(event) => setPercent(Number(event.target.value))}
        />
        <div className="pk-raise-presets">
          {[
            { label: "최소", value: 0 },
            { label: "25%", value: 25 },
            { label: "50%", value: 50 },
            { label: "75%", value: 75 },
            { label: "올인", value: 100 },
          ].map(({ label, value }) => (
            <button
              key={value}
              disabled={disabled || !canRaise}
              onClick={() => setPercent(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="pk-bet-buttons">
        <button
          className="pk-action pk-fold"
          disabled={disabled}
          onClick={() => act("fold")}
        >
          <X size={16} />
          폴드
        </button>
        <button
          className="pk-action pk-call"
          disabled={disabled}
          onClick={() => act("call")}
        >
          <Check size={16} />
          <span>
            {call ? (gold <= call ? "올인 콜" : "콜") : "체크"}
            {call > 0 && <small>{format(Math.min(call, gold))} G</small>}
          </span>
        </button>
        <button
          className="pk-action pk-raise"
          disabled={disabled || !canRaise}
          onClick={() => act("raise")}
        >
          <ArrowUpRight size={17} />
          <span>
            {amount === gold ? "올인" : "레이즈"}
            <small>{format(amount)} G</small>
          </span>
        </button>
      </div>
    </div>
  );
}

const positions: Record<number, number[][]> = {
  1: [[50, 14]],
  2: [
    [27, 15],
    [73, 15],
  ],
  3: [
    [16, 30],
    [50, 13],
    [84, 30],
  ],
  4: [
    [14, 38],
    [34, 14],
    [66, 14],
    [86, 38],
  ],
  5: [
    [12, 51],
    [23, 19],
    [50, 12],
    [77, 19],
    [88, 51],
  ],
  6: [
    [12, 54],
    [18, 25],
    [40, 12],
    [63, 12],
    [83, 25],
    [88, 54],
  ],
  7: [
    [12, 54],
    [18, 25],
    [40, 12],
    [63, 12],
    [83, 25],
    [88, 54],
    [50, 86],
  ],
};

export function PokerTable({
  room,
  game,
  viewerId,
  pending,
  status,
  onAction,
  onReset,
}: PokerTableProps) {
  const table = useRef<HTMLElement>(null);
  const [now, setNow] = useState<number | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  const reconnectDeadline = Math.min(...Object.values(room.disconnected ?? {}));
  const paused = Number.isFinite(reconnectDeadline);
  const betting = game.phase === "betting";
  const finished = game.phase === "finished";
  const seated = game.players.includes(viewerId);
  const myTurn =
    !paused &&
    betting &&
    seated &&
    game.turnId === viewerId &&
    !game.folded.includes(viewerId) &&
    status === "connected" &&
    now !== null &&
    now < game.endsAt;
  const opponents = tableOpponents(game.players, viewerId);
  const pot = Object.values(game.contributed).reduce((a, b) => a + b, 0);
  const label = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${game.players.indexOf(id) + 1}`;
  const seat = (id: string) => (
    <PlayerSeat id={id} game={game} viewerId={viewerId} now={now} />
  );
  let side = 0;

  return (
    <section
      ref={table}
      className="pk-game pk-immersive"
      data-turn={finished ? "finished" : paused || status !== "connected" ? "paused" : !seated ? "spectating" : betting && game.turnId === viewerId && !game.folded.includes(viewerId) ? "mine" : "opponent"}
      aria-label="7홀덤 게임"
    >
      <GoldMotion game={game} table={table} />
      {paused && (
        <div className="pk-reconnect-banner" role="status">
          참가자의 재접속을 기다리고 있어요 ·{" "}
          {Math.max(
            0,
            Math.ceil(
              (reconnectDeadline - (now ?? reconnectDeadline - 60_000)) / 1000,
            ),
          )}
          초 남음 · 대국 일시 정지
        </div>
      )}
      <div
        className="pk-table-scene"
        data-player-count={game.players.length}
        role="region"
        aria-label="홀덤 테이블"
      >
        <span className="pk-round-tag">ROUND {game.round} / 10</span>
        {status !== "connected" && (
          <span className="pk-connection-status" role="status">
            {status === "closed" ? "연결 끊김" : "재연결 중"}
          </span>
        )}
        <div className="pk-oval" aria-hidden="true">
          <Spade size={110} strokeWidth={0.5} />
        </div>
        {opponents.map((id, index) => {
          const [x, y] = positions[opponents.length][index];
          return (
            <div
              key={id}
              className="pk-away-seat"
              data-seat-index={index}
              style={
                { "--seat-x": `${x}%`, "--seat-y": `${y}%` } as CSSProperties
              }
            >
              {seat(id)}
            </div>
          );
        })}
        <div className="pk-center-board">
          <div className="pk-pot">
            <div
              className="pk-pot-amount"
              aria-label={`전체 팟 ${format(pot)} 골드`}
            >
              <ChipStack amount={pot} />
              <strong>
                <Gold value={pot} />
                <small>G</small>
              </strong>
            </div>
            {game.pots && game.pots.length > 1 && (
              <div className="pk-pots" aria-label="팟별 금액">
                {game.pots.map((entry, index) => (
                  <span
                    key={index}
                    title={entry.eligibleIds.map(label).join(", ")}
                  >
                    {entry.refund
                      ? betting
                        ? "미콜"
                        : "반환"
                      : side++ === 0
                        ? "메인"
                        : `사이드 ${side - 1}`}{" "}
                    <b>{format(entry.amount)} G</b>
                    {entry.winnerIds.length > 0 && (
                      <small>{entry.winnerIds.map(label).join(", ")}</small>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="pk-community-hand" aria-label="공용 카드">
            {Array.from({ length: 5 }, (_, index) =>
              game.community[index] !== undefined ? (
                <PlayingCard
                  key={`${game.id}-${index}`}
                  card={game.community[index]}
                  index={index}
                  folded={false}
                />
              ) : (
                <div
                  key={index}
                  className="pk-community-slot"
                  role="img"
                  aria-label="공용 카드 공개 전"
                >
                  <Spade size={18} />
                </div>
              ),
            )}
          </div>
          {!betting && (
            <motion.div
              key={`${game.id}-${game.phase}`}
              className="pk-round-result"
              role="status"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Trophy size={17} />
              <strong>
                {game.winners.map(label).join(", ") || "라운드 종료"}
                {game.winners.length > 0 && " 승리"}
              </strong>
            </motion.div>
          )}
        </div>
        {seated && <div className="pk-home-seat">{seat(viewerId)}</div>}
      </div>
      <AnimatePresence initial={false}>
        {myTurn && (
          <motion.div
            key={`${game.id}-${game.endsAt}`}
            className="pk-action-dock"
            initial={reduced ? false : { height: 0, opacity: 0, y: 30 }}
            animate={{ height: "auto", opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: reduced ? 0 : 30 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
          >
            <BettingControls
              game={game}
              viewerId={viewerId}
              pending={pending}
              onAction={onAction}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {finished && (
        <button
          className="pk-finish-return"
          disabled={pending || status !== "connected"}
          onClick={() => void onReset().catch(() => {})}
        >
          대기실로
        </button>
      )}
      <GameResultDialog gameId={game.id} finished={finished && status === "connected"} players={game.players} winnerIds={game.winners} result={game.result} room={room} viewerId={viewerId} canReturn={!pending && status === "connected"} onReturn={onReset}>
        <ol className="game-result-ranking" aria-label="최종 골드 순위">
          {[...game.players].sort((a, b) => game.gold[b] - game.gold[a]).map((id) => <li key={id} data-mine={id === viewerId}>
            <span>{1 + game.players.filter(other => game.gold[other] > game.gold[id]).length}</span>
            <strong>{memberName(room, id)}{id === viewerId ? " (나)" : ""}</strong>
            <span>{format(game.gold[id])} G</span>
          </li>)}
        </ol>
      </GameResultDialog>
    </section>
  );
}

export function PokerGame({ room, game }: { room: GameRoom; game: PokerView }) {
  const { viewerId, client, pending, status } = useGameClient();
  return (
    <MatchRoomShell room={room} players={game.players} turnId={game.turnId} finished={game.phase === "finished"}
      summary={<><strong>ROUND {game.round} / 10</strong><span>{game.phase === "finished" ? "대국 종료" : game.phase === "betting" ? "베팅 진행 중" : "라운드 결과"}</span></>}>
    <PokerTable
      room={room}
      game={game}
      viewerId={viewerId}
      pending={pending}
      status={status}
      onAction={client.pokerAction}
      onReset={client.returnToRoom}
    />
    </MatchRoomShell>
  );
}
