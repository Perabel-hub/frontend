"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, X } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { bench, resetBench } from "@/features/perabel/games/mahjong/cinematic/core/bench";
import { createCinema, type Cinema } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { prepare } from "@/features/perabel/games/mahjong/effects/scenes";
import { greatTime } from "@/features/perabel/games/mahjong/timeline";
import { YAKU } from "@/features/perabel/games/mahjong/yaku";
import type { Quality } from "@/features/perabel/games/table/graphics";
import { clock } from "@/features/perabel/shared/effects/clock";
import "@/features/perabel/games/mahjong/cinematic/film-bench.css";

const HANDS = ["daisangen", "kokushi", "suuankou", "shousuushii", "daisuushii", "tsuuiisou", "chinroutou", "ryuuiisou", "chuuren", "suukantsu", "tenhou", "chiihou", "counted", "daisangen+tsuuiisou", "daisangen+suuankou", "daisuushii+tsuuiisou", "tenhou+daisangen", "tenhou+kokushi", "daisuushii+tsuuiisou+suuankou+suukantsu"];
const SHAPES = ["", "1920×1080", "360×800", "375×812", "390×844", "412×915", "768×1024", "844×390"], LAYERS = { all: "전체", air: "입자만", solid: "입자 없이" } as const, QUALITIES = { low: "낮음", medium: "보통", high: "높음", ultra: "최고" } as const;
/** An example of thirteen tiles and one more, and of the yaku that make a counted yakuman. */
const TILES = [124, 125, 126, 128, 129, 130, 132, 133, 134, 12, 16, 20, 56, 57], COUNTED = [["riichi", 1], ["ippatsu", 1], ["tsumo", 1], ["pinfu", 1], ["chinitsu", 6], ["ittsu", 2], ["dora", 1]] as const;

/** Looks at the film of a great hand at any moment, in the shape of any screen and from any side. */
export function FilmBench() {
  const t = useTranslation(), [open, setOpen] = useState(false), [hand, setHand] = useState(HANDS[0]), [shape, setShape] = useState(""), [tier, setTier] = useState<Quality | "ultra">("high"), [layer, setLayer] = useState<keyof typeof LAYERS>("all"), [runs, setRuns] = useState(false), [safe, setSafe] = useState(false), [failed, setFailed] = useState(false);
  const at = useRef(0), box = useRef<HTMLDivElement>(null), cinema = useRef<Cinema | null>(null), slider = useRef<HTMLInputElement>(null), shown = useRef<HTMLOutputElement>(null), again = useRef(() => {}), running = useRef(false);
  const long = greatTime(hand.split("+").length) / 1000, [wide, high] = shape.split("×").map(Number), label = (name: string) => name === "counted" ? t("헤아림 역만") : t(YAKU[name] ?? name);
  const tell = () => { if (slider.current) slider.current.value = String(at.current); if (shown.current) shown.current.value = `${at.current.toFixed(2)}s`; };
  useEffect(() => { running.current = runs; }, [runs]);
  useEffect(() => { bench.layer = layer; }, [layer]);
  useEffect(() => {
    const own = box.current; if (!open || !own) return;
    const canvas = own.appendChild(document.createElement("canvas")); let gone = false, before = clock.now();
    const moment = () => { const now = clock.now(); if (running.current) { at.current = Math.min(long, at.current + (now - before) / 1000); tell(); } before = now; return at.current; };
    try { cinema.current = createCinema(canvas, tier === "ultra" ? "high" : tier, tier, moment); } catch { queueMicrotask(() => setFailed(true)); canvas.remove(); return; }
    const names = hand.split("+"), id = `bench/${hand}`;
    void prepare({ id, kind: "yakuman", rate: 1, skip: 0, long, hand: { names, labels: names.map(label), tiles: TILES, han: 13, yaku: hand === "counted" ? COUNTED.map(([name, han]) => ({ name: label(name), han })) : [], ...(names.length > 1 && { times: { much: names.length, label: `${t("역만")} ×${names.length}` } }) } })
      .then((make) => { if (gone) return; setFailed(false); again.current = () => cinema.current?.play(id, make); again.current(); }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; again.current = () => {}; cinema.current?.dispose(); cinema.current = null; canvas.remove(); };
  }, [open, hand, tier]); // eslint-disable-line react-hooks/exhaustive-deps -- another language is told with the next film
  useEffect(() => resetBench, []);
  const close = () => { setOpen(false); setRuns(false); setLayer("all"); resetBench(); };
  const drag = useRef<[number, number] | null>(null);
  return <div className="film-bench">
    {!open ? <button type="button" onClick={() => setOpen(true)}>{t("역만 장면 살펴보기")}</button> : <>
      <label><select aria-label={t("역만")} value={hand} onChange={(event) => { at.current = 0; tell(); setHand(event.target.value); }}>{HANDS.map((each) => <option key={each} value={each}>{each.split("+").map(label).join(" + ")}</option>)}</select>
        <button type="button" aria-label={t("닫기")} title={t("닫기")} onClick={close}><X size={15} aria-hidden="true" /></button></label>
      <label><button type="button" aria-label={runs ? t("일시정지") : t("이어서 재생")} onClick={() => { if (!runs && at.current >= long) { at.current = 0; again.current(); } setRuns(!runs); }}>{runs ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}</button>
        {/* What has flown already cannot fly back, so a film begins anew for an earlier moment. */}
        <input ref={slider} type="range" min={0} max={long} step={0.01} defaultValue={0} aria-label={t("장면 시각")} onChange={(event) => { at.current = Number(event.target.value); tell(); }} onPointerUp={() => again.current()} /><output ref={shown}>0.00s</output></label>
      <label><span>{t("화면 비율")}</span><select value={shape} onChange={(event) => setShape(event.target.value)}>{SHAPES.map((each) => <option key={each} value={each}>{each || t("창 전체")}</option>)}</select></label>
      <div role="group" aria-label={t("보이는 것")}>{(Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((each) => <button key={each} type="button" aria-pressed={layer === each} onClick={() => setLayer(each)}>{t(LAYERS[each])}</button>)}</div>
      <div role="group" aria-label={t("그래픽 품질")}>{(Object.keys(QUALITIES) as (keyof typeof QUALITIES)[]).map((each) => <button key={each} type="button" aria-pressed={tier === each} onClick={() => setTier(each)}>{t(QUALITIES[each])}</button>)}</div>
      <div role="group" aria-label={t("카메라")}><button type="button" onClick={() => Object.assign(bench, { turn: 0, rise: 0, near: 1 })}>{t("카메라 처음으로")}</button><button type="button" aria-pressed={safe} onClick={() => setSafe(!safe)}>{t("안전 영역")}</button></div>
      {failed && <p role="alert">{t("이 기기에서는 장면을 재생할 수 없어요.")}</p>}
      {createPortal(<div className="film-bench-stage"><div ref={box} className="film-bench-frame" style={wide ? { width: `min(${wide}px, 100vw, calc(100dvh * ${wide / high}))`, aspectRatio: `${wide} / ${high}` } : { width: "100%", height: "100%" }}
        onPointerDown={(event) => { drag.current = [event.clientX, event.clientY]; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerUp={() => { drag.current = null; }}
        onPointerMove={(event) => { if (!drag.current) return; bench.turn -= (event.clientX - drag.current[0]) * 0.006; bench.rise = Math.max(-1.2, Math.min(1.2, bench.rise + (event.clientY - drag.current[1]) * 0.005)); drag.current = [event.clientX, event.clientY]; }}
        onWheel={(event) => { bench.near = Math.max(0.3, Math.min(3, bench.near * Math.exp(event.deltaY * 0.001))); }}>{safe && <i className="film-bench-safe" />}</div></div>, document.body)}
    </>}
  </div>;
}
