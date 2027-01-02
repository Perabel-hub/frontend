"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { qualities, qualityNames } from "@/features/perabel/games/table/graphics";
import { realBrightness, shownBrightness, type View3D } from "@/features/perabel/shared/use-view-3d";
import { neighbour, type Item, type Menu } from "@/features/perabel/solo/blocks/arcade/menu-page";
import { useRanks, type Placed } from "@/features/perabel/solo/blocks/block-ranks";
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
  ranking: { title: "랭킹", back: "main" }, places: { title: "랭킹", back: "ranking" },
  modes: { title: "모드 선택", back: "main" }, sprint: { title: "스프린트", back: "modes" }, blitz: { title: "블리츠", back: "modes" },
  theme: { title: "테마", back: "main" }, settings: { title: "설정", back: "main" }, view: { title: "그래픽 설정", back: "settings" }, effects: { title: "화면 효과", back: "settings" }, reset: { title: "기본값으로 되돌리기", back: "settings" }, keys: { title: "키 설정", back: "settings" }, sound: { title: "소리", back: "settings" },
} as const;
type Page = "main" | keyof typeof pages;
/** How many small things fly */
const AMOUNTS = ["적게", "보통", "많이"];
/** Gold, silver and bronze */
const MEDALS = ["#ffc94d", "#d3dcea", "#e69a62"];
const settingTones = { view: BLOCK_COLORS[0], effects: BLOCK_COLORS[4], keys: GREEN, sound: BLOCK_COLORS[1] };

export const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
/** After a game the hands are still on the keys, so nothing is chosen for a moment. */
const GUARD_MS = 700;

type Options = {
  kind: "first" | "over" | "paused" | null;
  /** Counts the games, so that every rest begins on the first page. */
  round: number;
  state: BlockState;
  bests: Bests;
  settings: ReturnType<typeof useControls>;
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onStart: (mode: Mode) => void;
  onResume: () => void;
  /** Leaves the game for the first page. */
  onLeave: () => void;
  /** Leaves for the front page of the site, or to sign in. */
  onExit: () => void;
  /** Opens the explanation of the game. */
  onGuide: () => void;
  onLogin: () => void;
  /** Opens the shows, for an administrator. */
  onEffects?: () => void;
  member: boolean;
  /** Where the last game stands among all others. */
  placed: Placed | null;
  /** Another page or choice, and a volume to try out. */
  onSelect: () => void;
  onTry: (volume: number) => void;
};

/** Modes and settings as plates on the screen of the machine: before a game, after it, and while it rests. */
export function useBlockMenu({ kind, round, state, bests, settings: { controls, save }, view3d, theme, onTheme, onStart, onResume, onLeave, onExit, onGuide, onLogin, onEffects, member, placed, onSelect, onTry }: Options): Menu | null {
  const t = useTranslation(), id = `${kind} ${round}`, [place, setPlace] = useState<{ id: string; page: Page }>({ id: "", page: "main" });
  const page = place.id === id ? place.page : "main", opened = useRef(0);
  const [ranked, setRanked] = useState<Mode>("marathon"), ranks = useRanks(page === "ranking" || page === "places");
  const [capture, setCapture] = useState<Binding | null>(null), [invalid, setInvalid] = useState(false);
  useEffect(() => { if (kind) opened.current = performance.now(); }, [kind]);
  function go(next: Page) { setCapture(null); setPlace({ id, page: next }); }

  useEffect(() => {
    if (!kind) return;
    const hear = (event: globalThis.KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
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
  const title = kind === "first" ? "PETRIS" : kind === "paused" ? "일시 정지" : !isWon(state) ? "게임 종료" : limit ? "시간 종료" : "목표 달성";
  // Whoever comes back later begins on the first page.
  const play = (next: Mode) => () => { if (kind === "over" && performance.now() - opened.current < GUARD_MS) return; go("main"); onStart(next); };
  const leave = () => () => { if (kind === "over" && performance.now() - opened.current < GUARD_MS) return; onSelect(); onLeave(); };
  const open = (next: Page) => () => { onSelect(); go(next); };
  const bestOf = (each: Mode) => `${t(modes[each].target ? "최고 기록" : "최고 점수")}  ${bests[each] === undefined ? "–" : modes[each].target ? formatTime(bests[each]) : bests[each].toLocaleString()}`;
  const worth = (each: Mode, value: number) => (modes[each].target ? formatTime(value) : value.toLocaleString());
  const family = (name: Family, title: string): Item => {
    const all = modesOf(name);
    return { sign: name, name: t(title), tone: tones[name], tall: 2.6, ...(all.length > 1 ? { note: all.map(each => t(modes[each].size)).join(" · "), press: open(name as Page) } : { note: bestOf(all[0]), press: play(all[0]) }) };
  };
  const slider = (name: keyof typeof sliders, tone: string): Item => {
    const { label: called, min, max, step } = sliders[name], value = controls[name], sounds = name === "reaction" || name === "ambience" || name === "music" || name === "volume";
    return { name: t(called), tone, tall: 2.3, note: name === "speed" && value >= INSTANT ? "∞" : `${value} ${sounds ? "%" : name === "speed" ? t("칸/초") : "ms"}`,
      slide: { value, min, max, step, to(next, done) { if (next !== value) save({ ...controls, [name]: next }); if (done && name === "volume") onTry(next); } } };
  };
  const toggle = (name: "lively" | "shake" | "still", called: string, tone: string): Item => ({ name: t(called), note: t(controls[name] ? "켜짐" : "꺼짐"), tone, tall: 2.1, on: controls[name], press() { onSelect(); save({ ...controls, [name]: !controls[name] }); } });
  const back = (): Item => ({ sign: "back", name: t("뒤로"), tone: QUIET, tall: 1.7, press: open(page === "main" ? "main" : pages[page].back) });
  const item = (name: keyof typeof settingTones, note: string): Item => ({ sign: name, name: t(pages[name].title), note, tone: settingTones[name], tall: 2.6, press: open(name) });

  const items = (): Item[] => {
    switch (page) {
      case "main": return kind === "first" ? [
        { sign: "play", name: t("게임 시작"), tone: GOLD, tall: 3.1, press: open("modes") },
        { sign: "ranking", name: t("랭킹"), tone: GREEN, tall: 3.1, press: open("ranking") },
        { sign: "theme", name: t("테마"), note: t(themeNames[theme]), tone: "#ff86c0", tall: 3.1, press: open("theme") },
        { sign: "guide", name: t("게임 방법"), tone: BLOCK_COLORS[4], tall: 2.6, of: 2, press() { onSelect(); onGuide(); } },
        { sign: "settings", name: t("설정"), tone: BLOCK_COLORS[0], tall: 2.6, of: 2, press: open("settings") },
        ...(onEffects ? [{ sign: "again" as const, name: t("연출 보기"), tone: BLOCK_COLORS[2], tall: 2.2, of: 2, press: onEffects }] : []),
        { sign: "leave", name: t("나가기"), tone: QUIET, tall: 2.2, of: onEffects ? 2 : undefined, press: onExit },
      ] : [
        ...(kind === "paused" ? [{ sign: "play" as const, name: t("계속하기"), tone: GOLD, tall: 2.8, press: onResume }] : []),
        { sign: "again", name: t("다시 하기"), tone: kind === "paused" ? BLOCK_COLORS[4] : GOLD, tall: kind === "paused" ? 2.8 : 3, press: play(mode) },
        // The game waits behind the settings, and the way back leads to this page.
        ...(kind === "paused" ? [{ sign: "settings" as const, name: t("설정"), tone: BLOCK_COLORS[0], tall: 2.8, press: open("settings") }] : []),
        { sign: "leave", name: t("나가기"), tone: QUIET, tall: kind === "paused" ? 2.8 : 3, press: leave() },
      ];
      case "modes": return [family("marathon", "마라톤"), family("sprint", "스프린트"), family("dig", "디그"), family("blitz", "블리츠"), back()];
      case "ranking": return [...(Object.keys(modes) as Mode[]).map((each): Item => {
        const first = ranks?.top[each]?.[0];
        return { sign: modes[each].family, name: t(modes[each].label), note: first ? `${t("1등")}  ${first.name || t("이름 없음")} · ${worth(each, first.value)}` : t(ranks === undefined ? "불러오는 중" : ranks ? "아직 기록이 없어요" : "랭킹을 불러오지 못했어요"), tone: tones[modes[each].family], tall: 2, press() { onSelect(); setRanked(each); go("places"); } };
      }), back()];
      case "places": {
        const places = ranks?.top[ranked] ?? [], mine = ranks?.mine[ranked];
        const line = (place: number, name: string, value: number, me?: boolean): Item => ({ place, name: name || t("이름 없음"), note: worth(ranked, value), tone: MEDALS[place - 1] ?? QUIET, tall: 1.55, on: me });
        return [
          ...places.map(({ name, value, me }, at) => line(at + 1, name, value, me)),
          ...(mine && !places.some(({ me }) => me) ? [line(mine.rank, t("내 순위"), mine.value, true)] : []),
          ...(places.length ? [] : [{ name: t(ranks === undefined ? "불러오는 중" : ranks ? "아직 기록이 없어요" : "랭킹을 불러오지 못했어요"), tone: QUIET, tall: 2.4 }]),
          ...(member ? [] : [{ sign: "leave" as const, name: t("로그인하고 도전하기"), tone: GOLD, tall: 1.9, press: onLogin }]),
          back(),
        ];
      }
      case "sprint": case "blitz": return [...modesOf(page).map((each): Item => ({ sign: page, name: t(modes[each].size), note: bestOf(each), tone: tones[page], tall: 2.6, press: play(each) })), back()];
      case "settings": return [item("view", `${t(qualityNames[view3d.quality])} · ${shownBrightness(view3d.bright)}%`), item("effects", `${t("배경 반응")} · ${t("파티클")}`), item("keys", t("반응 속도")), item("sound", `${t("배경음악")} · ${t("효과음")} · ${t("환경음")}`), { sign: "again", name: t("기본값으로 되돌리기"), tone: QUIET, tall: 2, press: open("reset") }, back()];
      case "effects": return [slider("reaction", BLOCK_COLORS[4]),
        { name: t("파티클"), note: t(AMOUNTS[controls.particles]), tone: BLOCK_COLORS[1], tall: 2.1, press() { onSelect(); save({ ...controls, particles: (controls.particles + 1) % AMOUNTS.length }); } },
        toggle("shake", "화면 흔들림", BLOCK_COLORS[2]), toggle("still", "배경 움직임 줄이기", GREEN), back()];
      // Nothing changes before it is confirmed.
      case "reset": return [{ name: t("확인"), tone: GOLD, tall: 2.6, of: 2, press() { onSelect(); save(defaults); go("settings"); } }, { name: t("취소"), tone: QUIET, tall: 2.6, of: 2, press: open("settings") }];
      case "theme": return [...themes.map((each): Item => ({ sign: each, picture: `/petris/themes/${each}.webp`, name: t(themeNames[each]), tone: themeTones[each], tall: 3.8, of: 2, on: each === theme, press: () => onTheme(each) })), back()];
      case "view": {
        const shown = shownBrightness(view3d.bright);
        return [
          { name: t("화면 밝기"), note: `${shown}%`, tone: GOLD, tall: 2.3, slide: { value: shown, min: 0, max: 100, step: 1, to: next => { if (next !== shown) view3d.shine(realBrightness(next)); } } },
          ...qualities.map((each): Item => ({ name: t(qualityNames[each]), tone: BLOCK_COLORS[0], tall: 2.3, of: 3, on: each === view3d.quality, press() { onSelect(); view3d.draw(each); } })),
          back(),
        ];
      }
      case "keys": return [
        ...actions.map((action): Item => ({ name: t(labels[action]), note: capture === action ? invalid ? "✕" : "…" : keyName(controls.keys[action]), tone: GREEN, tall: 1.9, of: 3, on: capture === action, press() { onSelect(); setInvalid(false); setCapture(capture === action ? null : action); } })),
        slider("das", BLOCK_COLORS[0]), slider("arr", BLOCK_COLORS[0]), slider("speed", BLOCK_COLORS[0]),
        back(),
      ];
      case "sound": return [slider("music", BLOCK_COLORS[2]), slider("volume", BLOCK_COLORS[1]), slider("ambience", GREEN), toggle("lively", "플레이에 반응하는 음악", BLOCK_COLORS[2]), back()];
    }
  };
  const main = page === "main", over = main && kind === "over", rested = main && kind === "paused";
  return {
    page: `${id} ${page}`, title: capture ? t(invalid ? "다른 키를 눌러 주세요" : "새 키를 누르세요") : page === "places" ? t(modes[ranked].label) : main ? (kind === "first" ? title : t(title)) : t(pages[page].title), active: -1,
    logo: main && kind === "first", label: rested ? t(label) : "", praise: "",
    // After a game only what it was worth. A race that was not finished is worth its rows.
    result: !over ? undefined : !target ? [t("점수"), score.toLocaleString()] : isWon(state) ? [t("경과 시간"), formatTime(elapsed)] : [t("지운 줄"), `${lines}/${target}`],
    stats: over ? placed ? [[t("랭킹"), t("{rank}위").replace("{rank}", placed.rank.toLocaleString())]] : [] : !rested ? [] : target ? [[t("경과 시간"), formatTime(elapsed)], [t("지운 줄"), `${lines}/${target}`]] : [[t("점수"), score.toLocaleString()], [t("지운 줄"), String(lines)]],
    items: items(),
  };
}

const arrows: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/** The same menu once more, unseen, for the keyboard and for screen readers. */
export function BlockMenu({ menu, ready, box, onActive }: { menu: Menu; /** The loading screen is gone. */ ready: boolean; box: RefObject<HTMLDivElement | null>; onActive: (at: number) => void }) {
  const fields = () => [...box.current!.querySelectorAll<HTMLElement>("button, input")], { page, title, label, praise, stats, result, items } = menu, first = useRef(true);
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
      {(result || stats.length > 0) && <dl>{[...(result ? [result] : []), ...stats].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
      {items.map(({ name, note, on, slide, place, press }, at) => slide
        ? <input key={`${page} ${at}`} type="range" aria-label={name} aria-valuetext={note} min={slide.min} max={slide.max} step={slide.step} value={slide.value} onChange={event => slide.to(event.target.valueAsNumber, false)} onKeyUp={() => slide.to(slide.value, true)} />
        : <button key={`${page} ${at}`} type="button" aria-pressed={on} onKeyDown={event => { if (event.repeat) event.preventDefault(); }} onClick={press}>{place} {name} {note}</button>)}
    </div>
  );
}
