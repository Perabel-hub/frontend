"use client";
import { createContext, useContext, useEffect } from "react";
import { Calculator, Check, Flag, Handshake, SkipForward, Undo2 } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useNarrowScreen } from "@/features/perabel/shared/use-narrow-screen";
import type { ActionKind, Desk } from "@/features/perabel/games/table/desk";
import "@/features/perabel/shared/match-actions.css";

const looks = {
  place: { icon: Check, className: "gm-place", short: "착수" },
  undo: { icon: Undo2, className: "gm-undo", short: "무르기" },
  pass: { icon: SkipForward, className: "gm-pass", short: "패스" },
  draw: { icon: Handshake, className: "gm-draw", short: "무승부" },
  score: { icon: Calculator, className: "gm-score", short: "계가" },
  resign: { icon: Flag, className: "gm-surrender", short: "기권" },
};
/** Something a player can do besides choosing a place on the board. */
export type MatchAction = {
  kind: ActionKind;
  /** What the menu calls it, already translated. */
  label: string;
  /** The player asked and waits for an answer. */
  asked?: boolean;
  disabled: boolean;
  title?: string;
  onPress: () => void;
};

const Actions = createContext<MatchAction[]>([]);
/** Hands the actions of a match to the buttons beside the flat board. */
export const MatchActions = Actions.Provider;

/** The actions as they stand in the menu. */
export function MenuActions({ actions }: { actions: MatchAction[] }) {
  const t = useTranslation();
  return actions.map(({ kind, label, asked, disabled, title, onPress }) => {
    const { icon: Icon, className } = looks[kind];
    return <button key={kind} type="button" className={className} disabled={disabled} title={title} onClick={onPress}>
      <Icon size={21} aria-hidden="true" /><span>{asked ? t("응답 대기") : label}</span>
    </button>;
  });
}

/** The same actions as buttons that lie on the 3D table. On a phone only the one that places a piece does; the others are in the menu. */
export function DeskActions({ desk, actions }: { desk: Desk; actions: MatchAction[] }) {
  const t = useTranslation(), narrow = useNarrowScreen();
  useEffect(() => {
    desk.arm(actions.filter(({ kind }) => !narrow || kind === "place").map(({ kind, label, asked, disabled }) => ({
      kind, disabled, asked: !!asked, label: kind === "place" ? label : t(asked ? "대기 중" : looks[kind].short),
    })), (kind) => {
      const action = actions.find((each) => each.kind === kind);
      if (action && !action.disabled) action.onPress();
    });
  });
  return null;
}

/** The same actions within reach while the table lies flat on a computer: below the things beside the board. */
export function QuickActions() {
  const t = useTranslation(), actions = useContext(Actions).filter(({ kind }) => kind !== "place");
  if (!actions.length) return null;
  return <nav className="quick-actions" aria-label={t("대국 조작")}>
    {actions.map(({ kind, label, asked, disabled, title, onPress }) => {
      const { icon: Icon, short } = looks[kind];
      return <button key={kind} type="button" data-kind={kind} data-asked={asked} disabled={disabled} title={title ?? label} aria-label={label} onClick={onPress}>
        <Icon size={18} aria-hidden="true" /><span>{t(asked ? "대기 중" : short)}</span>
      </button>;
    })}
  </nav>;
}
