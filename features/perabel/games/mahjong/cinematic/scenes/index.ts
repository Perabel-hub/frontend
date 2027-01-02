import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { composite } from "@/features/perabel/games/mahjong/cinematic/scenes/composite";
import { daisangen } from "@/features/perabel/games/mahjong/cinematic/scenes/daisangen";
import { kokushi } from "@/features/perabel/games/mahjong/cinematic/scenes/kokushi";
import { suuankou } from "@/features/perabel/games/mahjong/cinematic/scenes/suuankou";
import { shousuushii } from "@/features/perabel/games/mahjong/cinematic/scenes/shousuushii";
import { daisuushii } from "@/features/perabel/games/mahjong/cinematic/scenes/daisuushii";
import { tsuuiisou } from "@/features/perabel/games/mahjong/cinematic/scenes/tsuuiisou";
import { chinroutou } from "@/features/perabel/games/mahjong/cinematic/scenes/chinroutou";
import { ryuuiisou } from "@/features/perabel/games/mahjong/cinematic/scenes/ryuuiisou";
import { chuuren } from "@/features/perabel/games/mahjong/cinematic/scenes/chuuren";
import { suukantsu } from "@/features/perabel/games/mahjong/cinematic/scenes/suukantsu";
import { tenhou } from "@/features/perabel/games/mahjong/cinematic/scenes/tenhou";
import { chiihou } from "@/features/perabel/games/mahjong/cinematic/scenes/chiihou";
import { counted } from "@/features/perabel/games/mahjong/cinematic/scenes/counted";
export const FILMS: Record<string, Film> = { daisangen, kokushi, suuankou, shousuushii, daisuushii, tsuuiisou, chinroutou, ryuuiisou, chuuren, suukantsu, tenhou, chiihou, counted };
/** The film of these great hands. One without a film of its own, which only a newer server could name, gets the one that fits all. */
export const filmOf = (names: string[]): Film => names.length > 1 && names.every((name) => FILMS[name]) ? composite(FILMS, names) : FILMS[names[0]] ?? counted;
