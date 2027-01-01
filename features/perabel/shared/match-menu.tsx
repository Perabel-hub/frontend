import { useTranslation } from "@/features/i18n/language-provider";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type Props = {
  children: ReactNode;
  options?: ReactNode;
  showReturn: boolean;
  canReturn: boolean;
  onReturn: () => void;
};

/** What a player can do in the menu of a match. A press on anything marked with `data-closes` also closes the menu. */
export function MatchMenu({ children, options, showReturn, canReturn, onReturn }: Props) {
  const t = useTranslation();
  return (
    <section className="gm-menu-controls" aria-label={t("대국 메뉴")}>
      {options}
      <nav className="gm-actions" aria-label={t("대국 조작")} data-closes>{children}</nav>
      {showReturn && (
        <div className="gm-return-area" data-closes>
          <button type="button" className="gm-return-button" disabled={!canReturn}
            onClick={() => { if (canReturn) onReturn(); }}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span>{t("대기실로 돌아가기")}</span>
          </button>
        </div>
      )}
    </section>
  );
}
