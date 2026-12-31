"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "@/features/i18n/language-provider";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { memberName } from "@/features/perabel/shared/types";

const LEAVE_MS = 450;

/** Covers the page while a table that starts in 3D is on its way. A player with a slow connection can start on the flat one. */
export function TableLoading({ done, onSkip }: { done: boolean; onSkip: () => void }) {
  const t = useTranslation(), { room, viewerId } = useGameClient();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [slow, setSlow] = useState(false), [gone, setGone] = useState(false);
  useEffect(() => {
    const timer = done ? setTimeout(() => setGone(true), LEAVE_MS) : setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, [done]);
  if (gone) return null;
  const late = room?.loading?.playerIds, players = room?.gomoku?.players ?? room?.boardGame?.players ?? room?.tableGame?.players ?? [];
  const page = slot?.closest("main");
  return <span ref={setSlot} hidden>{page && createPortal(
    <div className="table-loading" data-done={done} role="status">
      <div className="table-loading-stones" aria-hidden="true"><i /><i /></div>
      <strong>{t("3D 테이블을 준비하고 있어요")}</strong>
      <div className="table-loading-bar" aria-hidden="true"><i /></div>
      {room && late && <ul className="table-loading-players">{players.map((id) => <li key={id} data-ready={!late.includes(id)}>
        <span>{memberName(room, id, viewerId)}</span><small>{t(late.includes(id) ? "불러오는 중" : "준비 완료")}</small></li>)}</ul>}
      {slow && !done && <button type="button" onClick={onSkip}>{t("2D로 시작하기")}</button>}
    </div>, page)}</span>;
}
