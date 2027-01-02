"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { CinemaView, loadCinema } from "@/features/perabel/games/mahjong/effects/cinema-view";
import type { Scene } from "@/features/perabel/games/mahjong/effects/scenes";
import type { SheetStep } from "@/features/perabel/games/mahjong/effects/wins/sheet";
import type { Tier } from "@/features/perabel/games/mahjong/effects/wins/tiers";
import { kindName, tileName } from "@/features/perabel/games/mahjong/mahjong-art";
import { counting, scoreOfTier, scoreOfYaku, type MahjongScore, type MahjongSound } from "@/features/perabel/games/mahjong/mahjong-sound";
import type { Result, Win } from "@/features/perabel/games/mahjong/mahjong-types";
import { Running } from "@/features/perabel/games/mahjong/running";
import { paintTiles, Tiles } from "@/features/perabel/games/mahjong/tiles";
import { usePace } from "@/features/perabel/games/mahjong/pace";
import { greatHands, greatTime, limitName, stepAfter, winSteps, type Moment } from "@/features/perabel/games/mahjong/timeline";
import { useShow } from "@/features/perabel/games/mahjong/use-show";
import { drawYakuman, holdSprites, SHOW } from "@/features/perabel/games/mahjong/yakuman-scenes";
import { YAKU } from "@/features/perabel/games/mahjong/yaku";
import type { TableMatchState } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

const none: Moment[] = [];
/** Runs through the end of a hand and asks for the next one when everything has been seen. `key` belongs to one hand. */
export function useWinShow(match: Pick<TableMatchState, "stage" | "active" | "mine" | "send" | "game">, key: string, result: Result | null, sound: MahjongSound) {
  const { game, stage, active } = match, finished = game.phase === "finished", over = !!result && (stage === "roundEnd" || finished);
  const pace = usePace(), steps = over ? winSteps(result, pace) : none, points = Math.max(0, steps.findIndex(({ at }) => at === "total" || at === "gains"));
  // Whoever comes in late sees what is left, whoever wants less motion begins with the points, and a game that had ended before shows its result at once.
  const [step, go] = useShow(over ? key : null, steps.map(({ ms }) => ms), () => finished ? steps.length : game.endsAt && result?.wait ? stepAfter(steps, result.wait * 1000 - (game.endsAt - (game.serverNow ?? Date.now()))) : points, points);
  // The large pictures are fetched while the first hand is being played, so that nobody waits for them.
  useEffect(() => { const wait = setTimeout(() => void loadCinema().catch(() => {}), 4000); return () => clearTimeout(wait); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each hand
  useEffect(() => result ? paintTiles([...result.wins.flatMap((win) => [...win.tiles, win.tile, ...win.melds.flatMap(({ tiles }) => tiles)]), ...result.tenpai.flatMap(({ tiles }) => tiles), ...result.ura]) : undefined, [key, !result]);
  const now = steps[step], done = over && step >= steps.length;
  useEffect(() => {
    if (!now || !result) return;
    const win = result.wins[now.win];
    // The word over the table is heard with the other shows of the table.
    if (now.at === "call") return;
    if (now.at === "yakuman") { sound.stop(); sound.table.synth.duck(0.95, now.ms / 1000); sound.play(greatHands(win)[now.index] as MahjongScore); }
    else if (now.at === "yaku") { const { name, han } = win.score.yaku[now.index], score = name === "dora" || name === "ura" || name === "red" ? counting(han, name) : scoreOfYaku(name); sound.play(score ?? "tenpai"); }
    else if (now.at === "total") sound.play(scoreOfTier(limitName(win)) ?? "total");
    else sound.play(now.at);
  }, [key, step]); // eslint-disable-line react-hooks/exhaustive-deps
  // Every player asks once for each hand; whoever does not is not waited for longer than the clock allows.
  const asked = useRef(""), { send } = match;
  useEffect(() => {
    if (!done || !active || stage !== "roundEnd" || asked.current === key) return;
    asked.current = key;
    void send({ type: "ready" });
  }, [done, active, stage, key, send]);
  // The first press goes on to what everybody won or lost, and the next one ends the show.
  const skip = () => { const last = steps.length - 1; sound.stop(); go(step < last ? last : steps.length); };
  return { key, step, now, steps, /** Something is still being shown. */ busy: !!now, over, skip };
}

/** The moving picture of one yakuman for a device that cannot show the large ones. */
function YakumanScene({ hands, tiles, seconds }: { hands: { name: string; label: string }[]; tiles: number[]; seconds: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), told = useRef(hands), held = useRef(tiles);
  useEffect(holdSprites, []);
  useEffect(() => {
    const own = canvas.current, c = own?.getContext("2d");
    if (!own || !c) return;
    let frame = 0, start = 0;
    const run = (at: number) => {
      start ||= at;
      const { clientWidth: wide, clientHeight: high } = own, sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1_700_000 / Math.max(1, wide * high)));
      const w = Math.max(1, Math.round(wide * sharp)), h = Math.max(1, Math.round(high * sharp));
      if (own.width !== w || own.height !== h) { own.width = w; own.height = h; }
      // All great hands of this winner share the time of the show.
      const own1 = seconds / told.current.length, t = (at - start) / 1000, i = Math.min(told.current.length - 1, Math.floor(t / own1)), { name, label } = told.current[i];
      drawYakuman(c, w, h, name, label, Math.min(SHOW, (t - i * own1) / own1 * SHOW), held.current);
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [seconds]);
  return <canvas ref={canvas} className="mj-scene" role="img" aria-label={hands.map(({ label }) => label).join(", ")} />;
}

/** What the large picture shows at this moment. It stays the same picture from the tiles to the points of one winner. */
function useScene({ key, step, now, steps, over }: ReturnType<typeof useWinShow>, result: Result | null, indicators: number[], label: (name: string) => string, page: () => HTMLElement | null) {
  const first = steps.findLastIndex(({ at, win }, i) => i <= step && (at === "yakuman" ? i === step : at === "call" || steps[i - 1]?.at === "call" || steps[i - 1]?.at === "yakuman" || win !== steps[i - 1]?.win && at !== "gains")), id = over && steps[first] && now?.at !== "call" ? `${key}-${first}` : "";
  const great = ({ win: at, rate = 1, late = 0 }: Moment, id: string): Scene => { const win = result!.wins[at], names = greatHands(win); return { id, kind: "yakuman", rate, skip: late / 1000, long: greatTime(names.length) / 1000, hand: { names, labels: names.map(label), tiles: [...win.tiles, ...win.melds.flatMap(({ tiles }) => tiles), win.tile], yaku: win.score.yaku.map((one) => ({ name: label(one.name), han: one.han })), han: win.score.han, ...(win.score.yakuman > 1 && { times: { much: win.score.yakuman, label: `${label("yakuman")} ×${win.score.yakuman}` } }) } }; };
  const soon = over && now?.at === "call" && steps[step + 1]?.at === "yakuman" ? `${key}-${step + 1}` : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps -- as below
  const next = useMemo(() => soon ? great(steps[step + 1], soon) : null, [soon]);
  const scene = useMemo((): Scene | null => {
    if (!id || !result) return null;
    const begin = steps[first], win = result.wins[begin.win];
    if (begin.at === "yakuman") return great(begin, id);
    const parts: SheetStep[] = []; let from = 0, late = 0;
    for (let i = first; i < steps.length && steps[i].at !== "call"; i++) { const { at, index, ms } = steps[i]; if (i === step) late = from; if (at !== "call" && at !== "yakuman") parts.push({ at, index, from, long: ms / 1000 }); from += ms / 1000; }
    const boxes = (from: string) => [...page()?.querySelectorAll(from) ?? []].map((one) => one.getBoundingClientRect());
    return { id, late, kind: "sheet", plan: {
      tiles: win ? [...win.tiles, ...win.melds.flatMap(({ tiles }) => tiles), win.tile] : [], yaku: win?.score.yaku ?? [], steps: parts, tier: win ? limitName(win) as Tier : "", times: win?.score.yakuman || 1, indicators, ura: win ? result.ura : [], gains: result.gains.map((gain, seat) => ({ seat, gain })),
      places: () => ({ tiles: boxes(".mj-hand i"), ura: boxes(".mj-ura i"), rows: boxes(".mj-yaku li, .mj-tenpai li"), total: boxes(".mj-total")[0] ?? null, gains: [...page()?.querySelectorAll<HTMLElement>(".mj-gains li") ?? []].map((one) => ({ seat: Number(one.dataset.seat), box: one.getBoundingClientRect() })) }),
    } };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- a picture is told once, when it begins
  return [scene, next] as const;
}

type Match = Pick<TableMatchState, "t" | "name" | "seats" | "game">;
/** What lies over the table while the end of a hand is shown. It stands beside the chat and above the controls. */
export function WinShow({ match: { t, name, seats, game }, result, show, indicators }: { match: Match; result: Result | null; show: ReturnType<typeof useWinShow>; indicators: number[] }) {
  const { now, steps, over } = show, [slot, setSlot] = useState<HTMLSpanElement | null>(null), page = slot?.closest("main"), still = useReducedMotion(), box = useRef<HTMLElement>(null);
  const [works, setWorks] = useState(true), large = works && !still;
  const label = (name: string) => name === "counted" ? t("헤아림 역만") : name === "yakuman" ? t("역만") : YAKU[name] ? t(YAKU[name]) : name, [scene, next] = useScene(show, result, indicators, label, () => box.current);
  // The points stay until the next hand is dealt.
  const moment = now ?? steps.at(-1), waiting = over && !now && game.phase === "finished";
  const names = (tiles: number[]) => tiles.map((tile) => t(tileName(tile))).join(" ");
  /** The place of a seat among everybody, and how many places it has gone up or down with this hand. */
  const placeOf = (scores: number[], seat: number) => 1 + scores.filter((score, other) => score > scores[seat] || score === scores[seat] && other < seat).length;
  const moved = (seat: number) => result ? Math.sign(placeOf(game.scores.map((score, other) => score - result.gains[other]), seat) - placeOf(game.scores, seat)) : 0;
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
      const names = greatHands(win!);
      body = large ? <span key={`great-${moment.win}`} className="mj-name" role="img" aria-label={names.map(label).join(", ")} /> : <YakumanScene key={`great-${moment.win}`} hands={names.map((name) => ({ name, label: name === "counted" ? label(name) : `${label(name)} · ${t("역만")}` }))} tiles={[...win!.tiles, win!.tile, ...win!.melds.flatMap(({ tiles }) => tiles)]} seconds={moment.ms / 1000} />;
    } else body = <div key={win ? `win-${moment.at === "gains" ? last : moment.win}` : "draw"} className="mj-sheet" data-great={limit === "역만" || limit === "헤아림 역만" || undefined}>
      <header><strong>{how}</strong>{win && <span style={{ "--seat": seatColor(win.seat) } as CSSProperties}>{name(win.seat)}</span>}</header>
      {win && <>
        <div className="mj-hand">{row(win.tiles)}{win.melds.map((meld, i) => <span key={i}>{row(meld.tiles)}</span>)}<span className="mj-last">{row([win.tile])}</span></div>
        <div className="mj-dora"><span>{t("도라 표시패")} {row(indicators)}</span>{!!result.ura.length && <span className="mj-ura">{t("뒷도라")} {row(result.ura)}</span>}</div>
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
      {at === "gains" && <ul className="mj-gains">{seats.map((seat) => { const gain = result.gains[seat]; return <li key={seat} data-seat={seat} data-gain={gain > 0 ? "up" : gain < 0 ? "down" : undefined} data-move={moved(seat) || undefined} style={{ "--seat": seatColor(seat) } as CSSProperties}>
        <span><em>{placeOf(game.scores, seat)}{t("위")}</em>{name(seat)}{!win && result.type === "draw" && <small>{t(result.tenpai.some((one) => one.seat === seat) ? "텐파이" : "노텐")}</small>}</span><b>{gain > 0 ? "+" : gain < 0 ? "−" : ""}{Math.abs(gain).toLocaleString()}</b><strong><Running from={game.scores[seat] - gain} to={game.scores[seat]} /></strong>
      </li>; })}</ul>}
    </div>;
  }
  return <span ref={setSlot} hidden>{page && body && createPortal(<section ref={box} className="mj-show" data-at={moment?.at} data-large={large || undefined} aria-label={t("이번 국의 결과예요.")}>{large && <CinemaView scene={scene} next={next} onReady={setWorks} />}{body}{now && <button type="button" className="mj-skip" onClick={show.skip}>{t(now.at === "gains" ? "닫기" : "건너뛰기")}</button>}</section>, page)}</span>;
}
