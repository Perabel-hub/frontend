"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ArrowRight, LoaderCircle } from "lucide-react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { Brand } from "@/components/brand/brand";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { safeDestination } from "@/features/auth/redirect";
import "@/features/auth/auth.css";

export function AuthForm() {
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
              <Brand className="auth-brand" />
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
                <h1 id="auth-title">로그인</h1>
                <a
                  className="google-login"
                  href={`/api/auth/google?next=${encodeURIComponent(next)}`}
                  onClick={(event) => {
                    if (pending || !ready || authenticated)
                      event.preventDefault();
                    else setPending(true);
                  }}
                  aria-disabled={pending || !ready || authenticated}
                >
                  {pending ? (
                    <LoaderCircle
                      className="loading-icon"
                      size={21}
                      aria-hidden="true"
                    />
                  ) : (
                    <svg
                      width="21"
                      height="21"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#4285F4"
                        d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-1.99 3.01v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.34Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.23-2.5c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M6.41 13.91a6 6 0 0 1 0-3.82V7.51H3.07a10 10 0 0 0 0 8.98l3.34-2.58Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.97c1.47 0 2.79.51 3.82 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.51l3.34 2.58A5.99 5.99 0 0 1 12 5.97Z"
                      />
                    </svg>
                  )}
                  {!ready
                    ? "로그인 상태 확인 중..."
                    : pending
                      ? "Google로 이동 중..."
                      : "Google로 계속하기"}
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <div className="form-feedback" aria-live="polite">
                  {error && (
                    <p role="alert">
                      {error === "unavailable"
                        ? "로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요."
                        : "로그인이 완료되지 않았습니다. Google 로그인을 다시 시도해 주세요."}
                    </p>
                  )}
                </div>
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
              <strong>{authenticated ? "이동 중" : "Google 연결 중"}</strong>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
