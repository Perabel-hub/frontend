import Image from "next/image";
import "@/features/perabel/shared/game-preview.css";
import { UsersRound } from "lucide-react";
import type { GameType } from "@/features/perabel/shared/types";
import { gameDetails, gamePlayerCount } from "@/features/perabel/shared/game-catalog";

export function GamePreview({ type }: { type: GameType }) {
  return (
    <>
      <Image className={`game-preview-image ${type}`} src={`/textures/game-previews/${type}.webp`} alt="" width={240} height={240} unoptimized />
      <span className="game-preview-caption">
        <strong>{gameDetails(type).label}</strong>
        <small><UsersRound size={13} aria-hidden="true" />{gamePlayerCount(type)}</small>
      </span>
    </>
  );
}
