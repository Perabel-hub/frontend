import { entry as chest } from "@/features/perabel/games/skullking/effects/shows/loot";
import { flag, furl } from "@/features/perabel/games/skullking/effects/shows/flags";
import { kraken, whale } from "@/features/perabel/games/skullking/effects/shows/beasts";
import { king } from "@/features/perabel/games/skullking/effects/shows/king";
import { mermaid } from "@/features/perabel/games/skullking/effects/shows/mermaid";
import { numbers } from "@/features/perabel/games/skullking/effects/shows/numbers";
import { burn, pirates } from "@/features/perabel/games/skullking/effects/shows/pirates";
import type { Coming, Kit, Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Entry } from "@/features/perabel/games/skullking/effects/timings";

const SHOWS: Record<Entry, (kit: Kit, coming: Coming, card: number) => Moves> = { number: numbers, slam: pirates, burn, furl, flag, chest, splash: mermaid, abyss: king, kraken, whale };
/** How each card comes onto the table. */
export const entries = (kit: Kit, entry: Entry, card: number, coming: Coming) => SHOWS[entry](kit, coming, card);
