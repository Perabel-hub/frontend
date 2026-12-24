"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut } from "lucide-react";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { WarningDialog } from "@/features/perabel/shared/game-dialog";

export function LogoutButton() {
  const t = useTranslation();
  const { update } = useAuthSession();
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error();
      update({ authenticated: false, userId: null });
      router.replace("/login");
    } catch {
      setError("로그아웃 실패. 다시 시도해 주세요.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="pb-account-action">
      <button type="button" className="text-button pb-logout" disabled={pending} onClick={() => void logout()}>
        {pending ? <LoaderCircle size={16} className="loading-icon" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
        {pending ? t("로그아웃 중") : t("로그아웃")}
      </button>
      {error && <WarningDialog key={error} message={error} onClose={() => setError("")} />}
    </div>
  );
}
