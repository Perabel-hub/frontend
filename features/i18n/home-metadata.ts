import type { Metadata } from "next";
import { homeAddress, type Locale } from "@/features/i18n/locale";
import { translate } from "@/features/i18n/messages";
import { SITE_ORIGIN } from "@/lib/site-origin";

const descriptions: Record<Locale, string> = {
  ko: "페라벨(Perabel)에서 설치 없이 오목, 바둑, 장기, 체스부터 카드와 주사위 게임까지 즐겨보세요. 방을 만들어 친구를 초대하거나, 진행 중인 대국을 실시간으로 관전할 수 있어요.",
  en: "Play Gomoku, Go, Janggi, Chess, card games and dice games on Perabel with nothing to install. Create a room and invite your friends, or watch live matches.",
  ja: "Perabelなら、五目並べ、囲碁、韓国将棋、チェスからカードゲームやダイスゲームまで、インストール不要で遊べます。部屋を作って友達を招待したり、対局をリアルタイムで観戦したりできます。",
};
const address = (locale: Locale) => new URL(homeAddress[locale], SITE_ORIGIN).href;

/** What search engines show for the lobby in one language, and where they find the others. */
export const homeMetadata = (locale: Locale): Metadata => ({
  title: `Perabel | ${translate(locale, "친구와 함께하는 온라인 게임")}`,
  description: descriptions[locale],
  alternates: {
    canonical: address(locale),
    languages: { ko: address("ko"), en: address("en"), ja: address("ja"), "x-default": address("ko") },
  },
});
