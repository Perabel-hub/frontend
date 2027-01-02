"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpenText, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useSay, type Guide } from "@/features/perabel/guide/picture";
import { holdPainted } from "@/features/perabel/games/table-game/paint";
import { holdPictures, loadPictures, picturesReady } from "@/features/perabel/games/skullking/skull-pictures";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { GameType } from "@/features/perabel/shared/types";
import "@/features/perabel/guide/game-guide.css";

export type GuideType = GameType | "petris";
/** Only the guide that is opened is loaded. */
const guides: Record<GuideType, () => Promise<{ default: Guide }>> = {
  gomoku: () => import("@/features/perabel/guide/games/gomoku"),
  go: () => import("@/features/perabel/guide/games/go"),
  janggi: () => import("@/features/perabel/guide/games/janggi"),
  chess: () => import("@/features/perabel/guide/games/chess"),
  othello: () => import("@/features/perabel/guide/games/othello"),
  quoridor: () => import("@/features/perabel/guide/games/quoridor"),
  yutnori: () => import("@/features/perabel/guide/games/yutnori"),
  skullking: async () => { const [guide] = await Promise.all([import("@/features/perabel/guide/games/skullking"), loadPictures()]); return guide; },
  tichu: () => import("@/features/perabel/guide/games/tichu"),
  mighty: () => import("@/features/perabel/guide/games/mighty"),
  yacht: () => import("@/features/perabel/guide/games/yacht"),
  mahjong: () => import("@/features/perabel/guide/games/mahjong"),
  petris: () => import("@/features/perabel/guide/games/petris"),
};

/** Guides that have been loaded once open at once. */
const loaded = new Map<GuideType, Guide>();
const guideNow = (type: GuideType) => type === "skullking" && !picturesReady() ? null : loaded.get(type) ?? null;
async function loadGuide(type: GuideType) {
  const guide = (await guides[type]()).default;
  loaded.set(type, guide);
  return guide;
}
/** Gets a guide ready before it is opened. Returns a function that lets go of its pictures. */
export async function warmGuide(type: GuideType) {
  await loadGuide(type);
  return type === "skullking" ? holdPictures() : undefined;
}

/** How a game is played: one picture with a few words at a time. */
export function GameGuide({ type, onClose }: { type: GuideType; onClose: () => void }) {
  const t = useTranslation(), say = useSay();
  const [guide, setGuide] = useState(() => guideNow(type)), [failed, setFailed] = useState(0), [page, setPage] = useState(0);
  const swipe = useRef<{ x: number; y: number } | null>(null), broken = failed % 2 === 1;
  useEffect(() => {
    if (broken) return;
    let open = true;
    loadGuide(type).then((made) => { if (open) setGuide(made); }, () => { if (open) setFailed((times) => times + 1); });
    return () => { open = false; };
  }, [type, broken]);
  useEffect(holdPainted, []);
  useEffect(() => type === "skullking" ? holdPictures() : undefined, [type]);
  const pages = guide?.pages ?? [], last = pages.length - 1, shown = pages[page], next = pages[page + 1];
  // The next picture waits until this one is seen, because painting cards takes a moment.
  const [rested, setRested] = useState(-1);
  useEffect(() => {
    if (!guide) return;
    const timer = setTimeout(() => setRested(page), 350);
    return () => clearTimeout(timer);
  }, [guide, page]);
  const go = (to: number) => setPage(Math.max(0, Math.min(last, to)));
  useEffect(() => {
    const turn = (event: KeyboardEvent) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!way || event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      // The game behind the guide listens to the same keys.
      event.stopPropagation();
      setPage((now) => Math.max(0, Math.min(last, now + way)));
    };
    addEventListener("keydown", turn, true);
    return () => removeEventListener("keydown", turn, true);
  }, [last]);
  return (
    <GameDialog title={`${type === "petris" ? "PETRIS" : t(gameDetails(type).label)} · ${t("게임 방법")}`} className="game-guide" photo={type === "petris" ? undefined : type} icon={<BookOpenText />} onClose={onClose}>
      {shown ? <>
        <section className="game-guide-page" key={page} aria-live="polite"
          onTouchStart={(event) => { const touch = event.touches[0]; swipe.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null; }}
          onTouchEnd={(event) => {
            const from = swipe.current, touch = event.changedTouches[0];
            swipe.current = null;
            if (!from) return;
            const across = touch.clientX - from.x;
            if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(touch.clientY - from.y) * 1.5) go(page + (across < 0 ? 1 : -1));
          }}>
          <figure><shown.Picture /></figure>
          <h3><b aria-hidden="true">{page + 1}</b>{say(shown.title)}</h3>
          <p>{say(shown.text)}</p>
          {page === last && guide?.credit && <small>{say(guide.credit)}</small>}
        </section>
        {/* The next picture is painted already, so that turning the page shows it at once. */}
        {next && rested === page && <div className="game-guide-next" key={`next ${page}`} aria-hidden="true"><next.Picture /></div>}
        <nav className="game-guide-steps" aria-label={t("설명 고르기")}>{pages.map(({ title }, i) => (
          <button key={i} type="button" aria-label={`${i + 1}. ${say(title)}`} title={say(title)} aria-current={i === page ? "step" : undefined} onClick={() => go(i)}><i /></button>
        ))}</nav>
      </> : <div className="game-guide-wait" role="status">{broken
        ? <><p>{t("설명을 불러오지 못했어요.")}</p><button type="button" className="secondary-button" onClick={() => setFailed((times) => times + 1)}>{t("다시 불러오기")}</button></>
        : <p>{t("불러오는 중")}</p>}</div>}
      <div className="dialog-actions">
        <button type="button" className="secondary-button" disabled={!page} onClick={() => go(page - 1)}><ChevronLeft size={18} aria-hidden="true" />{t("이전")}</button>
        {page < last ? <button type="button" className="primary-button" onClick={() => go(page + 1)}>{t("다음")}<ChevronRight size={18} aria-hidden="true" /></button>
          : <button type="button" className="primary-button" onClick={onClose}>{t("닫기")}</button>}
      </div>
    </GameDialog>
  );
}
