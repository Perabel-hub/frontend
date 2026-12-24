import { headers, cookies } from "next/headers";
import { LanguageProvider } from "@/features/i18n/language-provider";
import { resolveLocale, localeCookie } from "@/features/i18n/locale";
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
  title: "Perabel | 방선택",
  description: "Perabel",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()]);
  const locale = resolveLocale(cookieStore.get(localeCookie)?.value, requestHeaders.get("accept-language") ?? "");
  return (
    <html lang={locale} className={`${geistSans.variable} h-full antialiased`}>
      <body className="perabel-wood min-h-full flex flex-col">
        <LanguageProvider initialLocale={locale}><SessionProvider>{children}</SessionProvider><SiteFooter /></LanguageProvider>
      </body>
    </html>
  );
}
