import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { themes } from "@/features/perabel/solo/blocks/block-theme";
import { BLOCK_COLORS } from "@/features/perabel/solo/blocks/block-engine";

/** Fetches the flat backdrops of all places, so that none of them has to be waited for later. */
export function useBackdrops() {
  const [there, setThere] = useState(0);
  useEffect(() => {
    let active = true;
    const pictures = themes.map(theme => {
      const picture = new Image();
      picture.src = `/petris/${theme}.webp`;
      // A picture that cannot be fetched does not keep anybody from playing.
      void picture.decode().catch(() => {}).then(() => { if (active) setThere(count => count + 1); });
      return picture;
    });
    return () => { active = false; for (const picture of pictures) picture.src = ""; };
  }, []);
  return there;
}

/** Four blocks that fall into a row and leave it again, and how much is there already. */
export function BlockLoading({ share, leaving }: { share: number; leaving: boolean }) {
  const t = useTranslation();
  return (
    <div className="block-loading" data-leaving={leaving || undefined} role="progressbar" aria-label={t("페트리스를 준비하고 있어요")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
      <div className="block-loading-well" aria-hidden="true">
        {[0, 1, 2, 3].map(at => <i key={at} style={{ "--at": at, "--lit": BLOCK_COLORS[[0, 2, 5, 3][at]] } as CSSProperties} />)}
      </div>
      <strong>{t("페트리스")}</strong>
      <span className="block-loading-bar" aria-hidden="true"><i style={{ "--share": share } as CSSProperties} /></span>
      <p>{t("모든 테마를 불러오는 중")}<b>{Math.round(share * 100)}%</b></p>
    </div>
  );
}
