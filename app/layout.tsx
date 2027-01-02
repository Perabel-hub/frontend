import { LanguageProvider } from "@/features/i18n/language-provider";
import { firstPaintScript } from "@/features/i18n/first-paint";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist } from "next/font/google";
import { SessionProvider } from "@/features/auth/session-provider";
import { LobbyAds } from "@/features/ads/lobby-ads";
import "@/app/globals.css";
import "@/features/auth/auth.css";
import "@/styles/shared.css";
import "@/features/perabel/styles/wood-theme.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Perabel | 친구와 함께하는 온라인 게임",
  description: "페라벨(Perabel)에서 설치 없이 오목, 바둑, 장기, 체스부터 카드와 주사위 게임까지 즐겨보세요. 방을 만들어 친구를 초대하거나, 진행 중인 대국을 실시간으로 관전할 수 있어요.",
  other: {
    "google-adsense-account": "ca-pub-4357486190909790",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: firstPaintScript }} />
      </head>
      <body className="perabel-wood min-h-full flex flex-col">
        <LanguageProvider>
          <SessionProvider>{children}</SessionProvider>
        </LanguageProvider>
        <Suspense fallback={null}>
          <LobbyAds />
        </Suspense>
      </body>
    </html>
  );
}
