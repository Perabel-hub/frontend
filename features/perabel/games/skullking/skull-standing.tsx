import { motion, useReducedMotion } from "motion/react";
import { Crown } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { rank } from "@/features/perabel/games/skullking/skull-places";
import "@/features/perabel/games/skullking/skull-standing.css";

type Row = { id: string; name: string; score: number; /** What this round has brought. */ points: number };
/** The old order is seen for a moment, then the rows move to their new places. */
const WAITS = [350, 800, 700];
/** Between two rounds: who has overtaken whom. Rows glide to their new places, the crown goes to the new leader, and the best of the round get a laurel. */
export function SkullStanding({ id, rows, viewerId }: { id: string; rows: Row[]; viewerId: string }) {
  const t = useTranslation(), still = !!useReducedMotion(), step = useSteps(id, WAITS, 0), moved = still || step > 1;
  const before = rank(rows.map(({ score, points }) => score - points)), after = rank(rows.map(({ score }) => score)), now = moved ? after : before, best = Math.max(...rows.map(({ points }) => points));
  const was = new Map(before.map(({ seat }, i) => [seat, i])), led = now.filter(({ place }) => place === 1).length < rows.length;
  if (!still && !step) return null;
  return <section className="skull-standing" aria-label={t("현재 순위")} data-moved={moved}>
    <ol>{now.map(({ seat, place }, i) => {
      const { id: who, name, score, points } = rows[seat], up = moved && (was.get(seat) ?? i) > i;
      return <motion.li key={who} layout={still ? false : "position"} transition={{ type: "spring", stiffness: 210, damping: 24, delay: i * 0.035 }} data-up={up} data-mine={who === viewerId}>
        <b>{place}</b>
        <span className="skull-standing-face" aria-hidden="true"><RoomAvatar id={who} number={seat + 1} />{place === 1 && led && <motion.i layoutId={still ? undefined : `${id}/crown-${now.slice(0, i).length}`}><Crown size={13} /></motion.i>}</span>
        <strong title={name}>{name}</strong>
        {moved && best > 0 && points === best && <svg className="skull-standing-laurel" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C6 20 3 15 4 7M12 21c6-1 9-6 8-14" />{[7, 11, 15].map((y) => <g key={y}><ellipse cx={y === 15 ? 6.4 : 4.6} cy={y} rx="1.5" ry="2.7" transform={`rotate(-28 5 ${y})`} /><ellipse cx={y === 15 ? 17.6 : 19.4} cy={y} rx="1.5" ry="2.7" transform={`rotate(28 19 ${y})`} /></g>)}</svg>}
        <em>{(moved ? score : score - points).toLocaleString()}</em>
      </motion.li>;
    })}</ol>
  </section>;
}
