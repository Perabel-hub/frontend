import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import "@/features/perabel/games/janggi/janggi-setup.css";

function SetupCountdown({ game, paused }: { game: BoardMatchState["game"]; paused: boolean }) {
  const t = useTranslation();
  const [offset] = useState(() => (game.serverNow ?? Date.now()) - Date.now());
  const now = useGomokuNow(!paused) + offset;
  if (!game.endsAt) return null;
  const seconds = Math.max(0, Math.ceil((game.endsAt - (game.pausedAt ?? now)) / 1000));
  return <p className="formation-countdown" role="timer" aria-label={t("남은 시간")}><strong>{seconds}{t("초 단위")}</strong></p>;
}

// The default comes first, where the dialog places its initial focus.
const FORMATIONS = [3, 0, 1, 2];
const HORSE = "馬", ELEPHANT = "象";

/** Horse and elephant order from left to right, as the player sees it. */
function formationPairs(formation: number) {
  return [
    formation & 1 ? [HORSE, ELEPHANT] : [ELEPHANT, HORSE],
    formation & 2 ? [ELEPHANT, HORSE] : [HORSE, ELEPHANT],
  ];
}

function octagon(x: number, y: number, r: number) {
  const c = r * 0.45;
  return `M${x - c} ${y - r}H${x + c}L${x + r} ${y - c}V${y + c}L${x + c} ${y + r}H${x - c}L${x - r} ${y + c}V${y - c}Z`;
}

/** The player's two back ranks. Ten units per board point. */
function FormationPicture({ formation, han }: { formation: number; han: boolean }) {
  const [left, right] = formationPairs(formation);
  const rank = ["車", ...left, "士", "", "士", ...right, "車"];
  const pieces = [
    { glyph: han ? "漢" : "楚", x: 45, y: 6, r: 5 },
    ...rank.map((glyph, column) => ({ glyph, x: column * 10 + 5, y: 16, r: glyph === "士" ? 3.7 : 4.6 })),
  ].filter(piece => piece.glyph);
  return (
    <svg className="formation-picture" data-side={han ? "한" : "초"} viewBox="0 0 90 22" aria-hidden="true">
      <path className="formation-lines" d="M5 6H85M5 16H85M5 0V16M15 0V16M25 0V16M35 0V16M45 0V16M55 0V16M65 0V16M75 0V16M85 0V16M39 0L55 16M51 0L35 16" />
      {pieces.map(({ glyph, x, y, r }) => (
        <g key={`${x}:${y}`} data-pair={glyph === HORSE || glyph === ELEPHANT}>
          <path className="formation-shade" d={octagon(x, y + 0.6, r)} />
          <path className="formation-piece" d={octagon(x, y, r)} />
          <text x={x} y={y} fontSize={r * 1.35} textAnchor="middle" dominantBaseline="central">{glyph}</text>
        </g>
      ))}
    </svg>
  );
}

export function JanggiSetup({ match }: { match: BoardMatchState }) {
  const t = useTranslation();
  const { game, viewerId, player, ownSide, pending, paused, status, error, move } = match;
  // Both seats see their own rank at the bottom. A set bit puts the horse outside.
  const [formation, setFormation] = useState(FORMATIONS[0]);
  const ready = game.setupReady ?? [];
  const choosing = player && !ready.includes(viewerId);
  const offline = paused || status !== "connected";
  const countdown = <SetupCountdown key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} game={game} paused={offline} />;
  if (!choosing) {
    const title = player ? "상대방의 포진 선택을 기다리는 중" : "참가자의 포진 선택을 기다리는 중";
    return <GameDialog className="janggi-setup" photo="janggi" title={t(title)} dismissible={false} onClose={() => {}}>
      {countdown}
      {offline && <p className="formation-status" role="status">{t("재접속을 기다리고 있어요.")}</p>}
    </GameDialog>;
  }
  return (
    <GameDialog className="janggi-setup" photo="janggi" title={t("마·상 포진 선택")} dismissible={false} onClose={() => {}}>
      {countdown}
      <div className="formation-choices">
        {FORMATIONS.map(option => (
          <button type="button" key={option} className="formation-choice" disabled={pending || offline}
            aria-pressed={formation === option} onClick={() => setFormation(option)}>
            <FormationPicture formation={option} han={ownSide === 1} />
            <span>{formationPairs(option).map(pair => pair.map(piece => t(piece === HORSE ? "마" : "상")).join(" · ")).join(" / ")}</span>
          </button>
        ))}
      </div>
      {(offline || error) && <p className="formation-status" role="status">{offline ? t("재접속을 기다리고 있어요.") : error}</p>}
      <div className="dialog-actions"><button type="button" className="primary-button formation-confirm" disabled={pending || offline}
        onClick={() => void move({ action: "setup", formation })}>
        {pending ? t("확정 중…") : t("포진 확정")}
      </button></div>
    </GameDialog>
  );
}
