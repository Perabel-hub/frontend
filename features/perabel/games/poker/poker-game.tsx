"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Coins, Spade } from "lucide-react";
import { useGameClient } from "../../shared/room-provider";
import type { GameRoom, PokerView } from "../../shared/types";
const suits = ["♣", "♦", "♥", "♠"];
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
export function PokerGame({ room, game }: { room: GameRoom; game: PokerView }) {
  const { viewerId, client, pending, status } = useGameClient();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const myTurn =
    game.turnId === viewerId &&
    game.phase === "betting" &&
    status === "connected" &&
    !pending;
  const call = Math.max(0, game.currentBet - (game.bets[viewerId] ?? 0));
  const step = game.street < 2 ? 20 : 40;
  return (
    <section className="poker-game">
      <header>
        <div>
          <Spade size={26} />
          <h1>7 Poker</h1>
        </div>
        <span>{game.round} / 10 ROUND</span>
        <span>
          {game.phase === "finished"
            ? "최종 결과"
            : game.phase === "reveal"
              ? "라운드 정산"
              : `${Math.max(0, Math.ceil((game.endsAt - (now || game.endsAt - 30000)) / 1000))}초`}
        </span>
      </header>
      <div className="poker-pot">
        <Coins size={24} />
        <strong>
          {game.phase === "betting"
            ? Object.values(game.contributed).reduce((a, b) => a + b, 0)
            : 0}
        </strong>
        <span>POT · 앤티 10</span>
      </div>
      <div className="poker-seats">
        {game.players.map((id, index) => (
          <article
            key={id}
            className={`poker-seat ${game.turnId === id ? "is-turn" : ""} ${game.folded.includes(id) ? "is-folded" : ""}`}
          >
            <header>
              <strong>
                {id === viewerId ? "나" : `플레이어 ${index + 1}`}
              </strong>
              <span>
                <Coins size={14} />
                {game.gold[id]} G
              </span>
            </header>
            <div className="poker-cards">
              {game.hands[id]?.map((card, i) => (
                <div
                  key={i}
                  className={`poker-card ${card === null ? "card-back" : Math.floor(card / 13) === 1 || Math.floor(card / 13) === 2 ? "card-red" : ""}`}
                >
                  {card === null ? (
                    <Spade size={22} />
                  ) : (
                    <>
                      <b>{ranks[card % 13]}</b>
                      <span>{suits[Math.floor(card / 13)]}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
            <small>
              {game.folded.includes(id)
                ? "폴드"
                : game.winners.includes(id)
                  ? "WIN"
                  : game.phase === "betting" && game.gold[id] === 0
                    ? "올인"
                    : `이번 베팅 ${game.bets[id] ?? 0} G`}
            </small>
          </article>
        ))}
      </div>
      <footer>
        {game.phase === "betting" ? (
          <>
            <span>
              {myTurn
                ? "내 차례"
                : `${game.players.indexOf(game.turnId) + 1}번 플레이어 차례`}
            </span>
            <Button
              variant="outline"
              disabled={!myTurn}
              onClick={() =>
                void client.pokerAction(game.id, "fold").catch(() => {})
              }
            >
              폴드
            </Button>
            <Button
              disabled={!myTurn}
              onClick={() =>
                void client.pokerAction(game.id, "call").catch(() => {})
              }
            >
              {call
                ? `콜 ${Math.min(call, game.gold[viewerId] ?? 0)} G`
                : "체크"}
            </Button>
            <Button
              disabled={
                !myTurn ||
                game.raises >= 4 ||
                (game.gold[viewerId] ?? 0) < call + step
              }
              onClick={() =>
                void client.pokerAction(game.id, "raise").catch(() => {})
              }
            >
              레이즈 +{step} G
            </Button>
          </>
        ) : (
          <>
            <strong>{game.result}</strong>
            {game.phase === "finished" && (
              <span>
                {game.winners
                  .map((id) =>
                    id === viewerId
                      ? "나"
                      : `플레이어 ${game.players.indexOf(id) + 1}`,
                  )
                  .join(", ")}{" "}
                승리
              </span>
            )}
            {game.phase === "finished" && room.hostId === viewerId && (
              <Button onClick={() => void client.resetGame().catch(() => {})}>
                대기방으로
              </Button>
            )}
          </>
        )}
      </footer>
      <p className="poker-rule">
        각자 1,000골드 · 10라운드 · 7장 중 최선의 5장 · 라운드당 앤티 10 · 베팅
        20/40 · 스트리트당 레이즈 4회
      </p>
    </section>
  );
}
