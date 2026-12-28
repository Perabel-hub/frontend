"use client";

import Link from "next/link";
import { useTranslation } from "@/features/i18n/language-provider";
import "@/features/legal/site-footer.css";

export function AuthPolicyNotice() {
  const t = useTranslation();
  return (
    <p className="auth-policy-notice">
      <Link href="/privacy" target="_blank" rel="noopener">{t("개인정보처리방침")}</Link>
      {" · "}
      <Link href="/terms" target="_blank" rel="noopener">{t("이용약관")}</Link>
    </p>
  );
}
