import type { CSSProperties } from "react";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import type { Ranking } from "@/features/perabel/shared/game-result-dialog";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";

/** The seats from the most points to the fewest. Those with the same points share a place. */
export function places(scores: number[]) {
  return scores.map((score, seat) => ({ seat, score, place: 1 + scores.filter((other) => other > score).length })).sort((a, b) => a.place - b.place || a.seat - b.seat);
}
/** The end of a game of Yacht: nobody wins or loses, everybody is listed by points. */
export function yachtPlaces({ match: { game: g, name, t, viewerId } }: { match: Pick<TableMatchState, "game" | "name" | "t" | "viewerId"> }): Ranking {
  return {
    title: "게임 결과", look: "gold",
    body: <>
      <div className="game-result-hero"><h3>{t("게임 종료")}</h3><p className="game-result-reason">{t(g.result)}</p></div>
      <div className="game-result-details"><ol className="game-result-players yacht-places">{places(g.scores).map(({ seat, score, place }, i) => {
        const id = g.players[seat];
        return <li key={id} data-mine={id === viewerId} style={{ "--at": i } as CSSProperties}>
          <b className="game-result-place" data-place={place}>{place}</b>
          <span className="game-result-seat" aria-hidden="true"><RoomAvatar id={id} number={seat + 1} /></span>
          <span className="game-result-name"><strong>{name(seat)}</strong></span>
          <span className="game-result-score">{score.toLocaleString()}</span>
        </li>;
      })}</ol></div>
    </>,
  };
}
