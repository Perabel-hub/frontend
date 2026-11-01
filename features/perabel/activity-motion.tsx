"use client";

import { usePathname } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  type RefObject,
  type ReactNode,
} from "react";

// Animate the existing DOM so navigation never recreates the socket provider.
function RouteMotion({ root }: { root: RefObject<HTMLDivElement | null> }) {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = root.current?.querySelector("main");
    const animation = page?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 280,
      easing: "ease-out",
    });
    return () => animation?.cancel();
  }, [pathname]);
  return null;
}

export function ActivityMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={root}
      className="activity-shell"
      onClickCapture={(event) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        const button = target.closest<HTMLButtonElement>("button");
        if (!button || button.disabled || button.closest(".pb-gomoku-board"))
          return;
        button.animate([{ scale: "1" }, { scale: ".96" }, { scale: "1" }], {
          duration: 220,
          easing: "cubic-bezier(.2,.8,.2,1)",
        });
      }}
    >
      <Suspense fallback={null}>
        <RouteMotion root={root} />
      </Suspense>
      {children}
    </div>
  );
}
