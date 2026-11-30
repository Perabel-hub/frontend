import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLoading } from "@/features/auth/auth-loading";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "로그인 | Perabel" };

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <AuthForm />
    </Suspense>
  );
}
