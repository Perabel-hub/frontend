import { Spade } from "lucide-react";

export function AuthLoading() {
  return (
    <main className="auth-loading" role="status">
      <span className="auth-loading-mark"><Spade size={30} aria-hidden="true" /></span>
      <strong>테이블을 준비하고 있어요</strong>
      <span>로그인 상태를 확인하고 있습니다.</span>
    </main>
  );
}
