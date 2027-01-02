"use client";
import { useEffect, useState, type ComponentProps } from "react";
import type { GameGuide } from "@/features/perabel/guide/game-guide";

let loaded: typeof GameGuide | null = null;
/** The guides are not part of the page. What is fetched ahead has to come from here as well, or the browser gets a second copy. */
export async function loadGuide() {
  const guide = await import("@/features/perabel/guide/game-guide");
  loaded = guide.GameGuide;
  return guide;
}

/** Unlike `next/dynamic`, which always waits for a moment, this opens a guide at once if it was fetched ahead. */
export function GuideWindow(props: ComponentProps<typeof GameGuide>) {
  const [Guide, setGuide] = useState(() => loaded), { onClose } = props;
  useEffect(() => {
    if (Guide) return;
    let open = true;
    // Without a connection the button can be pressed again.
    loadGuide().then((guide) => { if (open) setGuide(() => guide.GameGuide); }, () => { if (open) onClose(); });
    return () => { open = false; };
  }, [Guide, onClose]);
  return Guide && <Guide {...props} />;
}
