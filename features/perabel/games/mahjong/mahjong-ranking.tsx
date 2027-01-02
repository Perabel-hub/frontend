import { useEffect, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { MahjongSound } from "@/features/perabel/games/mahjong/mahjong-sound";
import { Running } from "@/features/perabel/games/mahjong/running";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { laurel } from "@/features/perabel/shared/game-result-dialog";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/mahjong/mahjong-ranking.css";

type Row = { id: string; seat: number; name: string; score: number };
/** Who has as many points as another is placed by the order of the seats, as the server does it; those who won come first. */
export const placed = (rows: Row[], winners: string[]) => [...rows].sort((a, b) => Number(winners.includes(b.id)) - Number(winners.includes(a.id)) || b.score - a.score || a.seat - b.seat);
/** The lamps over the table go out before anybody is called, and the best one is waited for the longest. */
const LAMPS = 900, NEXT = 620, BEST = 1150;

/** The end of a game: the last place is written first, and the best one appears under the phoenix. */
export function MahjongRanking({ id, rows, winners, start, viewerId, sound }: { id: string; rows: Row[]; winners: string[]; /** With how many points everybody began. */ start: number; viewerId: string; sound: MahjongSound }) {
  const t = useTranslation(), order = placed(rows, winners), count = order.length, step = useSteps(`${id}/ranking`, order.map((_, i) => i ? i === count - 1 ? BEST : NEXT : LAMPS), 0);
  useEffect(() => {
    if (step < 0) return;
    sound.play(step === 0 ? "lampsOut" : step === count ? "crowned" : "placed", { loud: 0.7 + step * 0.1 });
  }, [step, count, sound]);
  return <div className="mj-rank" data-done={step === count}>
    {order.map(({ id: who, seat, name, score }, at) => {
      const shown = at >= count - step, gain = score - start, more = gain > 0 ? "+" : gain < 0 ? "−" : "±";
      const points = <p className="mj-rank-points"><strong>{shown ? <Running from={start} to={score} /> : ""}</strong><small data-gain={gain > 0 ? "up" : gain < 0 ? "down" : undefined}>{more}{Math.abs(gain).toLocaleString()}</small></p>;
      return <section key={who} data-place={at + 1} data-shown={shown} data-mine={who === viewerId} aria-hidden={!shown} style={{ "--seat": seatColor(seat) } as CSSProperties}>
        <b className="mj-rank-place">{at + 1}<small>{t("위")}</small></b>
        <span className="mj-rank-face" aria-hidden="true">{!at && laurel()}<i><RoomAvatar id={who} number={seat + 1} /></i></span>
        <h3 title={name}>{name}</h3>{points}
      </section>;
    })}
  </div>;
}
/** Gold leaf that sinks through the dark. */
export const mahjongScenery = <div className="result-scene" aria-hidden="true">
  <span className="result-rays" />
  {Array.from({ length: 26 }, (_, i) => <i key={i} data-kind={i % 2 * 2} style={{ "--x": `${(i * 61.8) % 100}%`, "--wait": `${3.4 + ((i * 37) % 50) / 12}s`, "--time": `${4.6 + ((i * 13) % 10) / 3}s`, "--sway": `${((i * 29) % 90) - 45}px`, "--size": 0.6 + ((i * 7) % 6) / 8 } as CSSProperties} />)}
</div>;
