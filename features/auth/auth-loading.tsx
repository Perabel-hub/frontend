"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { Spade } from "lucide-react";

export function AuthLoading() {
  const t = useTranslation();
  return (
    <main className="auth-loading" role="status">
      <span className="auth-loading-mark">
        <Spade size={30} aria-hidden="true" />
      </span>
      <strong>{t("로그인 확인 중")}</strong>
    </main>
  );
}
