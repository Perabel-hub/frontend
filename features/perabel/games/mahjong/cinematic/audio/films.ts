import { chiihou } from "@/features/perabel/games/mahjong/cinematic/audio/chiihou";
import { chinroutou } from "@/features/perabel/games/mahjong/cinematic/audio/chinroutou";
import { chuuren } from "@/features/perabel/games/mahjong/cinematic/audio/chuuren";
import { counted } from "@/features/perabel/games/mahjong/cinematic/audio/counted";
import { daisangen } from "@/features/perabel/games/mahjong/cinematic/audio/daisangen";
import { daisuushii } from "@/features/perabel/games/mahjong/cinematic/audio/daisuushii";
import { kokushi } from "@/features/perabel/games/mahjong/cinematic/audio/kokushi";
import { ryuuiisou } from "@/features/perabel/games/mahjong/cinematic/audio/ryuuiisou";
import { shousuushii } from "@/features/perabel/games/mahjong/cinematic/audio/shousuushii";
import { suuankou } from "@/features/perabel/games/mahjong/cinematic/audio/suuankou";
import { suukantsu } from "@/features/perabel/games/mahjong/cinematic/audio/suukantsu";
import { tenhou } from "@/features/perabel/games/mahjong/cinematic/audio/tenhou";
import { tsuuiisou } from "@/features/perabel/games/mahjong/cinematic/audio/tsuuiisou";
import { inOrder, pacing } from "@/features/perabel/games/mahjong/cinematic/core/pacing";
import type { Cue } from "@/features/perabel/games/mahjong/sound/cue";
import { greatTime } from "@/features/perabel/games/mahjong/timeline";

const FILMS: Record<string, Cue[]> = { daisangen, kokushi, suuankou, shousuushii, daisuushii, tsuuiisou, chinroutou, ryuuiisou, chuuren, suukantsu, tenhou, chiihou };
/** What a great hand brings along when it joins the picture of another one, in seconds after it has come. */
const GUESTS: Record<string, Cue[]> = {
  tsuuiisou: [0, 1, 2, 3, 4, 5, 6].map((i): Cue => [i * 0.2, "brush", -11, { pan: (i - 3) * 0.17 }]), suuankou: [[0, "grind", -12], [0.5, "crack", -11, { pan: -0.4, hall: 0.4 }], [0.9, "bell/50", -11, { hall: 0.6 }], [1.3, "gravel", -17]],
  suukantsu: [[0, "grind", -10, { hall: 0.3 }], [0.7, "lock", -8, { hall: 0.6 }], [0.75, "taiko/54", -8, { hall: 0.6 }]], chiihou: [[0, "rumble", -11, { hall: 0.3 }], [0.5, "crack", -9, { hall: 0.4 }], [0.8, "gravel", -14]],
  tenhou: [[0.2, "lock", -10, { hall: 0.6 }], [0.4, "grind", -10, { hall: 0.4 }], [0.9, "cloud", -8], [1, "choir/67", -14, { hall: 0.5 }], [1, "choir/72", -15, { hall: 0.5 }], [1.4, "dust", -14, { hall: 0.5 }]],
};
/** Everything that is heard during the picture of these great hands. Several of them share one piece of music, which is stretched as their picture is. */
export function filmCues(names: readonly string[], yaku: { han: number }[]): Cue[] {
  if (names.length < 2) return FILMS[names[0]] ?? counted(yaku);
  const order = inOrder(names), main = FILMS[order[0]] ?? counted(yaku), length = greatTime(names.length) / 1000, others = order.slice(1).filter((name) => GUESTS[name]), first = others.includes("tenhou"), pace = pacing(length, first), later = others.filter((name) => name !== "tenhou");
  return [...main.map(([at, ...rest]): Cue => [pace.real(at), ...rest]), ...others.flatMap((name) => { const from = name === "tenhou" ? 2.4 : pace.join + later.indexOf(name) * 1.5; return GUESTS[name].map(([at, ...rest]): Cue => [from + at, ...rest]); }), ...names.map((_, i): Cue => [pace.name + i * Math.min(0.5, 1.6 / (names.length + 1)), "tap/56", -10, { hall: 0.5 }]), [pace.name + 1.5, "taiko/50", -6, { hall: 0.6 }], [pace.name + 1.52, "bell/57", -12, { hall: 0.6 }]];
}
export const filmNames = Object.keys(FILMS);
