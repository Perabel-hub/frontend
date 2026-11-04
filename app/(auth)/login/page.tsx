import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "로그인 | Perabel" };

export default function LoginPage() {
  return <Suspense fallback={<main className="auth-page">로그인 화면을 준비하고 있습니다...</main>}><AuthForm /></Suspense>;
}
