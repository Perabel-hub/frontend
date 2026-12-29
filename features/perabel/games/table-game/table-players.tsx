"use client";
import { useState, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type Props = {
  match: TableMatchState;
  /** What the game says about a seat, such as its bid. */
  note?: (seat: number) => string;
  info?: [label: string, value: string][];
  /** False for a game that has no points, only a winner. */
  points?: boolean;
};

/** Everyone at the table, with their points and one clock for whoever is asked to act. */
export function TablePlayers(props: Props) {
  const { game } = props.match;
  return <Players key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} {...props} />;
}
function Players({ match, note, info = [], points = true }: Props) {
  const t = useTranslation();
  const { game: g, room, paused, connected, seats, name } = match;
  const playing = g.phase === "playing";
  const [offset] = useState(() => g.serverNow === undefined ? 0 : g.serverNow - Date.now());
  const now = useGomokuNow(connected && !paused && playing) + offset;
  const at = g.pausedAt ?? now;
  const remaining = g.endsAt ? Math.max(0, Math.ceil((g.endsAt - at) / 1000)) : null;
  const elapsed = Math.max(0, (g.finishedAt ?? at) - g.startedAt - (g.pausedDurationMs ?? 0));
  const urgent = playing && !paused && remaining !== null && remaining <= 10;
  return <>
    <ul className="tg-players" data-count={g.players.length}>
      {seats.map((seat) => {
        const id = g.players[seat], active = match.turn(seat) && !paused;
        const state = room.disconnected?.[id] ? "연결 끊김" : g.absent.includes(id) ? "자동 진행" : g.winnerIds.includes(id) ? "승리" : "";
        return <li key={id} data-active={active} data-absent={g.absent.includes(id)} style={{ "--seat": seatColor(g.teams?.[seat] ?? seat) } as CSSProperties}>
          <span className="tg-player-face"><RoomAvatar id={id} number={seat + 1} /></span>
          <span className="tg-player-name"><strong title={name(seat)}>{name(seat)}</strong><small>{state ? t(state) : note?.(seat) || "\u00a0"}</small></span>
          {points && <b className="tg-player-score">{g.scores[seat].toLocaleString()}</b>}
        </li>;
      })}
    </ul>
    <dl className="tg-info">
      {info.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
      {playing && <div data-urgent={urgent}><dt>{t("남은 시간")}</dt>
        <dd role="timer">{!g.turnSeconds ? "∞" : remaining === null ? "–" : formatGomokuClock(remaining)}</dd></div>}
      <div className="tg-elapsed"><dt>{t("플레이 시간")}</dt><dd>{formatGomokuElapsed(elapsed)}</dd></div>
    </dl>
  </>;
}
