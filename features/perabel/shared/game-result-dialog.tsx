"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Crown, Eye, Flag, Hourglass } from "lucide-react";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";
import { memberName, type GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/shared/game-result-dialog.css";

/** The places of everybody in a game without winners and losers, which take the place of the usual result. */
export type Ranking = { title: string; body: ReactNode; scenery?: ReactNode; /** The name of its own look, or gold as for a win. */ look?: "gold" | "ink"; /** Nothing is left to look at on the table, so closing the result leads back to the room. */ final?: boolean };
/** How a game ended, for a game whose board tells the end itself. Its result then comes calmly and covers less of the board. */
export type Ending = "five" | "count" | "mate" | "draw" | "resign" | "timeout";
type Outcome = "win" | "loss" | "draw" | "spectator";
/** How many pieces fall behind the card: gold paper for a win, a few leaves for a loss. */
const FALLING: Record<Outcome, number> = { win: 44, spectator: 22, loss: 12, draw: 0 };

/** What fills the window behind the result. The pieces are spread evenly, but do not look it. */
function scenery(outcome: Outcome, calm = false) {
  return (
    <div className="result-scene" aria-hidden="true">
      <span className="result-rays" />
      {Array.from({ length: calm ? outcome === "win" ? 16 : 0 : FALLING[outcome] }, (_, i) => (
        <i key={i} data-kind={i % 4} style={{
          "--x": `${(i * 61.8) % 100}%`, "--wait": `${((i * 37) % 50) / 14}s`, "--time": `${4.2 + ((i * 13) % 10) / 3}s`,
          "--sway": `${((i * 29) % 90) - 45}px`, "--size": 0.75 + ((i * 7) % 6) / 9,
        } as CSSProperties} />
      ))}
    </div>
  );
}

/** Two branches around the winner, drawn from one leaf. */
export function laurel() {
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const angle = 100 + i * 19, turn = angle * Math.PI / 180;
    const x = (100 + Math.cos(turn) * 74).toFixed(1), y = (92 + Math.sin(turn) * 74).toFixed(1);
    return [-1, 1].map((side) => <path key={`${i}/${side}`} d="M0 0C5-9 5-17 0-25C-5-17-5-9 0 0Z" transform={`translate(${x} ${y}) rotate(${angle - 8 + side * 30}) scale(${1 - i * 0.045})`} />);
  });
  return (
    <svg className="game-result-laurel" viewBox="0 0 200 184" aria-hidden="true">
      {[1, -1].map((side) => <g key={side} transform={side === 1 ? undefined : "matrix(-1 0 0 1 200 0)"}>
        <path className="game-result-branch" d="M87 165A74 74 0 0 1 45 43" />{leaves}
      </g>)}
    </svg>
  );
}

export function GameResultDialog({
  gameId, finished, players, winnerIds, result, room, viewerId,
  canReturn, onReturn, playedMs, moves, scores, notes, ranking, ending, children,
}: {
  gameId: string;
  finished: boolean;
  players: string[];
  winnerIds: string[];
  result: string;
  room: GameRoom;
  viewerId: string;
  canReturn: boolean;
  onReturn: () => Promise<unknown>;
  playedMs?: number | null;
  moves?: number;
  /** One for each player, in the order of `players`. */
  scores?: number[];
  /** What each player played, for example the colour of their stones. */
  notes?: string[];
  ranking?: Ranking;
  ending?: Ending;
  children?: ReactNode;
}) {
  const t = useTranslation();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  if (!finished) return null;
  if (dismissedId === gameId) return (
    <BottomBar className="after-match">
      <button type="button" className="gm-place-button" disabled={!canReturn} onClick={() => void onReturn().catch(() => {})}>{t("대기실로 돌아가기")}</button>
    </BottomBar>
  );

  const spectator = !players.includes(viewerId);
  const draw = winnerIds.length === 0 || (players.length > 1 && players.every((id) => winnerIds.includes(id)));
  const won = winnerIds.includes(viewerId);
  const outcome: Outcome = draw ? "draw" : spectator ? "spectator" : won ? "win" : "loss";
  const title = draw ? t("무승부") : spectator
    ? t("{name} 승리").replace("{name}", () => winnerIds.map((id) => memberName(room, id)).join(", "))
    : t(won ? winnerIds.length > 1 ? "공동 승리!" : "승리!" : "패배");
  // The viewer stands in the middle of their own result; a draw and a watched game show who it is about.
  const heroes = draw ? players.slice(0, 4) : spectator ? winnerIds.slice(0, 4) : [viewerId];
  const face = (id: string) => <RoomAvatar id={id} number={players.indexOf(id) + 1} />;
  const best = (i: number) => (winnerIds.includes(players[i]) ? 1 : 0);
  const score = (i: number) => scores?.[i] ?? 0;
  const order = players.map((_, i) => i);
  // Two players keep their sides; more of them stand in the order of the result.
  if (players.length > 2) order.sort((a, b) => best(b) - best(a) || score(b) - score(a));
  const place = (i: number) => 1 + order.filter((other) => best(other) > best(i) || (best(other) === best(i) && score(other) > score(i))).length;

  const facts = (playedMs != null || moves !== undefined) && <dl className="game-result-facts">
    {playedMs != null && <div><dt>{t("플레이 시간")}</dt><dd>{formatGomokuElapsed(playedMs)}</dd></div>}
    {moves !== undefined && <div><dt>{t("진행 수")}</dt><dd>{moves}</dd></div>}
  </dl>;
  const actions = <div className="dialog-actions">
    {!ranking?.final && <button type="button" className="secondary-button" onClick={() => setDismissedId(gameId)}>{t("판 보기")}</button>}
    <button type="button" className="primary-button" disabled={!canReturn} onClick={() => void onReturn().catch(() => {})}>{t("대기실로")}</button>
  </div>;
  if (ranking) return (
    <GameDialog title={t(ranking.title)} className={`game-result is-${ranking.look ?? "ranked"}`} onClose={() => { if (!ranking.final) setDismissedId(gameId); else if (canReturn) void onReturn().catch(() => {}); }} scenery={ranking.scenery ?? scenery("win")}>
      <div className="game-result-content">{ranking.body}<div className="game-result-details">{facts}{actions}</div></div>
    </GameDialog>
  );

  return (
    <GameDialog title={t("게임 결과")} className={`game-result is-${outcome}${ending ? " is-settled" : ""}`} settled={!!ending} onClose={() => setDismissedId(gameId)} scenery={scenery(outcome, !!ending)}>
      <div className="game-result-content">
        <div className="game-result-hero">
          <div className="game-result-stand" data-many={heroes.length > 1} aria-hidden="true">
            {(outcome === "win" || outcome === "spectator") && laurel()}
            {outcome === "win" && <Crown className="game-result-crown" />}
            {outcome === "spectator" && <Eye className="game-result-watched" />}
            {heroes.map((id) => <span key={id} className="game-result-face">{face(id)}</span>)}
          </div>
          <h3>{title}</h3>
          <p className="game-result-reason">{ending === "resign" ? <Flag size={16} aria-hidden="true" /> : ending === "timeout" && <Hourglass size={16} aria-hidden="true" />}{t(result || (draw ? "팽팽한 한 판이 끝났어요." : "한 판이 끝났어요. 결과를 확인해 주세요."))}</p>
        </div>
        <div className="game-result-details">
          <ol className="game-result-players" data-duel={players.length === 2}>
            {order.map((i) => (
              <li key={players[i]} data-winner={!draw && best(i) === 1} data-mine={players[i] === viewerId}>
                {players.length > 2 && <b className="game-result-place" data-place={place(i)}>{place(i)}</b>}
                <span className="game-result-seat" aria-hidden="true">{face(players[i])}</span>
                <span className="game-result-name"><strong>{memberName(room, players[i])}{!draw && best(i) === 1 && <Crown role="img" aria-label={t("승리")} />}</strong>{notes?.[i] && <small>{notes[i]}</small>}</span>
                {scores && <span className="game-result-score">{score(i).toLocaleString()}</span>}
              </li>
            ))}
          </ol>
          {children}
          {facts}
          {actions}
        </div>
      </div>
    </GameDialog>
  );
}
