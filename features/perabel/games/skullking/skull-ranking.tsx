import { useEffect, type CSSProperties } from "react";
import { Crown } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import type { SkullSound } from "@/features/perabel/games/skullking/skull-sound";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { revealed, type Standing } from "@/features/perabel/games/skullking/skull-places";
import "@/features/perabel/games/skullking/skull-ranking.css";

type Row = { id: string; name: string; score: number; /** In how many rounds the bid was right. */ exact: number };
/** How long it takes until the last one is shown, until each further one is, and how much longer the three on the steps let everybody wait. */
const FIRST = 650, NEXT = 260, STEPS = [1250, 800, 700];

/** The end of Skull King: nobody wins or loses, everybody has a place. They are called up one by one, the best one last. */
export function SkullRanking({ id, rows, standings, rounds, viewerId, sound }: { id: string; rows: Row[]; standings: Standing[]; rounds: number; viewerId: string; sound: Pick<SkullSound, "play"> }) {
  const t = useTranslation(), count = standings.length, own = standings.find(({ seat }) => rows[seat].id === viewerId);
  const waits = standings.map((_, i) => (i ? NEXT : FIRST) + (STEPS[count - 1 - i] ?? 0) * Number(i > 0)), step = useSteps(`${id}/ranking`, waits, 0);
  useEffect(() => {
    if (!step) return;
    const at = count - step;
    if (at > 2) sound.play("rank", { step: step - 1 });
    else if (at) sound.play("podium", { step: 2 - at });
    else sound.play("crown", { step: own?.place === 1 ? 1 : 0 });
  }, [step, count, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  const person = ({ seat, place }: Standing, at: number) => {
    const { id: who, name, score, exact } = rows[seat];
    return { key: who, mine: who === viewerId, shown: revealed(count, step, at), place, name, face: <span className="skull-rank-face" aria-hidden="true"><RoomAvatar id={who} number={seat + 1} /></span>, score: score.toLocaleString(), exact: `${t("예상 적중")} ${exact} / ${rounds}` };
  };
  const all = standings.map(person);
  return <div className="skull-ranking" data-done={step === count}>
    <div className="skull-podium">
      <p className="skull-rank-own" data-shown={step === count}>{own ? <>{t("나의 순위")} <b>{own.place}</b><small> / {count}</small></> : t("최종 순위")}</p>
      <ol>{all.slice(0, 3).map(({ key, mine, shown, place, name, face, score, exact }, at) => <li key={key} data-at={at} data-place={place} data-mine={mine} data-shown={shown}>
        <div className="skull-rank-person">
          {!at && <Crown className="skull-rank-crown" aria-hidden="true" />}
          {face}<strong title={name}>{name}</strong><small>{exact}</small>
        </div>
        <div className="skull-rank-step"><b>{place}</b><span>{score}</span></div>
      </li>)}</ol>
    </div>
    {count > 3 && <ol className="skull-rank-rest">{all.slice(3).map(({ key, mine, shown, place, name, face, score, exact }) => <li key={key} data-mine={mine} data-shown={shown}>
      <b>{place}</b>{face}<span className="skull-rank-name"><strong title={name}>{name}</strong><small>{exact}</small></span><span className="skull-rank-score">{score}</span>
    </li>)}</ol>}
  </div>;
}

/** Night over the sea behind the result, and gold that rains down. */
export const skullScenery = <div className="result-scene" aria-hidden="true">
  <span className="result-rays" />
  {Array.from({ length: 34 }, (_, i) => <i key={i} data-kind="1" style={{ "--x": `${(i * 61.8) % 100}%`, "--wait": `${2 + ((i * 37) % 50) / 12}s`, "--time": `${3.6 + ((i * 13) % 10) / 3}s`, "--sway": `${((i * 29) % 90) - 45}px`, "--size": 0.9 + ((i * 7) % 6) / 7 } as CSSProperties} />)}
</div>;
