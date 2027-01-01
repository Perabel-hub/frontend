import type { CSSProperties } from "react";
import { MonitorX, RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BLOCK_COLORS } from "@/features/perabel/solo/blocks/block-engine";
import { themeNames, type Theme } from "@/features/perabel/solo/blocks/block-theme";

/** Four blocks that fall into a row and leave it again, and how much of the place is there already. */
export function BlockLoading({ share, theme }: { share: number; theme: Theme }) {
  const t = useTranslation(), leaving = share >= 1;
  return (
    <div className="block-loading" data-leaving={leaving || undefined} role="progressbar" aria-label={t("페트리스를 준비하고 있어요")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} aria-hidden={leaving}>
      <div className="block-loading-well" aria-hidden="true">
        {[0, 1, 2, 3].map(at => <i key={at} style={{ "--at": at, "--lit": BLOCK_COLORS[[0, 2, 5, 3][at]] } as CSSProperties} />)}
      </div>
      <strong>PETRIS</strong>
      <span className="block-loading-bar" aria-hidden="true"><i style={{ "--share": share } as CSSProperties} /></span>
      <p>{t("불러오는 중")} · {t(themeNames[theme])}<b>{Math.round(share * 100)}%</b></p>
    </div>
  );
}

/** The game is only played on the machine, so a device that cannot draw it is told so. */
export function BlockMissing() {
  const t = useTranslation();
  return (
    <div className="block-loading" role="alert">
      <MonitorX size={44} aria-hidden="true" />
      <strong>{t("3D 화면을 열 수 없어요")}</strong>
      <p>{t("브라우저의 하드웨어 가속을 켜거나 다른 탭을 닫고 다시 시도해 주세요.")}</p>
      <button type="button" className="block-again" onClick={() => location.reload()}><RotateCcw size={18} aria-hidden="true" />{t("다시 시도")}</button>
    </div>
  );
}
