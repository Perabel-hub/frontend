import { useTranslation } from "@/features/i18n/language-provider";
import Image from "next/image";
import "@/features/perabel/shared/game-preview.css";
import { UsersRound } from "lucide-react";
import type { GameType } from "@/features/perabel/shared/types";
import { gameDetails, gamePlayerCount } from "@/features/perabel/shared/game-catalog";

export function GamePreview({ type }: { type: GameType }) {
  const t = useTranslation();
  return (
    <>
      <Image className={`game-preview-image ${type}`} src={`/textures/game-previews/${type}.webp`} alt="" width={240} height={240} unoptimized loading="eager" decoding="sync" />
      <span className="game-preview-caption">
        <strong>{t(gameDetails(type).label)}</strong>
        <small><UsersRound size={13} aria-hidden="true" />{t(gamePlayerCount(type))}</small>
      </span>
    </>
  );
}
