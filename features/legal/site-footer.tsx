"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import "@/features/legal/site-footer.css";

function CopyrightNotice() {
  return <small>© {new Date().getFullYear()} Perabel</small>;
}

export function SiteFooter() {
  const t = useTranslation();
  return <footer className="site-footer">
    <div className="site-footer-inner">
      <Suspense fallback={<small>© Perabel</small>}><CopyrightNotice /></Suspense>
      <nav aria-label={t("이용약관")}>
        <Link href="/privacy">{t("개인정보처리방침")}</Link>
        <Link href="/terms">{t("이용약관")}</Link>
      </nav>
    </div>
  </footer>;
}
