import { LanguageProvider } from "@/features/i18n/language-provider";
import { SiteFooter } from "@/features/legal/site-footer";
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
  title: "Perabel | 방목록",
  description: "Perabel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} h-full antialiased`}>
      <body className="perabel-wood min-h-full flex flex-col">
        <LanguageProvider>
          <SessionProvider>{children}</SessionProvider>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
