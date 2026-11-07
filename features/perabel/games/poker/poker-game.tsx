"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowUpRight,
  Check,
  Coins,
  Eye,
  Layers3,
  ShieldCheck,
  Spade,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useGameClient } from "../../shared/room-provider";
import type { ConnectionStatus, GameRoom, PokerView } from "../../shared/types";
import "./poker.css";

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
const streets = ["프리플롭", "플롭", "턴", "리버"];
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
  seconds,
}: {
  id: string;
  game: PokerView;
  viewerId: string;
  seconds: number;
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
      ? "이번 라운드 대기"
      : folded
        ? "폴드"
        : playing && game.gold[id] === 0
          ? "올인"
          : active
            ? "생각 중"
            : playing
              ? "대기 중"
              : "공개";
  return (
    <motion.article
      layout
      className={`pk-seat ${mine ? "pk-seat-mine" : ""} ${active ? "pk-seat-active" : ""} ${folded ? "pk-seat-folded" : ""} ${winner ? "pk-seat-winner" : ""}`}
      aria-label={`${mine ? "나" : `플레이어 ${index + 1}`} · ${state}`}
    >
      <div className="pk-seat-identity">
        <div className={`pk-avatar pk-avatar-${index % 4}`}>
          {winner ? <Trophy size={20} /> : suits[index % 4]}
          {mine && <span>ME</span>}
        </div>
        <div className="pk-player-name">
          <strong>{mine ? "나의 자리" : `플레이어 ${index + 1}`}</strong>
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
        {!cards.length && (
          <span className="pk-empty-hand">다음 라운드를 기다리고 있어요</span>
        )}
      </div>
      <div className="pk-seat-bottom">
        <span>
          {mine && playing
            ? "나만 볼 수 있는 비공개 패 포함"
            : playing || folded
              ? "뒷면 카드는 비공개"
              : "패 공개"}
        </span>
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
      {active && (
        <div className={`pk-seat-time ${seconds <= 5 ? "pk-time-urgent" : ""}`}>
          <motion.div
            animate={{ scaleX: Math.max(0, Math.min(1, seconds / 30)) }}
            transition={{ duration: 0.25, ease: "linear" }}
          />
        </div>
      )}
    </motion.article>
  );
}

type PokerTableProps = {
  room: GameRoom;
  game: PokerView;
  viewerId: string;
  pending: boolean;
  status: ConnectionStatus;
  onAction: (id: string, action: "fold" | "call" | "raise") => Promise<unknown>;
  onReset: () => Promise<unknown>;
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
  const [now, setNow] = useState<number | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  const betting = game.phase === "betting";
  const finished = game.phase === "finished";
  const seated = game.players.includes(viewerId);
  const myTurn = betting && game.turnId === viewerId && seated;
  const seconds =
    now === null ? null : Math.max(0, Math.ceil((game.endsAt - now) / 1000));
  const canAct =
    myTurn &&
    status === "connected" &&
    !pending &&
    seconds !== null &&
    seconds > 0;
  const gold = game.gold[viewerId] ?? 0;
  const call = Math.max(0, game.currentBet - (game.bets[viewerId] ?? 0));
  const step = game.street < 2 ? 20 : 40;
  const pot = Object.values(game.contributed).reduce((a, b) => a + b, 0);
  const opponents = game.players.filter((id) => id !== viewerId);
  const label = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${game.players.indexOf(id) + 1}`;
  const winners = game.winners.map(label).join(", ");
  const connectionLabel =
    status === "connected"
      ? "LIVE TABLE"
      : status === "closed"
        ? "연결 끊김"
        : "재연결 중";
  const turnLabel =
    status !== "connected"
      ? "서버 연결을 기다리고 있어요"
      : !seated
        ? "관전 중이에요"
        : pending
          ? "처리 중이에요"
          : myTurn
            ? "당신의 선택은?"
            : `${label(game.turnId)}의 차례`;
  const act = (action: "fold" | "call" | "raise") => {
    if (canAct) void onAction(game.id, action).catch(() => {});
  };
  const seat = (id: string) => (
    <PlayerSeat
      key={id}
      id={id}
      game={game}
      viewerId={viewerId}
      seconds={seconds ?? 0}
    />
  );

  return (
    <section className="pk-game" aria-label="7홀덤 게임">
      <header className="pk-header">
        <div className="pk-brand">
          <div className="pk-brand-icon">
            <Spade size={25} fill="currentColor" />
          </div>
          <div>
            <span>PERABEL CARD CLUB</span>
            <h1 className="pk-title">
              7 Hold’em<span>세븐 홀덤</span>
            </h1>
          </div>
        </div>
        <div className="pk-session">
          <span
            className={`pk-live ${status === "connected" ? "is-connected" : ""}`}
          >
            <i />
            {connectionLabel}
          </span>
          <span>
            <Users size={14} />
            {game.players.length}명
          </span>
          <span>
            <Eye size={14} />
            {room.spectatorIds?.length ?? 0}
          </span>
        </div>
        <div className="pk-round">
          <span>ROUND</span>
          <strong>
            {String(game.round).padStart(2, "0")}
            <small> / 10</small>
          </strong>
        </div>
      </header>
      <div className="pk-stage-heading">
        <span>
          <ShieldCheck size={14} />
          개인 2장 + 공용 5장 · 최선의 5장으로 승부
        </span>
        <span>
          ANTE 10 <i /> LIMIT {step} G
        </span>
      </div>
      <div className="pk-table">
        <div className="pk-felt" aria-hidden="true">
          <span>PERABEL</span>
          <Spade size={120} strokeWidth={0.6} />
        </div>
        <div
          className={`pk-opponents pk-opponents-${Math.min(opponents.length, 3)}`}
        >
          {opponents.slice(0, 3).map(seat)}
        </div>
        <div className="pk-table-center">
          <div className="pk-deck" aria-hidden="true">
            <Spade size={23} fill="currentColor" />
          </div>
          <div className="pk-pot">
            <span className="pk-overline">
              {betting ? "TOTAL POT" : "ROUND POT · 정산 완료"}
            </span>
            <div className="pk-pot-amount">
              <ChipStack amount={pot} />
              <strong>
                <Gold value={pot} />
                <small>G</small>
              </strong>
            </div>
            <div
              className="pk-streets"
              aria-label={`현재 ${streets[game.street]} 단계`}
            >
              {streets.map((name, index) => (
                <span
                  key={name}
                  className={
                    index === game.street
                      ? "is-current"
                      : index < game.street
                        ? "is-done"
                        : ""
                  }
                >
                  {index < game.street ? <Check size={10} /> : <i />}
                  {name}
                </span>
              ))}
            </div>
          </div>
          <div
            className={`pk-clock ${seconds !== null && seconds <= 5 && betting ? "pk-time-urgent" : ""}`}
          >
            <span>
              {finished ? "FINISH" : betting ? "TURN TIME" : "NEXT ROUND"}
            </span>
            <strong>
              {finished ? (
                <Trophy size={26} />
              ) : seconds === null ? (
                "—"
              ) : (
                String(seconds).padStart(2, "0")
              )}
            </strong>
            <small>{finished ? "최종 결과" : "SECONDS"}</small>
          </div>
        </div>
        <div className="pk-community" aria-label="공용 카드">
          <span className="pk-overline">
            COMMUNITY CARDS · {streets[game.street]}
          </span>
          <div className="pk-community-hand">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="pk-community-position" key={index}>
                {game.community[index] !== undefined ? (
                  <PlayingCard
                    key={game.id}
                    card={game.community[index]}
                    index={index}
                    folded={false}
                  />
                ) : (
                  <div
                    className="pk-community-slot"
                    role="img"
                    aria-label={
                      index < 3
                        ? "플롭 공개 전"
                        : index === 3
                          ? "턴 공개 전"
                          : "리버 공개 전"
                    }
                  >
                    <Spade size={20} />
                  </div>
                )}
                <span>
                  {index < 3 ? "FLOP" : index === 3 ? "TURN" : "RIVER"}
                </span>
              </div>
            ))}
          </div>
        </div>
        {opponents.length > 3 && (
          <div
            className={`pk-opponents pk-opponents-${Math.min(opponents.length - 3, 3)}`}
          >
            {opponents.slice(3).map(seat)}
          </div>
        )}
        <AnimatePresence mode="wait">
          {!betting && (
            <motion.div
              key={`${game.id}-${game.phase}`}
              className="pk-result"
              role="status"
              initial={reduced ? false : { opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <Trophy size={20} />
              <div>
                <span>{finished ? "TABLE CHAMPION" : "ROUND WINNER"}</span>
                <strong>
                  {winners || "라운드 종료"}
                  {winners && " 승리"}
                </strong>
                <p>
                  {game.result}
                  {!finished && " · 잠시 후 다음 라운드가 시작돼요"}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {seated && <div className="pk-my-hand">{seat(viewerId)}</div>}
        {!seated && (
          <div className="pk-spectating">
            <Eye size={15} />
            관전 모드 · 플레이어의 공개 패를 볼 수 있어요
          </div>
        )}
      </div>
      <footer className="pk-controls">
        <div className="pk-decision">
          <span
            className={`pk-decision-dot ${myTurn && betting ? "is-mine" : ""}`}
          />
          <div>
            <strong role="status">
              {betting
                ? turnLabel
                : finished
                  ? "테이블 플레이가 끝났어요"
                  : "라운드 결과를 확인하세요"}
            </strong>
            <span>
              {betting
                ? !seated
                  ? "다음 게임은 대기방에서 참가할 수 있어요"
                  : myTurn
                    ? "시간이 끝나면 자동으로 폴드돼요"
                    : "상대의 선택을 기다려 주세요"
                : finished
                  ? "최종 보유 골드로 순위를 결정해요"
                  : "승리한 플레이어에게 팟을 분배했어요"}
            </span>
          </div>
        </div>
        {betting ? (
          <div className="pk-actions">
            <motion.button
              className="pk-action pk-fold"
              disabled={!canAct}
              whileTap={{ scale: 0.97 }}
              onClick={() => act("fold")}
            >
              <X size={16} />
              <span>
                폴드<small>이번 패 포기</small>
              </span>
            </motion.button>
            <motion.button
              className="pk-action pk-call"
              disabled={!canAct}
              whileTap={{ scale: 0.97 }}
              onClick={() => act("call")}
            >
              <Check size={17} />
              <span>
                {call ? (gold <= call ? "올인 콜" : "콜") : "체크"}
                <small>
                  {call
                    ? `${format(Math.min(call, gold))} G`
                    : "추가 베팅 없음"}
                </small>
              </span>
            </motion.button>
            <motion.button
              className="pk-action pk-raise"
              disabled={!canAct || game.raises >= 4 || gold < call + step}
              whileTap={{ scale: 0.97 }}
              onClick={() => act("raise")}
            >
              <ArrowUpRight size={19} />
              <span>
                레이즈 +{step}
                <small>
                  {game.raises >= 4
                    ? "레이즈 한도 도달"
                    : gold < call + step
                      ? "보유 골드 부족"
                      : `총 ${format(call + step)} G 베팅`}
                </small>
              </span>
            </motion.button>
          </div>
        ) : finished && room.hostId === viewerId ? (
          <motion.button
            className="pk-action pk-call pk-return"
            disabled={pending || status !== "connected"}
            whileTap={{ scale: 0.97 }}
            onClick={() => void onReset().catch(() => {})}
          >
            대기방으로 돌아가기
            <ArrowUpRight size={17} />
          </motion.button>
        ) : (
          <span className="pk-waiting">
            {finished
              ? "방장이 대기방으로 돌아가기를 기다리고 있어요"
              : "다음 라운드 준비 중"}
          </span>
        )}
      </footer>
      <div className="pk-footnote">
        <span>
          <Layers3 size={12} />
          시작 1,000 G · 10라운드 · 베팅 20 / 40 G
        </span>
        <span>스트리트당 레이즈 {game.raises} / 4</span>
      </div>
    </section>
  );
}

export function PokerGame({ room, game }: { room: GameRoom; game: PokerView }) {
  const { viewerId, client, pending, status } = useGameClient();
  return (
    <PokerTable
      room={room}
      game={game}
      viewerId={viewerId}
      pending={pending}
      status={status}
      onAction={client.pokerAction}
      onReset={client.resetGame}
    />
  );
}
