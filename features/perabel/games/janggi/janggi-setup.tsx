import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type CSSProperties } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { currentJanggiSound } from "@/features/perabel/games/janggi/sound/use-janggi-sound";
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

/** Where each piece lies in the picture of real pieces, and how wide it is beside the others. */
const FACES: Record<string, [column: number, wide: number]> = { 將: [0, 11.4], 車: [1, 10.3], [HORSE]: [2, 10], [ELEPHANT]: [3, 10], 士: [4, 8.8] };
/** One piece of the board, as it looks there. `x` is the middle of a file, in files. */
function Face({ sign, han, x, row, className = "" }: { sign: string; han: boolean; x: number; row: number; className?: string }) {
  const [column, wide] = FACES[sign];
  return <i className={`formation-piece ${className}`} style={{ "--x": x, "--row": row, "--wide": wide, backgroundPosition: `${column * 25}% ${han ? 100 : 0}%` } as CSSProperties} />;
}

/** The player's two back ranks with the chosen order. Its horses and elephants change places on a curve, each round the other. */
function FormationBoard({ formation, han }: { formation: number; han: boolean }) {
  const pairs = formationPairs(formation);
  return (
    <div className="formation-board" aria-hidden="true">
      <svg viewBox="0 0 90 24" preserveAspectRatio="none"><path d="M5 6H85M5 18H85M5 0V18M15 0V18M25 0V18M35 0V18M45 0V18M55 0V18M65 0V18M75 0V18M85 0V18M35 18L55 -6M55 18L35 -6" /></svg>
      <Face sign="將" han={han} x={4.5} row={0} />
      {[0.5, 8.5].map((x) => <Face key={x} sign="車" han={han} x={x} row={1} />)}
      {[3.5, 5.5].map((x) => <Face key={x} sign="士" han={han} x={x} row={1} />)}
      {pairs.map((pair, side) => [HORSE, ELEPHANT].map((sign) => {
        const place = pair.indexOf(sign);
        return <Face key={`${side}${sign}`} sign={sign} han={han} x={(side ? 6.5 : 1.5) + place} row={1} className={place ? "goes-over" : "goes-under"} />;
      }))}
    </div>
  );
}
/** Only what differs between the choices: the two pairs, from left to right. */
function FormationPairs({ formation, han }: { formation: number; han: boolean }) {
  return <span className="formation-pairs" aria-hidden="true">{formationPairs(formation).map((pair, side) => <span key={side}>{pair.map((sign) => <Face key={sign} sign={sign} han={han} x={0} row={0} />)}</span>)}</span>;
}

export function JanggiSetup({ match }: { match: BoardMatchState }) {
  const t = useTranslation();
  const { game, viewerId, player, ownSide, pending, paused, status, error, move } = match;
  // Both seats see their own rank at the bottom. A set bit puts the horse outside.
  const [formation, setFormation] = useState(FORMATIONS[0]);
  const ready = game.setupReady ?? [];
  const choosing = player && !ready.includes(viewerId);
  const offline = paused || status !== "connected";
  function choose(next: number) {
    if (next === formation) return;
    currentJanggiSound()?.play("swap");
    setFormation(next);
  }
  function confirm() {
    currentJanggiSound()?.play("deal");
    void move({ action: "setup", formation });
  }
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
      <FormationBoard formation={formation} han={ownSide === 1} />
      <div className="formation-choices">
        {FORMATIONS.map(option => (
          <button type="button" key={option} className="formation-choice" disabled={pending || offline}
            aria-pressed={formation === option} onClick={() => choose(option)}>
            <FormationPairs formation={option} han={ownSide === 1} />
            <span>{formationPairs(option).map(pair => pair.map(piece => t(piece === HORSE ? "마" : "상")).join(" · ")).join(" / ")}</span>
          </button>
        ))}
      </div>
      {(offline || error) && <p className="formation-status" role="status">{offline ? t("재접속을 기다리고 있어요.") : error}</p>}
      <div className="dialog-actions"><button type="button" className="primary-button formation-confirm" disabled={pending || offline}
        data-settling={pending || undefined} onClick={confirm}>
        {pending ? t("확정 중…") : t("포진 확정")}
      </button></div>
    </GameDialog>
  );
}
