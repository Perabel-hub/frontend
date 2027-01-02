"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { kindName, tileName } from "@/features/perabel/games/mahjong/mahjong-art";
import { playYakuman } from "@/features/perabel/games/mahjong/mahjong-sound";
import type { Result, Win } from "@/features/perabel/games/mahjong/mahjong-types";
import { Tiles } from "@/features/perabel/games/mahjong/tiles";
import { greatHands, limitName, winSteps, type Moment } from "@/features/perabel/games/mahjong/win-steps";
import { drawYakuman, holdSprites, SHOW } from "@/features/perabel/games/mahjong/yakuman-scenes";
import { YAKU } from "@/features/perabel/games/mahjong/yaku";
import { useTableSound } from "@/features/perabel/games/table-game/table-sound";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { seatColor } from "@/features/perabel/shared/game-catalog";

const none: Moment[] = [];
/** Runs through the end of a hand and asks for the next one when everything has been seen. `key` belongs to one hand. */
export function useWinShow(match: Pick<TableMatchState, "stage" | "active" | "mine" | "send" | "game">, key: string, result: Result | null) {
  const { game, stage, active } = match, finished = game.phase === "finished", over = !!result && (stage === "roundEnd" || finished);
  const steps = over ? winSteps(result) : none, sound = useTableSound();
  // Whoever comes in late, or wants less motion, begins with the points. A game that had ended before shows its result at once.
  const step = useSteps(over ? key : null, steps.map(({ ms }) => ms), finished ? steps.length : Math.max(0, steps.findIndex(({ at }) => at === "total" || at === "gains")));
  useEffect(holdSprites, []);
  const now = steps[step], done = over && step >= steps.length;
  useEffect(() => {
    if (!now || !result) return;
    const win = result.wins[now.win];
    if (now.at === "call") { sound.drum(0, 0.7); sound.drum(0.14, 0.8); if (win) sound.play("stamp", 5); }
    else if (now.at === "yakuman") playYakuman(sound, greatHands(win)[now.index]);
    else if (now.at === "hand") { for (let i = 0; i < 5; i++) sound.tick(i * 0.05); sound.play("slide"); }
    else if (now.at === "yaku" || now.at === "tenpai") sound.play("stamp", now.index);
    else if (now.at === "total") sound.play("total", limitName(win) ? 1 : 0);
    else sound.play("coins");
  }, [key, step]); // eslint-disable-line react-hooks/exhaustive-deps
  // Every player asks once for each hand; whoever does not is not waited for longer than the clock allows.
  const asked = useRef(""), { send } = match;
  useEffect(() => {
    if (!done || !active || stage !== "roundEnd" || asked.current === key) return;
    asked.current = key;
    void send({ type: "ready" });
  }, [done, active, stage, key, send]);
  return { now, steps, /** Something is still being shown. */ busy: !!now, over };
}

/** A number that runs up or down to its new value. */
function Running({ from, to }: { from: number; to: number }) {
  const still = useReducedMotion(), [shown, setShown] = useState(from);
  useEffect(() => {
    if (still) return;
    let frame = 0, start = 0;
    const run = (at: number) => {
      start ||= at;
      const k = Math.min(1, (at - start) / 1100);
      setShown(Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 100) * 100);
      if (k < 1) frame = requestAnimationFrame(run); else setShown(to);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [from, to, still]);
  return <>{(still ? to : shown).toLocaleString()}</>;
}

/** The moving picture of one yakuman. */
function YakumanScene({ name, label, tiles }: { name: string; label: string; tiles: number[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const own = canvas.current, c = own?.getContext("2d");
    if (!own || !c) return;
    let frame = 0, start = 0;
    const run = (at: number) => {
      start ||= at;
      const { clientWidth: wide, clientHeight: high } = own, sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1_700_000 / Math.max(1, wide * high)));
      const w = Math.max(1, Math.round(wide * sharp)), h = Math.max(1, Math.round(high * sharp));
      if (own.width !== w || own.height !== h) { own.width = w; own.height = h; }
      drawYakuman(c, w, h, name, label, Math.min(SHOW, (at - start) / 1000), tiles);
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [name, label, tiles]);
  return <canvas ref={canvas} className="mj-scene" role="img" aria-label={label} />;
}

type Match = Pick<TableMatchState, "t" | "name" | "seats" | "game">;
/** What lies over the table while the end of a hand is shown. It stands beside the chat and above the controls. */
export function WinShow({ match: { t, name, seats, game }, result, show: { now, steps, over }, indicators }: { match: Match; result: Result | null; show: ReturnType<typeof useWinShow>; indicators: number[] }) {
  const [slot, setSlot] = useState<HTMLSpanElement | null>(null), page = slot?.closest("main");
  // The points stay until the next hand is dealt.
  const moment = now ?? steps.at(-1), waiting = over && !now && game.phase === "finished";
  const names = (tiles: number[]) => tiles.map((tile) => t(tileName(tile))).join(" ");
  const row = (tiles: number[]) => <Tiles tiles={tiles} name={names(tiles)} />;
  let body: ReactNode = null;
  if (over && result && moment && !waiting) {
    const { at, index } = moment, last = result.wins.length - 1, win: Win | undefined = result.wins[at === "gains" ? last : moment.win];
    const how = win ? t(win.seat === win.from ? "쯔모" : "론") : t(result.type === "draw" ? "유국" : "구종구패");
    const seen = win && (at === "yaku" ? index + 1 : at === "total" || at === "gains" ? win.score.yaku.length : 0), limit = win ? limitName(win) : "";
    if (at === "call") body = <div key={`call-${moment.win}`} className="mj-call" style={win && { "--seat": seatColor(win.seat) } as CSSProperties}>
      <b>{how}</b>{win && <span>{name(win.seat)}{win.seat === win.from ? "" : ` ← ${name(win.from)}`}</span>}
    </div>;
    else if (at === "yakuman") {
      const great = greatHands(win!)[index];
      body = <YakumanScene key={`${moment.win}-${great}`} name={great} label={great === "counted" ? t("헤아림 역만") : `${t(YAKU[great] ?? great)} · ${t("역만")}`} tiles={[...win!.tiles, win!.tile, ...win!.melds.flatMap(({ tiles }) => tiles)]} />;
    } else body = <div key={win ? `win-${moment.at === "gains" ? last : moment.win}` : "draw"} className="mj-sheet" data-great={limit === "역만" || limit === "헤아림 역만" || undefined}>
      <header><strong>{how}</strong>{win && <span style={{ "--seat": seatColor(win.seat) } as CSSProperties}>{name(win.seat)}</span>}</header>
      {win && <>
        <div className="mj-hand">{row(win.tiles)}{win.melds.map((meld, i) => <span key={i}>{row(meld.tiles)}</span>)}<span className="mj-last">{row([win.tile])}</span></div>
        <div className="mj-dora"><span>{t("도라 표시패")} {row(indicators)}</span>{!!result.ura.length && <span>{t("뒷도라")} {row(result.ura)}</span>}</div>
        <ol className="mj-yaku" data-many={win.score.yaku.length > 5 || undefined}>{win.score.yaku.map((yaku, i) => <li key={yaku.name} data-seen={i < seen! || undefined} aria-hidden={i >= seen!}>
          <span>{t(YAKU[yaku.name] ?? yaku.name)}</span><b>{win.score.yakuman ? t("역만") : `${yaku.han}${t("판 (마작)")}`}</b>
        </li>)}</ol>
        {(at === "total" || at === "gains") && <div className="mj-total" role="status">
          <span>{win.score.yakuman ? "" : `${win.score.han}${t("판 (마작)")} ${win.score.fu}${t("부")}`}</span>
          {limit && <em>{t(limit)}{win.score.yakuman > 1 ? ` ×${win.score.yakuman}` : ""}</em>}
          <strong><Running from={0} to={win.points} />{t("점")}</strong>
        </div>}
      </>}
      {!win && <ol className="mj-tenpai">{result.tenpai.map((one, i) => (at === "gains" || i <= index) && <li key={one.seat}>
        <strong>{name(one.seat)}</strong><span>{one.waits.length ? `${t("텐파이")} · ${one.waits.map((kind) => t(kindName(kind))).join(", ")}` : ""}</span>{row(one.tiles)}
      </li>)}</ol>}
      {at === "gains" && <ul className="mj-gains">{seats.map((seat) => { const gain = result.gains[seat]; return <li key={seat} data-gain={gain > 0 ? "up" : gain < 0 ? "down" : undefined} style={{ "--seat": seatColor(seat) } as CSSProperties}>
        <span>{name(seat)}</span><b>{gain > 0 ? "+" : gain < 0 ? "−" : ""}{Math.abs(gain).toLocaleString()}</b><strong><Running from={game.scores[seat] - gain} to={game.scores[seat]} /></strong>
      </li>; })}</ul>}
    </div>;
  }
  return <span ref={setSlot} hidden>{page && body && createPortal(<section className="mj-show" data-at={moment?.at} aria-label={t("이번 국의 결과예요.")}>{body}</section>, page)}</span>;
}
