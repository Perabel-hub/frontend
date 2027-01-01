import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

const fallback = "/audio/petris/prism-drift.mp3";
const previewTrack: Record<Theme, string> = {
  arcade: "arcade-pulse", sea: "coastal-circuit", dojo: "bamboo-rhythm",
  space: "orbital-shift", retro: "pixel-relay", cafe: "cafe-combo",
  deep: "abyssal-flow", lodge: "snowbound-rhythm",
};

/** Private demo tracks are never selected on deployed builds or non-loopback hosts. */
export function localPreviewEnabled() {
  return process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_PETRIS_PREVIEW_BGM === "1" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
}

/** One looping player at a time; missing preview assets fall back to the existing track. */
export function createMusic(preview = localPreviewEnabled()) {
  let player: HTMLAudioElement | undefined, source = "", volume = 0, wanted = false;
  const missing = new Set<string>();
  const release = () => {
    if (!player) return;
    player.onerror = null;
    player.pause();
    player.removeAttribute("src");
    player.load();
    player = undefined;
    source = "";
  };
  const run = () => {
    if (player && wanted && !document.hidden && volume > 0) {
      player.volume = volume;
      void player.play().catch(() => { /* Audio must not prevent gameplay. */ });
    }
  };
  const select = (url: string) => {
    if (player && source === url) return;
    release();
    const next = new Audio(url);
    player = next;
    source = url;
    next.loop = true;
    next.volume = volume;
    next.onerror = () => {
      if (player !== next || url === fallback) return;
      missing.add(url);
      select(fallback);
      run();
    };
  };
  return {
    play(theme: Theme, percent: number, restart = false) {
      volume = Math.max(0, Math.min(100, percent)) / 100;
      wanted = volume > 0 && !document.hidden;
      if (!wanted) { player?.pause(); return; }
      const url = preview ? `/audio/petris/local-preview/${previewTrack[theme]}.mp3` : fallback;
      select(missing.has(url) ? fallback : url);
      if (restart && player) player.currentTime = 0;
      run();
    },
    pause() { wanted = false; player?.pause(); },
    dispose() { wanted = false; release(); },
  };
}
