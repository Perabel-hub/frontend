import { Spade } from "lucide-react";

export function AuthLoading() {
  return (
    <main className="auth-loading" role="status">
      <span className="auth-loading-mark">
        <Spade size={30} aria-hidden="true" />
      </span>
      <strong>로그인 확인 중</strong>
    </main>
  );
}
