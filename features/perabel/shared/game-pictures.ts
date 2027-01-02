import { getImageProps } from "next/image";
import type { GameType } from "@/features/perabel/shared/types";

/** The address that `next/image` uses, so that a picture that was fetched ahead is the one that is shown. */
const address = (src: string) => getImageProps({ src, alt: "", width: 1, height: 1, unoptimized: true }).props.src;
export const previewPicture = (type: GameType) => address(`/textures/game-previews/${type}.webp`);
export const bannerPicture = (type: GameType) => address(`/textures/game-banners/${type}.webp`);
