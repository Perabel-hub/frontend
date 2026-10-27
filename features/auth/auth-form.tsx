"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Brand } from "@/components/brand";
import { authRequest } from "./auth-api";
import { useAuthSession } from "./use-auth-session";
import "./auth.css";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const { authenticated, ready, update } = useAuthSession();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<{ field?: "id" | "confirmPassword"; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [registered, setRegistered] = useState(false);
  const submitting = useRef(false);
  const confirmRef = useRef<HTMLInputElement>(null);
  const idRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ready && authenticated) router.replace("/");
  }, [ready, authenticated, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready || registered || authenticated) return;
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
    submitting.current = true;
    setPending(true);
    try {
      const session = await authRequest(mode, { id, password });
      form.reset();
      setShowPassword(false);
      if (isSignup) {
        setRegistered(true);
        router.replace("/login");
      } else if (session.authenticated) {
        update(session);
        router.replace("/");
      }
    } catch (error) {
      setError({ message: error instanceof Error ? error.message : "요청을 처리하지 못했습니다." });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <main className={`auth-page auth-page--${mode}`}>
      <div className="auth-shell">
        <Link href="/" className="back-link auth-back">
          <ArrowLeft size={16} aria-hidden="true" /> 메인으로
        </Link>
        <div className="auth-card">
          <aside className="auth-story">
            <div className="switch-circle" aria-hidden="true" />
            <div className="switch-circle switch-circle--top" aria-hidden="true" />
            <Brand />
            <div className="story-content">
              <span className="eyebrow">YOUR NEXT CHAPTER</span>
              <h2>{isSignup ? "Welcome back!" : "Hello, friend!"}</h2>
              <p>
                {isSignup ? <>다시 만나 반가워요.<br />로그인하고 나만의 이야기를 이어가세요.</> : <>작은 시작이 새로운 가능성이 되는 곳.<br />Perabel과 함께 첫걸음을 시작해 보세요.</>}
              </p>
              <Link className="primary-button switch-button" href={isSignup ? "/login" : "/signup"}>
                {isSignup ? "로그인" : "회원가입"}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <span className="story-footer">A LITTLE START. A NEW POSSIBILITY.</span>
          </aside>
          <section className="auth-panel" aria-labelledby="auth-title">
            <div className="auth-form-wrap">
              <span className="eyebrow">{isSignup ? "CREATE YOUR ACCOUNT" : "SIGN IN TO PERABEL"}</span>
              <h1 id="auth-title">{isSignup ? "회원가입" : "로그인"}</h1>
              <p className="auth-description">{isSignup ? "당신의 새로운 이야기를 시작해 보세요." : "당신의 다음 이야기가 기다리고 있어요."}</p>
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
                  {registered && <p className="form-success">회원가입이 완료되었습니다. 로그인 화면으로 이동합니다.</p>}
                </div>
                <button type="submit" className="primary-button" disabled={pending || !ready || authenticated || registered}>
                  {!ready ? "로그인 상태 확인 중..." : pending ? "처리 중..." : registered ? "가입 완료" : isSignup ? "가입하고 시작하기" : "로그인"}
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
          </section>
        </div>
        <p className="panel-footer">함께하는 새로운 시작, Perabel.</p>
      </div>
    </main>
  );
}
