"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Desk } from "@/features/perabel/games/table/desk";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";
import { RoomAvatar, useRoomProfile } from "@/features/perabel/room/room-profile";
import { gameDetails, seatColor } from "@/features/perabel/shared/game-catalog";

type Props = {
  match: TableMatchState;
  /** What the game says about a seat, such as its bid. */
  note?: (seat: number) => string;
  info?: [label: string, value: string][];
  /** False for a game that has no points, only a winner. */
  points?: boolean;
  desk: Desk;
};

/** Everyone at the table, with their points and one clock for whoever is asked to act. */
export function TablePlayers(props: Props) {
  const { game } = props.match;
  return <Players key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} {...props} />;
}
function Players({ match, note, info = [], points = true, desk }: Props) {
  const t = useTranslation(), { profile } = useRoomProfile();
  const { game: g, room, viewerId, paused, connected, seats, name } = match;
  const playing = g.phase === "playing";
  const [offset] = useState(() => g.serverNow === undefined ? 0 : g.serverNow - Date.now());
  const now = useGomokuNow(connected && !paused && playing) + offset;
  const at = g.pausedAt ?? now;
  const remaining = g.endsAt ? Math.max(0, Math.ceil((g.endsAt - at) / 1000)) : null;
  const elapsed = Math.max(0, (g.finishedAt ?? at) - g.startedAt - (g.pausedDurationMs ?? 0));
  const urgent = playing && !paused && remaining !== null && remaining <= 10;
  const left = !g.turnSeconds ? "∞" : remaining === null ? "–" : formatGomokuClock(remaining);
  const seated = seats.map((seat) => {
    const id = g.players[seat];
    const state = room.disconnected?.[id] ? "연결 끊김" : g.absent.includes(id) ? "자동 진행" : g.winnerIds.includes(id) ? "승리" : "";
    return { id, seat, active: match.turn(seat) && !paused, state: state && t(state), note: note?.(seat) ?? "", tone: seatColor(g.teams?.[seat] ?? seat) };
  });
  useEffect(() => {
    desk.put({
      title: room.name,
      players: seated.map(({ id, seat, active, state, note, tone }) => ({
        name: name(seat), tone, side: note, active, urgent: false, left: null,
        photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
        status: state || (g.players.length > 2 || !playing ? "" : t(!active ? "대기 중" : id === viewerId ? "내 차례" : "상대 차례")),
        value: points ? g.scores[seat].toLocaleString() : "",
      })),
      clock: { label: t("플레이 시간"), text: formatGomokuElapsed(elapsed), seconds: Math.floor(elapsed / 1000) },
      counter: { label: t("남은 시간"), text: !playing ? "–" : remaining === null ? left : String(remaining), flips: false, urgent },
      note: { label: t(gameDetails(g.type).label), text: "", board: null, lines: info.length ? info.map(([label, value]) => [t(label), value])
        : [[t("차례"), seated.filter(({ active }) => active).map(({ seat }) => name(seat)).join(", ") || "–"]] },
    });
  });
  return <>
    <ul className="tg-players" data-count={g.players.length}>
      {seated.map(({ id, seat, active, state, note, tone }) => (
        <li key={id} data-active={active} data-absent={g.absent.includes(id)} style={{ "--seat": tone } as CSSProperties}>
          <span className="tg-player-face"><RoomAvatar id={id} number={seat + 1} /></span>
          <span className="tg-player-name"><strong title={name(seat)}>{name(seat)}</strong><small>{state || note || "\u00a0"}</small></span>
          {points && <b className="tg-player-score">{g.scores[seat].toLocaleString()}</b>}
        </li>
      ))}
    </ul>
    <dl className="tg-info">
      {info.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
      {playing && <div data-urgent={urgent}><dt>{t("남은 시간")}</dt>
        <dd role="timer">{left}</dd></div>}
      <div className="tg-elapsed"><dt>{t("플레이 시간")}</dt><dd>{formatGomokuElapsed(elapsed)}</dd></div>
    </dl>
  </>;
}
