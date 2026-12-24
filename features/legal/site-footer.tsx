"use client";
import Link from "next/link";
import { Globe2 } from "lucide-react";
import { Suspense } from "react";
import { useLanguage, useTranslation } from "@/features/i18n/language-provider";
import { isLocale } from "@/features/i18n/locale";
import "@/features/legal/site-footer.css";

function CopyrightNotice() {
  return <small>© {new Date().getFullYear()} Perabel</small>;
}

export function SiteFooter() {
  const {locale,setLocale} = useLanguage();
  const t = useTranslation();
  return <footer className="site-footer">
    <div className="site-footer-inner">
      <Suspense fallback={<small>© Perabel</small>}><CopyrightNotice /></Suspense>
      <nav aria-label={t("이용약관")}>
        <Link href="/privacy">{t("개인정보처리방침")}</Link>
        <Link href="/terms">{t("이용약관")}</Link>
      </nav>
      <label className="site-language"><Globe2 size={17} aria-hidden="true" />
        <select value={locale} aria-label={t("언어")} onChange={e=>{if(isLocale(e.target.value))setLocale(e.target.value)}}>
          <option value="ko">한국어</option><option value="en">English</option><option value="ja">日本語</option>
        </select>
      </label>
    </div>
  </footer>;
}
