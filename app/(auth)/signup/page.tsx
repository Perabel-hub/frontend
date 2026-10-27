import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "회원가입 | Perabel" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
