import { useTranslation } from "@/features/i18n/language-provider";
import { Clock3, Hourglass, Unplug } from "lucide-react";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useGameActions, useGameSelector } from "@/features/perabel/shared/room-provider";
import type { ConnectionStatus, GameRoom } from "@/features/perabel/shared/types";
import { gomokuReconnectDeadline } from "@/features/perabel/games/gomoku/gomoku-clock";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";

/** Stops the match for everybody while the server or a player is away, or until all of them can see the table. */
export function ReconnectDialog({ room, game, status, name }: {
  room: GameRoom;
  game: { players: string[]; phase: string };
  status: ConnectionStatus;
  name: (id: string) => string
}) {
  const t = useTranslation();
  const client = useGameActions();
  const { phase } = useEntrance(), viewerId = useGameSelector((state) => state.viewerId);
  const deadline = gomokuReconnectDeadline(room.disconnected);
  const now = useGomokuNow(deadline !== null);
  if (status === "connected" && room.loading && deadline === null) {
    const late = room.loading.playerIds;
    // The doors in front of the table and its own loading screen say the same.
    if (phase === "closing" || phase === "closed" || late.includes(viewerId)) return null;
    return (<GameDialog title={t("함께 시작하기")} className="gm-reconnect-dialog" dismissible={false} onClose={() => { }}>
      <div className="gm-reconnect-icon" aria-hidden="true"><span className="game-dialog-icon"><Hourglass /></span></div>
      <p className="gm-reconnect-description">{late.map(name).join(", ")}</p>
      <p>{t("다른 참가자의 화면을 기다리고 있어요.")} {t("모두 준비되면 함께 시작해요.")}</p>
    </GameDialog>);
  }
  return (<GameDialog title={status === "connected" ? t("재접속 대기") : t("서버 연결")} className="gm-reconnect-dialog" dismissible={false} onClose={() => { }}>
    <div className="gm-reconnect-icon" aria-hidden="true"><span className="game-dialog-icon"><Unplug /></span></div>
    <p className="gm-reconnect-description">
      {status !== "connected"
        ? status === "closed" ? t("연결이 끊어졌어요. 다시 연결해 주세요.") : t("서버에 다시 연결하고 있어요.")
        : `${game.players.filter((id) => room.disconnected?.[id]).map(name).join(", ") || t("참가자")}님의 재접속을 기다리고 있어요.`}
    </p>
    {game.phase === "playing" && <p>{t("게임이 일시 정지되었습니다. 연결이 복구되면 자동으로 이어집니다.")}</p>}
    {deadline !== null && <div className="gm-reconnect-countdown" role="timer" aria-label="재접속 남은 시간">
      <Clock3 size={18} aria-hidden="true" />
      <strong>{Math.max(0, Math.ceil((deadline - now) / 1000))}</strong><span>{t("초 단위")}</span>
    </div>}
    {status === "closed" && <div className="dialog-actions"><button className="primary-button" onClick={client.reconnect}>{t("다시 연결")}</button></div>}
  </GameDialog>);
}
