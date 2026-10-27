"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, House } from "lucide-react";
import { Brand } from "@/components/brand";
import "./site-header.css";

// Add new pages here to include them in the shared top navigation.
const menuItems = [
  { href: "/", label: "홈", Icon: House },
  { href: "/snake", label: "스네이크 게임", Icon: Gamepad2 },
];

export function SiteHeader({ children }: { children?: ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="perabel-header">
      <div className="perabel-header-inner">
        <Brand />
        <nav className="perabel-navigation" aria-label="메인 메뉴">
          <ul>
            {menuItems.map(({ href, label, Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? "page" : undefined} className="perabel-menu-link">
                    <Icon size={17} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {children && <div className="perabel-header-actions">{children}</div>}
      </div>
    </header>
  );
}
