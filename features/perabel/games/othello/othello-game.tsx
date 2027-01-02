"use client";
import { useState } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { Layer } from "@/features/perabel/games/board/board-show";
import { stoneMoves, useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { OthelloTable } from "@/features/perabel/games/othello/othello-table";
import { useOthelloSound } from "@/features/perabel/games/othello/sound/use-othello-sound";
import { othelloEnding, useOthelloShows } from "@/features/perabel/games/othello/use-othello-shows";
import { matchStatus } from "@/features/perabel/shared/match-players";
import { memberName } from "@/features/perabel/shared/types";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import "@/features/perabel/games/othello/othello.css";

export function OthelloGame(props: BoardGameProps) {
  const t = useTranslation(), still = !!useReducedMotion(), touch = useTouchDevice();
  const match = useBoardMatch(props), moves = stoneMoves(match), sound = useOthelloSound();
  const { game: g, room, viewerId, status } = match;
  // Whatever happened while the connection was gone is shown as it is now, and not played.
  const [link, setLink] = useState({ status, times: 0 });
  if (link.status !== status) setLink({ status, times: link.times + Number(status === "connected") });
  const { passed, waiting, overview, settled } = useOthelloShows(g, link.times, still), ending = othelloEnding(g);
  const winner = !ending || !settled ? null : g.winnerId ? g.players.indexOf(g.winnerId) as 0 | 1 : "draw" as const;
  const skipped = t("둘 곳이 없어 패스"), next = passed && g.turnId;
  return (
    <BoardMatch
      match={match}
      labels={["흑", "백"]}
      {...moves}
      own={{
        table: (scene, view3d) => <OthelloTable view3d={view3d} scene={{ ...scene, sound, state: { ...scene.state, run: String(g.startedAt), link: link.times, winner } }} />,
        waiting, ending, overview,
        // The card of a phone is too small for more than the one word.
        turnNote: passed ? touch ? t("패스") : skipped : undefined,
        shows: passed && next && <Layer>
          <p key={passed.moves} className="othello-pass" role="status">
            <i data-side={passed.side} aria-hidden="true" />{skipped}
            <strong><i data-side={1 - passed.side} aria-hidden="true" />{next === viewerId || g.players.includes(viewerId) ? t(matchStatus({ game: g, room, viewerId, connected: status === "connected" }, next)) : t("{name} 차례").replace("{name}", () => memberName(room, next))}</strong>
          </p>
        </Layer>,
      }}
    />
  );
}
