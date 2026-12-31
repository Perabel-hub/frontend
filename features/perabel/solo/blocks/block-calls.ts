import { LETTERS } from "@/features/perabel/solo/blocks/block-engine";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

const COUNTS = ["", "싱글", "더블", "트리플", "테트리스"];
/** What is called out over the board. */
export type Call = {
  name: string;
  /** What made it worth more. */
  extra: string;
  /** The board is empty, which is celebrated more than anything else. */
  grand: boolean;
};

/** What is called out when a block lands: the technique, the clears in a row and an empty board. Null for a usual landing. */
export function callOf({ spin, cleared, chained, combo, perfect }: Pick<Impact, "spin" | "cleared" | "chained" | "combo" | "perfect">, t: (text: string) => string): Call | null {
  if (!cleared.length) return null;
  const words = spin ? [`${LETTERS[spin.kind - 1]}${t("스핀")}`, spin.mini ? t("미니") : "", t(COUNTS[cleared.length])] : cleared.length > 3 ? [`${t("테트리스")}!`] : [];
  const said = [perfect ? t("퍼펙트 클리어!") : "", words.filter(Boolean).join(" "), combo > 1 ? `${combo} ${t("콤보")}` : "", chained ? t("연속 기술") : ""].filter(Boolean);
  return said.length ? { name: said[0], extra: said.slice(1).join(" · "), grand: perfect } : null;
}
