"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { useDemoSession } from "@/lib/demo-session";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const complete = useDemoSession((state) => state.complete);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<{ field: "id" | "confirmPassword"; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const confirmRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const id = String(data.get("id") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (!id) {
      setError({ field: "id", message: "아이디를 입력해 주세요." });
      idRef.current?.focus();
      return;
    }
    if (isSignup && password !== data.get("confirmPassword")) {
      setError({ field: "confirmPassword", message: "비밀번호가 일치하지 않습니다. 다시 확인해 주세요." });
      confirmRef.current?.focus();
      return;
    }

    setError(null);
    // Replace this UI-only completion with the login/signup API request.
    // Navigate only after the API succeeds once real authentication is added.
    complete(id);
    form.reset();
    setShowPassword(false);
    startTransition(() => router.replace("/"));
  }

  return (
    <main className="auth-page">
      <aside className="auth-story">
        <Brand />
        <div className="story-content">
          <span className="eyebrow">A LITTLE START. A NEW POSSIBILITY.</span>
          <h2>
            당신의 다음을
            <br />
            함께 시작해요<span>.</span>
          </h2>
          <p>
            작은 시작이 새로운 가능성이 되는 곳.
            <br />
            모아에서 당신만의 이야기를 이어가세요.
          </p>
          <div className="story-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-block block-back" />
            <div className="art-block block-front">
              <span>m.</span>
            </div>
            <span className="art-spark">✳</span>
            <span className="art-dot" />
          </div>
        </div>
        <span className="story-footer">작은 시작, 새로운 가능성.</span>
      </aside>
      <section className="auth-panel" aria-labelledby="auth-title">
        <Link href="/" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" /> 메인으로
        </Link>
        <div className="auth-form-wrap">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="eyebrow">{isSignup ? "JOIN US" : "WELCOME BACK"}</span>
          <h1 id="auth-title">{isSignup ? "회원가입" : "로그인"}</h1>
          <p className="auth-description">{isSignup ? "간단한 가입으로 새로운 시작을 함께해요." : "다시 만나 반가워요. 계정에 로그인해 주세요."}</p>
          <form onSubmit={handleSubmit} onChange={() => setError(null)} aria-busy={pending}>
            <div className="form-field">
              <label htmlFor="id">
                아이디 <span>ID</span>
              </label>
              <input
                ref={idRef}
                id="id"
                name="id"
                type="text"
                placeholder="아이디를 입력해 주세요"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={64}
                aria-invalid={error?.field === "id"}
                aria-describedby={error?.field === "id" ? "form-error" : undefined}
                required
                disabled={pending}
              />
            </div>
            <div className="form-field">
              <label htmlFor="password">
                비밀번호 <span>Password</span>
              </label>
              <div className="password-field">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="비밀번호를 입력해 주세요"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  required
                  disabled={pending}
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                  aria-pressed={showPassword}
                  disabled={pending}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {isSignup && (
              <div className="form-field">
                <label htmlFor="confirmPassword">
                  비밀번호 확인 <span>Confirm password</span>
                </label>
                <input
                  ref={confirmRef}
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="비밀번호를 한 번 더 입력해 주세요"
                  autoComplete="new-password"
                  aria-invalid={error?.field === "confirmPassword"}
                  aria-describedby={error?.field === "confirmPassword" ? "form-error" : undefined}
                  required
                  disabled={pending}
                />
              </div>
            )}
            <div className="form-feedback" aria-live="polite">
              {error && <p id="form-error">{error.message}</p>}
            </div>
            <button type="submit" className="primary-button" disabled={pending}>
              {pending ? "이동 중..." : isSignup ? "가입하고 시작하기" : "로그인"}
              {pending ? <LoaderCircle size={18} className="loading-icon" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>
          <p className="auth-switch">
            {isSignup ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}
            <Link href={isSignup ? "/login" : "/signup"}>
              {isSignup ? "로그인" : "회원가입"} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </p>
        </div>
        <span className="panel-footer">함께하는 새로운 시작, 모아.</span>
      </section>
    </main>
  );
}
