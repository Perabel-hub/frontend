"use client";

import { animate, MotionConfig } from "motion/react";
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
    // The lobby keeps its menu still and moves only the part that changed.
    const page = root.current?.querySelector("[data-route-panel]") ?? root.current?.querySelector("main");
    // A streamed game page can still be hydrating. Keep its inline style untouched.
    const animation = page?.animate?.(
      [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 320, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [pathname, root]);
  return null;
}

export function ActivityMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className="activity-shell"
        onClickCapture={(event) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
          const target = event.target;
          if (!(target instanceof Element)) return;
          const button = target.closest<HTMLButtonElement>("button");
          if (!button || button.disabled)
            return;
          animate(
            button,
            { scale: [1, 0.96, 1] },
            { duration: 0.22, ease: "easeOut" },
          );
        }}
      >
        <Suspense fallback={null}>
          <RouteMotion root={root} />
        </Suspense>
        {children}
      </div>
    </MotionConfig>
  );
}
