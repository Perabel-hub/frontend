import type { Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Scene } from "@/features/perabel/games/skullking/effects/scenes";
import { finale } from "@/features/perabel/games/skullking/effects/shows/finale";
import { deal, round, start } from "@/features/perabel/games/skullking/effects/shows/opening";
import { bid, pact } from "@/features/perabel/games/skullking/effects/shows/results";
import { cut, home, prize, rival, washed, won } from "@/features/perabel/games/skullking/effects/shows/taking";

/** What happens on the table between the cards. */
export function scenes(kit: Kit, scene: Scene) {
  switch (scene.kind) {
    case "start": return start(kit);
    case "deal": return deal(kit, scene);
    case "round": return round(kit, scene);
    case "won": return won(kit, scene);
    case "prize": return prize(kit, scene);
    case "home": return home(kit, scene);
    case "cut": return cut(kit, scene);
    case "washed": return washed(kit, scene);
    case "rival": return rival(kit, scene);
    case "bid": return bid(kit, scene);
    case "pact": return pact(kit, scene);
    case "final": return finale(kit, scene);
  }
}
