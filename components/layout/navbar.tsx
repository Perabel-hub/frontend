"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActiveRoute, navigationItems } from "@/config/navigation";
import { Brand } from "@/components/brand";
import "./navbar.css";

export function Navbar({ children }: { children?: ReactNode }) {
  return (
    <Suspense fallback={<NavbarContent>{children}</NavbarContent>}>
      <NavbarWithPathname>{children}</NavbarWithPathname>
    </Suspense>
  );
}

function NavbarWithPathname({ children }: { children?: ReactNode }) {
  const pathname = usePathname();

  return <NavbarContent pathname={pathname}>{children}</NavbarContent>;
}

function NavbarContent({ children, pathname = "" }: { children?: ReactNode; pathname?: string }) {
  return (
    <header className="perabel-navbar">
      <div className="perabel-navbar-inner">
        <Brand showIcon={false} />
        <nav className="perabel-navigation" aria-label="메인 메뉴">
          <ul>
            {navigationItems.map(({ href, label, Icon }) => {
              const active = isActiveRoute(pathname, href);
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
        {children && <div className="perabel-navbar-actions">{children}</div>}
      </div>
    </header>
  );
}
