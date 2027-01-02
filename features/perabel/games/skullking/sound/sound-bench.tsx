"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Play, Square } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { SOUND_NAMES } from "@/features/perabel/games/skullking/skullking-effects";
import { feltAs, scoreNames, tableSound, type Score } from "@/features/perabel/games/skullking/skull-sound";
import { sayAlone } from "@/features/perabel/games/skullking/skull-voice";
import { BUSES, type Bus } from "@/features/perabel/games/skullking/sound/scores";
import { heardOf, scenarios, type Scenario } from "@/features/perabel/games/skullking/sound/scenarios";
import { setSoundSettings, soundSettings, useSoundSettings } from "@/features/perabel/games/skullking/sound/settings";
import { clock } from "@/features/perabel/shared/effects/clock";
import { effectsVolume, setEffectsVolume } from "@/features/perabel/shared/use-effects-volume";
import "@/features/perabel/games/skullking/sound/sound-bench.css";

type Before = typeof import("@/features/perabel/games/skullking/sound/before");
const BUS_NAMES: Record<Bus, string> = { ui: "조작", card: "카드", character: "캐릭터", combat: "전투", reward: "보상", alert: "알림", voice: "음성" };
/** How long the old sound is heard before the new one follows. */
const PAUSE = 2600;

/** Where administrators hear every sound of Skull King alone, beside what it was before, and in the situations that matter. */
export function SoundBench() {
  const t = useTranslation(), { calm } = useSoundSettings(), [name, setName] = useState<Score>("red"), [scenario, setScenario] = useState(scenarios[0].id);
  const [even, setEven] = useState(true), [mono, setMono] = useState(false), [solo, setSolo] = useState<Bus | "">(""), [running, setRunning] = useState(false), [before, setBefore] = useState<Before | null>(null);
  const old = useRef<ReturnType<Before["createBefore"]> | null>(null), stops = useRef<(() => void)[]>([]), peakCell = useRef<HTMLElement>(null), loudCell = useRef<HTMLElement>(null), countCell = useRef<HTMLElement>(null);
  useEffect(() => {
    let gone = false;
    void import("@/features/perabel/games/skullking/sound/before").then((made) => { if (!gone) { old.current = made.createBefore(); setBefore(made); } });
    return () => { gone = true; old.current?.dispose(); old.current = null; };
  }, []);
  useEffect(() => () => { for (const stop of stops.current) stop(); const mixer = tableSound()?.mixer; mixer?.solo(null); mixer?.mono(false); }, []);
  useEffect(() => {
    let frame = 0, meter: AnalyserNode | null = null, held = 0, since = 0;
    const data = new Float32Array(2048), told = (value: number) => value > 1e-5 ? `${(20 * Math.log10(value)).toFixed(1)} dB` : "–";
    frame = requestAnimationFrame(function measure(at) {
      meter ??= tableSound()?.mixer.meter() ?? null;
      if (meter) {
        meter.getFloatTimeDomainData(data);
        let top = 0, sum = 0;
        for (const value of data) { top = Math.max(top, Math.abs(value)); sum += value * value; }
        if (top >= held || at - since > 1500) { held = top; since = at; }
        if (peakCell.current) peakCell.current.textContent = told(held);
        if (loudCell.current) loudCell.current.textContent = told(Math.sqrt(sum / data.length));
        if (countCell.current) countCell.current.textContent = String(tableSound()?.count ?? 0);
      }
      frame = requestAnimationFrame(measure);
    });
    return () => { cancelAnimationFrame(frame); meter?.disconnect(); };
  }, []);
  function halt() { for (const stop of stops.current) stop(); stops.current = []; old.current?.stop(); tableSound()?.stop(); setRunning(false); }
  const now = () => { const table = tableSound(); table?.mixer.unlock(); table?.play(name); }, then = () => old.current?.play(name, { felt: even ? feltAs(name) : undefined });
  function hear(which: "new" | "old" | "both") {
    halt();
    if (which === "new") now(); else then();
    if (which === "both") stops.current = [clock.after(PAUSE, now)];
  }
  /** Plays a whole situation with the new sounds or the old ones, and gives back what it has changed. */
  function run({ moments, ms }: Scenario, former: boolean) {
    halt();
    const table = tableSound(), volume = effectsVolume(), was = soundSettings().calm;
    table?.mixer.unlock();
    const giveBack = () => { if (moments.some((one) => one.volume !== undefined)) setEffectsVolume(volume); if (moments.some((one) => one.calm !== undefined)) setSoundSettings({ calm: was }); if (moments.some((one) => one.mono !== undefined)) table?.mixer.mono(mono); };
    const waits = moments.map((one) => clock.after(one.at, () => {
      const score = heardOf(one);
      if (one.volume !== undefined) setEffectsVolume(one.volume);
      if (one.calm !== undefined) setSoundSettings({ calm: one.calm });
      if (one.mono !== undefined) table?.mixer.mono(one.mono);
      if (one.stop) { old.current?.stop(); table?.stop(); }
      if (score) { if (former) old.current?.play(score, { step: one.step }); else table?.play(score, { step: one.step, x: one.x }); }
      if (one.card !== undefined && one.say !== false) { const play = { card: one.card, as: one.as }; if (former) old.current?.say(play); else sayAlone(play); }
    }));
    stops.current = [...waits, clock.after(ms, () => { stops.current = []; giveBack(); setRunning(false); }), giveBack];
    setRunning(true);
  }
  const chosen = scenarios.find(({ id }) => id === scenario)!, had = before?.hadBefore(name);
  return <details className="sound-bench">
    <summary>{t("사운드 비교")}</summary>
    <label><select aria-label={t("효과음")} value={name} onChange={(event) => setName(event.target.value as Score)}>{scoreNames.map((id) => <option key={id} value={id}>{SOUND_NAMES[id]}</option>)}</select></label>
    <div role="group" aria-label={t("효과음")}>
      <button type="button" onClick={() => hear("new")}>{t("새 소리")}</button>
      <button type="button" disabled={!had} onClick={() => hear("old")}>{t("이전 소리")}</button>
      <button type="button" disabled={!had} aria-label={t("이전 소리 다음에 새 소리")} title={t("이전 소리 다음에 새 소리")} onClick={() => hear("both")}><span>A <ArrowRight size={12} aria-hidden="true" /> B</span></button>
    </div>
    <label><input type="checkbox" checked={even} onChange={(event) => setEven(event.target.checked)} /><span>{t("같은 크기로 비교")}</span></label>
    <label><select aria-label={t("시나리오")} value={scenario} onChange={(event) => setScenario(event.target.value)}>{scenarios.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
    <div role="group" aria-label={t("시나리오")}>
      <button type="button" onClick={() => run(chosen, false)}><span><Play size={12} aria-hidden="true" /> {t("새 소리")}</span></button>
      <button type="button" disabled={!before} onClick={() => run(chosen, true)}><span><Play size={12} aria-hidden="true" /> {t("이전 소리")}</span></button>
      <button type="button" disabled={!running} aria-label={t("정지")} title={t("정지")} onClick={halt}><Square size={13} aria-hidden="true" /></button>
    </div>
    <label><span>{t("한 종류만 듣기")}</span><select aria-label={t("한 종류만 듣기")} value={solo} onChange={(event) => { const bus = event.target.value as Bus | ""; setSolo(bus); tableSound()?.mixer.unlock(); tableSound()?.mixer.solo(bus || null); }}><option value="">{t("전체")}</option>{BUSES.map((bus) => <option key={bus} value={bus}>{BUS_NAMES[bus]}</option>)}</select></label>
    <label><input type="checkbox" checked={mono} onChange={(event) => { setMono(event.target.checked); tableSound()?.mixer.unlock(); tableSound()?.mixer.mono(event.target.checked); }} /><span>{t("모노로 듣기")}</span></label>
    <label><input type="checkbox" checked={calm} onChange={(event) => setSoundSettings({ calm: event.target.checked })} /><span>{t("편안한 사운드")}</span></label>
    <dl><div><dt>{t("최고 크기")}</dt><dd ref={peakCell}>–</dd></div><div><dt>RMS</dt><dd ref={loudCell}>–</dd></div><div><dt>{t("동시에 들리는 소리")}</dt><dd ref={countCell}>0</dd></div></dl>
  </details>;
}
