import type { ReactNode } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { Clock3, Unplug } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useGameActions } from "@/features/perabel/shared/room-provider";
import "@/features/perabel/shared/reconnect-dialog.css";
import type { ConnectionStatus, GameRoom } from "@/features/perabel/shared/types";
import { gomokuReconnectDeadline } from "@/features/perabel/games/gomoku/gomoku-clock";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";

/** Lies over the room while the connection to the server comes back. */
export function ConnectionDialog({ status, children }: { status: ConnectionStatus; children?: ReactNode }) {
  const t = useTranslation(), client = useGameActions(), closed = status === "closed";
  return (<GameDialog title={t(closed ? "서버 연결" : "연결 복구 중")} className="gm-reconnect-dialog" dismissible={false} onClose={() => { }}>
    <div className="gm-reconnect-icon" data-busy={!closed} aria-hidden="true"><span className="game-dialog-icon"><Unplug /></span></div>
    <p className="gm-reconnect-description" role="status">{closed ? t("연결이 끊어졌어요. 다시 연결해 주세요.") : t("서버에 다시 연결하고 있어요.")}</p>
    {children}
    {closed && <div className="dialog-actions"><button className="primary-button" onClick={client.reconnect}>{t("다시 연결")}</button></div>}
  </GameDialog>);
}

/** Stops the match for everybody while the server or a player is away. */
export function ReconnectDialog({ room, game, status, name }: {
  room: GameRoom;
  game: { players: string[]; phase: string };
  status: ConnectionStatus;
  name: (id: string) => string
}) {
  const t = useTranslation();
  const deadline = gomokuReconnectDeadline(room.disconnected);
  const now = useGomokuNow(deadline !== null);
  const paused = game.phase === "playing" && <p>{t("게임이 일시 정지되었습니다. 연결이 복구되면 자동으로 이어집니다.")}</p>;
  if (status !== "connected") return <ConnectionDialog status={status}>{paused}</ConnectionDialog>;
  // While the others still load, the match simply has not started yet.
  if (deadline === null) return null;
  return (<GameDialog title={t("재접속 대기")} className="gm-reconnect-dialog" dismissible={false} onClose={() => { }}>
    <div className="gm-reconnect-icon" aria-hidden="true"><span className="game-dialog-icon"><Unplug /></span></div>
    <p className="gm-reconnect-description">
      {`${game.players.filter((id) => room.disconnected?.[id]).map(name).join(", ") || t("참가자")}님의 재접속을 기다리고 있어요.`}
    </p>
    {paused}
    <div className="gm-reconnect-countdown" role="timer" aria-label="재접속 남은 시간">
      <Clock3 size={18} aria-hidden="true" />
      <strong>{Math.max(0, Math.ceil((deadline - now) / 1000))}</strong><span>{t("초 단위")}</span>
    </div>
  </GameDialog>);
}
