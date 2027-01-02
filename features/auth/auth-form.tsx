"use client";

import { AuthPolicyNotice } from "@/features/legal/auth-policy-notice";
import { useTranslation } from "@/features/i18n/language-provider";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { LoaderCircle } from "lucide-react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { GoogleLoginButton } from "@/features/auth/google-login-button";
import { Brand } from "@/components/brand/brand";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { safeDestination } from "@/features/auth/redirect";
import "@/features/auth/auth.css";
import { WarningDialog } from "@/features/perabel/shared/game-dialog";

export function AuthForm() {
  const t = useTranslation();
  const reduced = useReducedMotion();
  const router = useRouter();
  const params = useSearchParams();
  const { authenticated, ready } = useAuthSession();
  const [pending, setPending] = useState(false);
  const next = safeDestination(params.get("next"));
  const error = params.get("error");
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  useEffect(() => {
    if (ready && authenticated) router.replace(next);
  }, [ready, authenticated, next, router]);
  return (
    <MotionConfig reducedMotion="user">
      <main className="auth-page">
        <div className="auth-shell">
          <motion.div
            className="auth-card"
            initial={reduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <aside className="auth-story">
              <Brand className="auth-brand" aria-label={t("Perabel 메인 페이지")} />
              <div className="auth-artwork" aria-hidden="true">
                <Image
                  src="/textures/perabel-login-art.webp"
                  alt=""
                  fill
                  sizes="(max-width: 700px) 460px, (max-width: 1100px) 43vw, 468px"
                  preload
                />
              </div>
            </aside>
            <motion.section
              className="auth-panel"
              aria-labelledby="auth-title"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: reduced ? 0 : 0.2 }}
            >
              <div className="auth-form-wrap">
                <h1 id="auth-title">{t("로그인")}</h1>
                <GoogleLoginButton
                  next={next}
                  disabled={!ready || authenticated}
                  pending={pending}
                  onStart={() => setPending(true)}
                />
                <AuthPolicyNotice />
                {error && (
                  <WarningDialog key={error} message={t(error === "unavailable"
                    ? "로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요."
                    : error === "limited" ? "로그인을 너무 많이 시도했습니다. 1분 뒤 다시 시도해 주세요."
                    : "로그인이 완료되지 않았습니다. Google 로그인을 다시 시도해 주세요.")} />
                )}
              </div>
            </motion.section>
          </motion.div>
        </div>
        <AnimatePresence>
          {(pending || (ready && authenticated)) && (
            <motion.div
              className="auth-departure"
              role="status"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <LoaderCircle
                className="loading-icon"
                size={28}
                aria-hidden="true"
              />
              <strong>{authenticated ? t("이동 중") : t("Google 연결 중")}</strong>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
