"use client";
import { useEffect, useRef } from "react";
import { FastForward } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { Layer } from "@/features/perabel/games/board/board-show";
import { countStep, countTiming, landWaves } from "@/features/perabel/games/go/go-timing";
import type { GoSound } from "@/features/perabel/games/go/sound/go-sound";
import { runOf, type GoCount } from "@/features/perabel/games/go/use-go-count";
import { clock } from "@/features/perabel/shared/effects/clock";
import { memberName, type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/games/go/go-show.css";

/** A number that runs up to its value and slows down before it. Halves are only seen at the end. */
function Rolling({ to, ms }: { to: number; ms: number }) {
  const out = useRef<HTMLSpanElement>(null), from = useRef(0);
  useEffect(() => {
    const begin = clock.now(), first = from.current;
    let frame = 0;
    const run = () => {
      const t = Math.min(1, (clock.now() - begin) / ms), value = t >= 1 ? to : Math.round(first + (to - first) * (1 - (1 - t) ** 2));
      from.current = value;
      if (out.current) out.current.textContent = String(value);
      if (t < 1) frame = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return <span ref={out}>0</span>;
}

/** Lets the end of a match be heard, once and only by those who were there. */
export function useEndSound(g: BoardView, { tally, step, ending }: GoCount, sound: GoSound, viewerId: string) {
  const heard = useRef({ run: "", step: -1 }), run = runOf(g);
  useEffect(() => {
    // Whoever comes later finds a match that has ended long ago.
    if (!ending) { heard.current = { run, step: -1 }; return; }
    if (heard.current.run !== run || heard.current.step >= step) return;
    const from = heard.current.step, last = ending === "count" ? countStep.told : 0;
    heard.current.step = step;
    if (from < last && step >= last) {
      const lead = tally ? Math.abs(tally.total[0] - tally.total[1]) : 0, kind = ending === "draw" || !g.winnerId ? "draw" : ending !== "count" ? ending : g.winnerId === viewerId ? "win" : g.players.includes(viewerId) ? "loss" : "watch";
      // What was still being counted when the player asked for the result is not finished.
      if (ending === "count" && step > last) sound.hush();
      sound.result(kind, lead === 0.5);
    } else if (ending === "count" && tally) {
      if (step === countStep.clear) sound.clear(g.deadStones?.length ?? 0);
      else if (step === countStep.land) sound.land(landWaves(tally.land, g.width).regions, tally.land[0].length + tally.land[1].length);
      else if (step === countStep.sum) sound.add();
    }
  }, [g, run, tally, step, ending, sound, viewerId]);
}

/** Counts a finished match of Go: the land, then stones and komi run up beside each other, until the margin that the server has confirmed is read. */
export function GoCountShow({ game: g, room, count: { tally, step, showing, ending, skip } }: { game: BoardView; room: GameRoom; count: GoCount }) {
  const t = useTranslation();
  if (!tally || !showing || ending !== "count") return null;
  const { land, stones, komi } = tally, total = g.score ?? tally.total, lead = Math.abs(total[0] - total[1]), ahead = lead ? Number(total[1] > total[0]) : -1;
  const sides = ["흑", "백"], told = step >= countStep.told, summed = step >= countStep.sum;
  const sum = (side: number) => (summed ? total[side] : step >= countStep.land ? land[side].length : 0), time = (summed ? countTiming.sum : countTiming.land) * 0.86, both = sum(0) + sum(1);
  return <Layer>
    <section className="go-tally" aria-label={t("계가")} data-told={told} data-half={lead === 0.5}>
      {[0, 1].map((side) => <div key={side} className="go-tally-side" data-side={side} data-ahead={told && ahead === side}>
        <header><i aria-hidden="true" /><b>{t(sides[side])}</b><span>{memberName(room, g.players[side])}</span></header>
        <strong><Rolling to={sum(side)} ms={time} /></strong>
        <dl>
          <div data-on={step >= countStep.land}><dt>{t("집")}</dt><dd>{land[side].length}</dd></div>
          <div data-on={summed}><dt>{t("놓인 돌")}</dt><dd>{stones[side]}</dd></div>
          <div data-on={summed}><dt>{t("덤")}</dt><dd>{side ? komi : 0}</dd></div>
        </dl>
      </div>)}
      <div className="go-tally-bar" aria-hidden="true"><i style={{ width: `${both ? sum(0) / both * 100 : 50}%`, transitionDuration: `${time}ms` }} /></div>
      <p role="status">{told ? ahead < 0 ? t("두 사람의 집이 같아요") : <><b>{t(["흑 승리", "백 승리"][ahead])}</b> <em>{lead === 0.5 ? t("반집") : t(`${lead}집`)}</em></>
        : t(["죽은 돌을 들어내요", "집을 세고 있어요", "돌과 덤을 더해요"][step])}</p>
      <button type="button" onClick={skip}><FastForward size={15} aria-hidden="true" />{t("결과 보기")}</button>
    </section>
  </Layer>;
}
