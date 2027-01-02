"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { Pause, Play, SkipForward, Volume2 } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { EffectTools } from "@/features/perabel/effects/effect";
import { qualities, qualityNames, type Quality } from "@/features/perabel/games/table/graphics";
import { clock, luck } from "@/features/perabel/shared/effects/clock";
import { useView3D } from "@/features/perabel/shared/use-view-3d";

const PACES = [0.25, 0.5, 1, 2], FRAME = 1000 / 60;
/** What happens once a show is over. */
export const orders = ["once", "again", "next"] as const;
export type Order = (typeof orders)[number];
const orderNames: Record<Order, string> = { once: "한 번만", again: "되풀이", next: "차례로" };

/** What the page moves by itself keeps to the pace of the shows as well. */
function pageMotion(change: (motion: Animation) => void) {
  for (const motion of document.getAnimations()) if (!((motion.effect as KeyframeEffect | null)?.target as Element | null)?.closest(".effects-panel")) change(motion);
}

/** How the shows run and what they take of the device. Everything is as before once this closes. */
export function EffectsTools({ tools, order, onOrder }: { tools?: EffectTools; order: Order; onOrder: (order: Order) => void }) {
  const t = useTranslation(), { quality, draw } = useView3D(), [pace, setPace] = useState(1), [still, setStill] = useState(false), [seed, setSeed] = useState<number | null>(null);
  const [level, setLevel] = useState<Quality | "most" | null>(null), [sound, setSound] = useState(tools?.sounds?.[0]?.id ?? ""), numbers = useRef<HTMLDListElement>(null), before = useRef<Quality | null>(null);
  const rate = still ? 0 : pace;
  useEffect(() => {
    clock.pace(rate);
    if (rate === 1) { pageMotion((motion) => { motion.playbackRate = 1; }); return; }
    // Whatever starts to move later has to follow too.
    let frame = requestAnimationFrame(function follow() {
      pageMotion((motion) => { if (motion.playbackRate !== rate) motion.playbackRate = rate; });
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [rate]);
  useEffect(() => { luck.fix(seed); }, [seed]);
  useEffect(() => {
    tools?.measure?.(true);
    let frame = 0, count = 0, longest = 0, last = performance.now(), since = last;
    frame = requestAnimationFrame(function measure(at) {
      count++; longest = Math.max(longest, at - last); last = at;
      if (at - since > 500) {
        const told = { ...tools?.read?.(), fps: Math.round(count * 1000 / (at - since)), longest: Math.round(longest) } as Record<string, number | undefined>;
        for (const cell of numbers.current?.querySelectorAll<HTMLElement>("dd") ?? []) cell.textContent = told[cell.dataset.of!]?.toLocaleString() ?? "–";
        count = longest = 0; since = at;
      }
      frame = requestAnimationFrame(measure);
    });
    return () => { cancelAnimationFrame(frame); tools?.measure?.(false); };
  }, [tools]);
  const [Bench, setBench] = useState<ComponentType | null>(null);
  useEffect(() => {
    let gone = false;
    void tools?.bench?.().then((made) => { if (!gone) setBench(() => made); }, () => {});
    return () => { gone = true; };
  }, [tools]);
  const restore = useRef(() => {});
  useEffect(() => { restore.current = () => { if (before.current) draw(before.current); }; });
  useEffect(() => () => { clock.pace(1); luck.fix(null); pageMotion((motion) => { motion.playbackRate = 1; }); tools?.force?.(null); restore.current(); }, [tools]);
  function choose(next: Quality | "most") {
    before.current ??= quality;
    setLevel(next);
    tools?.force?.(next);
    draw(next === "most" ? "high" : next);
  }
  function step() {
    clock.step(FRAME);
    pageMotion((motion) => { if (motion.currentTime !== null) motion.currentTime = Number(motion.currentTime) + FRAME; });
  }
  const told: [string, string][] = [["fps", "FPS"], ["longest", t("가장 긴 프레임(ms)")], ...(tools?.read ? [["particles", t("입자")], ["bodies", t("파편")], ["calls", "Draw call"], ["triangles", t("삼각형")], ["textures", t("텍스처")], ["geometries", t("지오메트리")]] as [string, string][] : [])];
  return <div className="effects-tools">
    <div role="group" aria-label={t("재생 속도")}>
      <button type="button" aria-label={still ? t("이어서 재생") : t("일시정지")} title={still ? t("이어서 재생") : t("일시정지")} onClick={() => setStill(!still)}>{still ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>
      <button type="button" disabled={!still} aria-label={t("한 프레임 앞으로")} title={t("한 프레임 앞으로")} onClick={step}><SkipForward size={15} aria-hidden="true" /></button>
      {PACES.map((each) => <button key={each} type="button" aria-pressed={pace === each} onClick={() => setPace(each)}>{each}×</button>)}
    </div>
    <div role="group" aria-label={t("재생 순서")}>{orders.map((each) => <button key={each} type="button" aria-pressed={order === each} onClick={() => onOrder(each)}>{t(orderNames[each])}</button>)}</div>
    <div role="group" aria-label={t("그래픽 품질")}>
      {qualities.map((each) => <button key={each} type="button" aria-pressed={(level ?? quality) === each} onClick={() => choose(each)}>{t(qualityNames[each])}</button>)}
      {tools?.force && <button type="button" aria-pressed={level === "most"} onClick={() => choose("most")}>{t("최고")}</button>}
    </div>
    {tools?.seeded && <label><input type="checkbox" checked={seed !== null} onChange={(event) => setSeed(event.target.checked ? 1 : null)} /><span>{t("같은 난수로 재생")}</span>
      <input type="number" aria-label={t("난수 번호")} min={1} max={99999} disabled={seed === null} value={seed ?? 1} onChange={(event) => setSeed(Math.max(1, Math.floor(Number(event.target.value)) || 1))} /></label>}
    {tools?.sounds && <label><select aria-label={t("소리만 듣기")} value={sound} onChange={(event) => setSound(event.target.value)}>{tools.sounds.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
      <button type="button" aria-label={t("소리만 듣기")} title={t("소리만 듣기")} onClick={() => tools.hear?.(sound)}><Volume2 size={15} aria-hidden="true" /></button></label>}
    {Bench && <Bench />}
    <dl ref={numbers}>{told.map(([of, name]) => <div key={of}><dt>{name}</dt><dd data-of={of}>–</dd></div>)}</dl>
  </div>;
}
