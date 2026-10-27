import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { AccountMenu } from "@/features/auth/account-menu";
import "@/components/layout/main-layout.css";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="main-shell">
      <Navbar><AccountMenu /></Navbar>
      {children}
      <footer className="site-footer">작은 시작, 새로운 가능성.</footer>
    </div>
  );
}
