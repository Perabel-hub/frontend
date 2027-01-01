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

export type InfoLine = [label: string, value: string, bare?: boolean];
type Props = {
  match: TableMatchState;
  /** What the game says about a seat, such as its bid. */
  note?: (seat: number) => string;
  /** What the game says about itself. The sign on the table leaves out the label of one that is `bare`. */
  info?: InfoLine[];
  /** False for a game that has no points, only a winner. */
  points?: boolean;
  /** The table itself shows the players, and nothing points out whose turn it is. */
  plain?: boolean;
  /** Says whose turn it is on a sign below the clock instead of in the notebook. */
  sign?: boolean;
  /** False for a game that shows its players itself: no card lies beside it, and the first line of `info` stands below the clock. */
  roster?: boolean;
  /** The table has its own clock and shows the players. */
  dial?: boolean;
  desk: Desk;
};

/** Everyone at the table, with their points and one clock for whoever is asked to act. */
export function TablePlayers(props: Props) {
  const { game } = props.match;
  return <Players key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} {...props} />;
}
function Players({ match, note, info = [], points = true, plain, sign, dial, roster = !dial, desk }: Props) {
  const t = useTranslation(), { profile } = useRoomProfile();
  const { game: g, room, viewerId, paused, connected, seats, name, mine, player } = match;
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
  const running = playing && !paused && connected, asked = seats.filter(match.turn), gone = seats.some((seat) => room.disconnected?.[g.players[seat]]);
  const text = !playing ? g.winnerIds.length ? "승리" : "무승부"
    : gone ? "연결 끊김"
    : !connected ? "재접속 대기"
    : room.loading ? "준비 중"
    : g.stage === "roundEnd" ? "라운드 종료"
    : plain ? !player ? "남은 시간" : mine ? "내 턴" : "상대 턴"
    : mine ? "내 차례"
    : asked.length === 1 && player ? "상대 차례" : "진행 중";
  const waited = seated.filter(({ active }) => active);
  useEffect(() => {
    desk.put({
      title: room.name,
      players: plain || !roster ? [] : seated.map(({ id, seat, active, state, note, tone }) => ({
        name: name(seat), tone, active,
        photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
        // Only what sets one player apart stands here; whose turn it is stands on the timer.
        side: state || note,
        value: points ? g.scores[seat].toLocaleString() : "",
      })),
      turn: {
        text: t(text), time: playing ? left : "",
        left: playing && g.turnSeconds && remaining !== null ? Math.min(1, remaining / g.turnSeconds) : 1,
        mine: mine && running && !plain, urgent,
      },
      clock: { label: t("플레이 시간"), text: formatGomokuElapsed(elapsed) },
      counter: null,
      note: plain || sign || !roster ? null : { label: t(gameDetails(g.type).label), text: "", board: null, lines: info.length ? info.map(([label, value]) => [t(label), value])
        : [[t("차례"), waited.map(({ seat }) => name(seat)).join(", ") || "–"]] },
      whose: !roster ? info[0] ? { label: info[0][2] ? "" : t(info[0][0]), name: info[0][1], tone: "", mine: false } : null
        : sign ? { label: t("턴"), name: waited.map(({ seat }) => name(seat)).join(", ") || "–", tone: waited[0]?.tone ?? "#a08c74", mine: mine && running } : null,
      timed: !dial,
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
