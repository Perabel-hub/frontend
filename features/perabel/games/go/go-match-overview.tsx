"use client";
import { Clock3, Target } from "lucide-react";
import { useState } from "react";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { memberName, type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";

export function GoMatchOverview({ game, room, viewerId, ownName, connected, labels }: {game: BoardView; room: GameRoom; viewerId: string; ownName: string; connected: boolean; labels?: string[]}) {
  return <GoOverviewClock key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} {...{game, room, viewerId, ownName, connected, labels}} />;
}
function GoOverviewClock({ game: g, room, viewerId, ownName, connected, labels }: {game: BoardView; room: GameRoom; viewerId: string; ownName: string; connected: boolean; labels?: string[]}) {
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const playing = g.phase === "playing";
  const [offset] = useState(() => g.serverNow === undefined ? 0 : g.serverNow - Date.now());
  const now = useGomokuNow(connected && !paused && g.phase !== "finished") + offset;
  const seconds = g.turnSeconds ?? 0;
  const remaining = g.endsAt ? Math.min(seconds, Math.max(0, Math.ceil((g.endsAt - (g.pausedAt ?? now)) / 1000))) : seconds;
  const last = g.moves.at(-1);
  const lastSide = ((g.handicap ? 1 : 0) + g.moves.length - 1) % 2;
  const coordinate = last?.to === undefined ? "" : `${"ABCDEFGHJKLMNOPQRST"[last.to % g.width]}${g.height - Math.floor(last.to / g.width)}`;
  const elapsed = Math.max(0, (g.finishedAt ?? g.pausedAt ?? now) - g.startedAt - (g.pausedDurationMs ?? 0));
  return <>
    <div className="gm-players">
      {g.players.map((id,i) => {
        const active = playing && connected && !paused && g.turnId === id;
        const name = memberName(room,id,viewerId,ownName);
        return <div key={id} className="gm-player" data-active={active}>
          <span className="gm-player-piece"><RoomAvatar id={id} number={i+1} /></span>
          <div className="gm-player-identity"><strong title={name}>{name}</strong><span className="gm-stone-name">{labels?.[i] ?? (i ? "백돌" : "흑돌")}{g.type === "go" ? ` · 잡은 돌 ${g.captures[i]}` : ""}</span></div>
          {playing && <div className="gm-player-time"><span className="gm-clock-caption">남은 시간</span><span className="gm-player-clock" data-active={active} data-urgent={active && seconds > 0 && remaining <= 10}><Clock3 size={12} />{seconds ? formatGomokuClock(g.turnId === id ? remaining : seconds) : "∞"}</span></div>}
          <small className="gm-turn-status">{paused || !connected ? "재접속 대기" : g.phase === "setup" ? (g.setupReady?.includes(id) ? "준비 완료" : "포진 선택 중") : g.phase === "scoring" ? "계가 중" : !playing ? g.winnerId === id ? "승리" : "대국 종료" : active ? id === viewerId ? "내 차례" : "상대 차례" : "대기 중"}</small>
          {playing && seconds > 0 && <span className="gm-time-track" data-active={active} data-urgent={active && remaining <= 10}><span style={{width: `${(g.turnId === id ? remaining / seconds : 1)*100}%`}} /></span>}
        </div>;
      })}
    </div>
    <div className="gm-board-footer">
      <div className="gm-move-count"><span>진행 수</span><strong>{g.moves.length}<small>수</small></strong></div>
      <div className="gm-last-move"><span><Target size={14} /> 마지막 착수</span><div className="gm-last-move-value"><strong>{last ? `${g.type === "go" ? (lastSide ? "백 " : "흑 ") : ""}${last.pass ? "패스" : coordinate}` : "아직 없음"}</strong></div></div>
      <div className="gm-elapsed"><span>플레이 시간</span><time aria-label="플레이 시간">{formatGomokuElapsed(g.phase === "setup" ? 0 : elapsed)}</time></div>
    </div>
  </>;
}
