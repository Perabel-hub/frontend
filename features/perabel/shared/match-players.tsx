import { useTranslation } from "@/features/i18n/language-provider";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { matchPaused, memberName, type BoardView, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";

type Props = {
  game: BoardView | GomokuView;
  room: GameRoom;
  viewerId: string;
  ownName: string;
  connected: boolean;
  labels: string[];
  seconds: number;
  remaining: number;
};

/** What a player is doing at the moment. */
export function matchStatus({ game, room, viewerId, connected }: Pick<Props, "game" | "room" | "viewerId" | "connected">, id: string) {
  if (game.phase === "finished") return game.winnerId === id ? "승리" : game.winnerId ? "패배" : "무승부";
  if (room.disconnected?.[id]) return "연결 끊김";
  if (connected && room.loading) return "준비 중";
  if (!connected || matchPaused(room)) return "재접속 대기";
  if (game.phase === "setup") return game.setupReady?.includes(id) ? "준비 완료" : "포진 선택 중";
  if (game.phase === "scoring") return game.scoringApproved?.includes(id) ? "동의 완료" : "계가 중";
  if (game.turnId !== id) return "대기 중";
  if (!game.players.includes(viewerId)) return "진행 중";
  if (game.drawRequest || game.undoRequest) return "응답 대기";
  if (room.gameType === "janggi" && "check" in game && game.check) return "장군";
  return id === viewerId ? "내 차례" : "상대 차례";
}

/** What is happening in the whole match, and who it is about. */
export function matchTurn(match: Pick<Props, "game" | "room" | "viewerId" | "connected">): { id: string | null; text: string } {
  const { game, room, viewerId } = match, about = (id: string) => ({ id, text: matchStatus(match, id) });
  if (game.phase === "finished") return game.winnerId ? about(game.winnerId) : { id: null, text: "무승부" };
  const gone = game.players.find(id => room.disconnected?.[id]);
  if (gone) return about(gone);
  if (game.phase === "playing") return about(game.turnId);
  if (game.players.includes(viewerId)) return about(viewerId);
  return { id: null, text: game.phase === "setup" ? "포진 선택 중" : "계가 중" };
}

/** The stones a player has taken or has on the board. */
export function playerTally(game: BoardView, i: number, t: (text: string) => string) {
  if (game.type === "go") return `${t("잡은 돌")} ${game.captures[i]}`;
  return game.type === "othello" ? `${game.board.filter(p => p === (i ? "w" : "b")).length}${t("개")}` : "";
}

export function MatchPlayers({ game, room, viewerId, ownName, connected, labels, seconds, remaining }: Props) {
  const t = useTranslation();
  const paused = !connected || matchPaused(room);
  const playing = game.phase === "playing";
  return <div className="gm-players">
    {game.players.map((id, i) => {
      const active = playing && !paused && game.turnId === id;
      const time = game.turnId === id ? remaining : seconds;
      const urgent = active && seconds > 0 && time <= 10;
      const name = memberName(room, id, viewerId, ownName);
      const tally = "type" in game ? playerTally(game, i, t) : "";
      return <div key={id} className="gm-player" data-active={active} data-urgent={urgent}>
        <span className="gm-player-piece"><RoomAvatar id={id} number={i + 1} /></span>
        <div className="gm-player-identity">
          <strong title={name}>{name}</strong>
          <span className="gm-stone-name" data-side={labels[i]}>
            <i aria-hidden="true" />{t(labels[i])}{tally && ` · ${tally}`}
          </span>
        </div>
        {playing && <div className="gm-player-time">
          <span className="gm-clock-caption">{t("남은 시간")}</span>
          <span className="gm-player-clock" data-active={active} data-urgent={urgent} role="timer"
            aria-label={`${name} ${t("남은 착수 시간")} ${seconds ? time + t("초 단위") : t("무제한")}`}>
            {seconds ? formatGomokuClock(time) : "∞"}
          </span>
        </div>}
        <small className="gm-turn-status" aria-live="polite">{t(matchStatus({ game, room, viewerId, connected }, id))}</small>
        {playing && seconds > 0 && <span className="gm-time-track" data-active={active} data-urgent={urgent}>
          <span style={{ width: `${(time / seconds) * 100}%` }} />
        </span>}
      </div>;
    })}
  </div>;
}
