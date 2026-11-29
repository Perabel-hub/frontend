import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SessionProvider } from "@/features/auth/session-provider";
import "@/app/globals.css";
import "@/features/auth/auth.css";
import "@/styles/shared.css";
import "@/features/perabel/styles/wood-theme.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Perabel | 방선택",
  description: "친구와 오목과 홀덤을 즐기고 진행 중인 대국을 관전하세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="perabel-wood min-h-full flex flex-col">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
