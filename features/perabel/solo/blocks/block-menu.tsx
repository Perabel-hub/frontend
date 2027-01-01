"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { qualities, qualityNames } from "@/features/perabel/games/table/graphics";
import { brightness, realBrightness, shownBrightness, type View3D } from "@/features/perabel/shared/use-view-3d";
import { neighbour, type Item, type Menu } from "@/features/perabel/solo/blocks/arcade/menu-page";
import type { Bests } from "@/features/perabel/solo/blocks/block-best";
import { actions, bind, bindable, defaults, INSTANT, keyName, labels, sliders, type Binding } from "@/features/perabel/solo/blocks/block-controls";
import { BLOCK_COLORS, isWon, modes, modesOf, type BlockState, type Family, type Mode } from "@/features/perabel/solo/blocks/block-engine";
import { themeNames, themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { useControls } from "@/features/perabel/solo/blocks/use-controls";

const tones: Record<Family, string> = { marathon: BLOCK_COLORS[0], sprint: BLOCK_COLORS[1], dig: BLOCK_COLORS[4], blitz: BLOCK_COLORS[2] };
const themeTones: Record<Theme, string> = { arcade: "#ff5fb4", sea: "#35c9f0", dojo: "#ff7a5c", space: "#9a86ff", retro: "#a6d64a", cafe: "#f0b070", deep: "#3fe0c0", lodge: "#a9d8ff" };
const QUIET = "#8fa3c8", GOLD = "#ffc94d", GREEN = BLOCK_COLORS[5];
/** What each page is called, and where the way back leads. */
const pages = {
  sprint: { title: "스프린트", back: "main" }, blitz: { title: "블리츠", back: "main" }, settings: { title: "게임 설정", back: "main" },
  theme: { title: "테마", back: "settings" }, view: { title: "3D 설정", back: "settings" }, keys: { title: "키 설정", back: "settings" }, sound: { title: "소리", back: "settings" },
} as const;
type Page = "main" | keyof typeof pages;
const settingTones = { theme: "#ff86c0", view: BLOCK_COLORS[0], keys: GREEN, sound: BLOCK_COLORS[1] };

export const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
/** After a game the hands are still on the keys, so nothing is chosen for a moment. */
const GUARD_MS = 700;

type Options = {
  kind: "first" | "over" | "paused" | null;
  /** Counts the games, so that every rest begins on the first page. */
  round: number;
  state: BlockState;
  bests: Bests;
  record: boolean;
  settings: ReturnType<typeof useControls>;
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onResetView: () => void;
  onStart: (mode: Mode) => void;
  onResume: () => void;
  /** Another page or choice, and a volume to try out. */
  onSelect: () => void;
  onTry: (volume: number) => void;
};

/** Modes and settings as plates on the screen of the machine: before a game, after it, and while it rests. */
export function useBlockMenu({ kind, round, state, bests, record, settings: { controls, save }, view3d, theme, onTheme, onResetView, onStart, onResume, onSelect, onTry }: Options): Menu | null {
  const t = useTranslation(), id = `${kind} ${round}`, [place, setPlace] = useState<{ id: string; page: Page }>({ id: "", page: "main" });
  const page = place.id === id ? place.page : "main", opened = useRef(0);
  const [capture, setCapture] = useState<Binding | null>(null), [invalid, setInvalid] = useState(false);
  useEffect(() => { if (kind) opened.current = performance.now(); }, [kind]);
  function go(next: Page) { setCapture(null); setPlace({ id, page: next }); }

  useEffect(() => {
    if (!kind) return;
    const hear = (event: globalThis.KeyboardEvent) => {
      if (document.querySelector(".round-panel")) return;
      if (capture) {
        if (event.code === "Tab") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        if (event.code === "Escape") return setCapture(null);
        if (event.ctrlKey || event.altKey || event.metaKey || !bindable(event.code)) return setInvalid(true);
        save({ ...controls, keys: bind(controls.keys, capture, event.code) });
        return setCapture(null);
      }
      if (event.key === "Escape" && !event.repeat) {
        if (page !== "main") { setPlace({ id, page: pages[page].back }); onSelect(); } else if (kind === "paused") onResume();
      } else if (page !== "main" && event.code === controls.keys.restart) event.stopPropagation();
    };
    window.addEventListener("keydown", hear, true);
    return () => window.removeEventListener("keydown", hear, true);
  }, [kind, id, page, capture, controls, save, onResume, onSelect]);

  if (!kind) return null;
  const { mode, elapsed, lines, score } = state, { target, limit, label } = modes[mode];
  const title = kind === "first" ? "모드 선택" : kind === "paused" ? "일시 정지" : !isWon(state) ? "게임 종료" : limit ? "시간 종료" : "목표 달성";
  const play = (next: Mode) => () => { if (kind !== "over" || performance.now() - opened.current > GUARD_MS) onStart(next); };
  const open = (next: Page) => () => { if (kind === "over" && performance.now() - opened.current < GUARD_MS) return; onSelect(); go(next); };
  const bestOf = (each: Mode) => `${t(modes[each].target ? "최고 기록" : "최고 점수")}  ${bests[each] === undefined ? "–" : modes[each].target ? formatTime(bests[each]) : bests[each].toLocaleString()}`;
  const family = (name: Family, title: string): Item => {
    const all = modesOf(name);
    return { sign: name, name: t(title), tone: tones[name], tall: 2.6, ...(all.length > 1 ? { note: all.map(each => t(modes[each].size)).join(" · "), press: open(name as Page) } : { note: bestOf(all[0]), press: play(all[0]) }) };
  };
  const slider = (name: keyof typeof sliders, tone: string): Item => {
    const { label: called, hint, min, max, step } = sliders[name], value = controls[name], sounds = name === "ambience" || name === "music" || name === "volume";
    return { name: t(called), hint: hint && t(hint), tone, tall: 2.3, note: name === "speed" && value >= INSTANT ? "∞" : `${value} ${sounds ? "%" : name === "speed" ? t("칸/초") : "ms"}`,
      slide: { value, min, max, step, to(next, done) { if (next !== value) save({ ...controls, [name]: next }); if (done && name === "volume") onTry(next); } } };
  };
  const back = (of = 1): Item => ({ sign: "back", name: t("뒤로"), tone: QUIET, tall: of > 1 ? 2 : 1.7, of, press: open(page === "main" ? "main" : pages[page].back) });
  const reset = (press: () => void): Item => ({ sign: "again", name: t("기본값 복원"), tone: QUIET, tall: 2, of: 2, press() { onSelect(); press(); } });
  const item = (name: keyof typeof settingTones, note: string): Item => ({ sign: name, name: t(pages[name].title), note, tone: settingTones[name], tall: 2.6, press: open(name) });

  const items = (): Item[] => {
    switch (page) {
      case "main": return [
        ...(kind === "paused" ? [{ sign: "play" as const, name: t("계속하기"), tone: GOLD, tall: 2.3, of: 2, press: onResume }] : []),
        ...(kind === "first" ? [] : [{ sign: "again" as const, name: t("다시 하기"), tone: GOLD, tall: kind === "paused" ? 2.3 : 2, of: kind === "paused" ? 2 : 1, press: play(mode) }]),
        family("marathon", "마라톤"), family("sprint", "스프린트"), family("dig", "디그"), family("blitz", "블리츠"),
        { sign: "settings", name: t("게임 설정"), tone: QUIET, tall: 1.8, press: open("settings") },
      ];
      case "sprint": case "blitz": return [...modesOf(page).map((each): Item => ({ sign: page, name: t(modes[each].size), note: bestOf(each), tone: tones[page], tall: 2.6, press: play(each) })), back()];
      case "settings": return [item("theme", t(themeNames[theme])), item("view", `${t("그래픽 설정")} · ${t(qualityNames[view3d.quality])}`), item("keys", t("반응 속도")), item("sound", `${t("배경음악")} · ${t("효과음")} · ${t("환경음")}`), back()];
      case "theme": return [...themes.map((each): Item => ({ sign: each, name: t(themeNames[each]), tone: themeTones[each], tall: 2.9, of: 2, on: each === theme, press: () => onTheme(each) })), back()];
      case "view": {
        const shown = shownBrightness(view3d.bright);
        return [
          { name: t("화면 밝기"), note: `${shown}%`, tone: GOLD, tall: 2.3, slide: { value: shown, min: 0, max: 100, step: 1, to: next => { if (next !== shown) view3d.shine(realBrightness(next)); } } },
          ...qualities.map((each): Item => ({ name: t("그래픽 설정"), note: t(qualityNames[each]), tone: BLOCK_COLORS[0], tall: 2.3, of: 3, on: each === view3d.quality, press() { onSelect(); view3d.draw(each); } })),
          { sign: "view", name: t("화면 원위치"), tone: GREEN, tall: 2, press() { onSelect(); onResetView(); } },
          reset(() => view3d.shine(brightness.usual)), back(2),
        ];
      }
      case "keys": return [
        ...actions.map((action): Item => ({ name: t(labels[action]), note: capture === action ? invalid ? "✕" : "…" : keyName(controls.keys[action]), tone: GREEN, tall: 1.9, of: 3, on: capture === action, press() { onSelect(); setInvalid(false); setCapture(capture === action ? null : action); } })),
        slider("das", BLOCK_COLORS[0]), slider("arr", BLOCK_COLORS[0]), slider("speed", BLOCK_COLORS[0]),
        reset(() => { setCapture(null); const { volume, music, ambience } = controls; save({ ...defaults, volume, music, ambience }); }), back(2),
      ];
      case "sound": return [slider("music", BLOCK_COLORS[2]), slider("volume", BLOCK_COLORS[1]), slider("ambience", GREEN),
        reset(() => { const { volume, music, ambience } = defaults; save({ ...controls, volume, music, ambience }); }), back(2)];
    }
  };
  const main = page === "main", ended = main && kind !== "first";
  return {
    page: `${id} ${page}`, title: capture ? t(invalid ? "다른 키를 눌러 주세요" : "새 키를 누르세요") : t(main ? title : pages[page].title), label: ended ? t(label) : "", praise: ended && record ? t("최고 기록이에요!") : "", active: -1,
    stats: !ended ? [] : target ? [[t("경과 시간"), formatTime(elapsed)], [t("지운 줄"), `${lines}/${target}`]] : [[t("점수"), score.toLocaleString()], [t("지운 줄"), String(lines)]],
    items: items(),
  };
}

const arrows: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/** The same menu once more, unseen, for the keyboard and for screen readers. */
export function BlockMenu({ menu, ready, box, onActive }: { menu: Menu; /** The loading screen is gone. */ ready: boolean; box: RefObject<HTMLDivElement | null>; onActive: (at: number) => void }) {
  const fields = () => [...box.current!.querySelectorAll<HTMLElement>("button, input")], { page, title, label, praise, stats, items } = menu, first = useRef(true);
  const start = page.endsWith("main") ? -1 : Math.max(0, items.findIndex(({ on }) => on));
  // Nothing takes the focus behind the loading screen, so it comes here afterwards, unless the player is busy elsewhere.
  useEffect(() => {
    if (!ready || !first.current && document.activeElement !== document.body && !box.current?.contains(document.activeElement)) return;
    first.current = false;
    (fields()[start] ?? box.current)?.focus({ preventScroll: true });
    if (start < 0) onActive(-1);
    // Only another page moves the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ready]);
  function keys(event: KeyboardEvent) {
    const way = arrows[event.key], at = fields().indexOf(document.activeElement as HTMLElement);
    if (!way || way[0] && items[at]?.slide) return;
    event.preventDefault();
    if (!event.repeat) fields()[neighbour(items, at, ...way)].focus();
  }
  return (
    <div ref={box} role="dialog" aria-labelledby="block-menu-title" tabIndex={-1} onKeyDown={keys} onFocus={event => onActive(fields().indexOf(event.target))}>
      <h2 id="block-menu-title" aria-live="polite">{title}</h2>
      {label && <p>{label}</p>}
      {praise && <p>{praise}</p>}
      {stats.length > 0 && <dl>{stats.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
      {items.map(({ name, note, hint, on, slide, press }, at) => slide
        ? <input key={`${page} ${at}`} type="range" aria-label={hint ? `${name}, ${hint}` : name} aria-valuetext={note} min={slide.min} max={slide.max} step={slide.step} value={slide.value} onChange={event => slide.to(event.target.valueAsNumber, false)} onKeyUp={() => slide.to(slide.value, true)} />
        : <button key={`${page} ${at}`} type="button" aria-pressed={on} onKeyDown={event => { if (event.repeat) event.preventDefault(); }} onClick={press}>{name} {note}</button>)}
    </div>
  );
}
