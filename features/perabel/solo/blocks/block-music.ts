import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

const fallback = "/audio/petris/prism-drift.mp3";
/** Every place has a song of its own, this many seconds long. They are made by tools/petris-music, which also tells their length. */
export const songs: Record<Theme, number> = { arcade: 91.4286, sea: 85.7143, dojo: 88.8889, space: 78.3673, retro: 89.6, cafe: 87.2727, deep: 85.3333, lodge: 82.7586 };
/** The file has this much of the end of the song before it, and as much of its beginning after it, so that it goes round without a gap. */
const LEAD = .25;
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

type Track = { url: string; /** Seconds that go round, or 0 for the whole file. */ long: number };
/** One song at a time. Without its file the older track is played, and without that one nothing: music must never prevent the game. */
export function createMusic(preview = localPreviewEnabled()) {
  let context: AudioContext | undefined, gain: GainNode | undefined, node: AudioBufferSourceNode | undefined;
  let chosen: Theme | undefined, wanted = false, turn = 0, rest: ReturnType<typeof setTimeout> | undefined;
  let kept: { theme: Theme; buffer: AudioBuffer; long: number } | undefined;
  const silence = () => { node?.stop(); node?.disconnect(); node = undefined; };
  const tracks = (theme: Theme): Track[] => [
    ...(preview ? [{ url: `/audio/petris/local-preview/${previewTrack[theme]}.mp3`, long: 0 }] : []),
    { url: `/audio/petris/${theme}.mp3`, long: songs[theme] },
    { url: fallback, long: 0 },
  ];
  async function load(theme: Theme, player: AudioContext) {
    for (const { url, long } of tracks(theme)) {
      try {
        const response = await fetch(url);
        if (response.ok) return { theme, buffer: await player.decodeAudioData(await response.arrayBuffer()), long };
      } catch { /* The next one may be there. */ }
    }
  }
  function begin() {
    if (!context || !gain || !kept) return;
    silence();
    const { buffer, long } = kept;
    node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    if (long) { node.loopStart = LEAD; node.loopEnd = LEAD + long; }
    node.connect(gain);
    node.start(0, long ? LEAD : 0);
  }
  /** A song that stops does so within a moment, not with a crack; the clock of the player then stands still, so it goes on from there. */
  function hush() {
    wanted = false;
    if (!context || !gain || rest) return;
    gain.gain.setTargetAtTime(0, context.currentTime, .025);
    rest = setTimeout(() => { rest = undefined; if (!wanted) void context?.suspend().catch(() => {}); }, 140);
  }
  return {
    play(theme: Theme, percent: number, restart = false) {
      const volume = Math.max(0, Math.min(100, percent)) / 100;
      if (!volume || document.hidden) { hush(); return; }
      wanted = true;
      clearTimeout(rest);
      rest = undefined;
      try {
        if (!context) { context = new AudioContext(); gain = context.createGain(); gain.gain.value = 0; gain.connect(context.destination); }
        void context.resume().catch(() => {});
        gain!.gain.setTargetAtTime(volume, context.currentTime, .05);
      } catch { return; }
      if (chosen === theme) {
        if (restart && kept?.theme === theme) begin();
        return;
      }
      chosen = theme;
      silence();
      const mine = ++turn;
      // Only one song is kept, as each takes much memory once it is unpacked.
      kept = undefined;
      void load(theme, context).then(loaded => {
        if (mine !== turn) return;
        // Nothing could be had: it is asked for again at the next start.
        if (!loaded) { chosen = undefined; return; }
        kept = loaded;
        begin();
      });
    },
    pause: hush,
    dispose() { wanted = false; turn++; clearTimeout(rest); rest = undefined; silence(); kept = chosen = undefined; void context?.close().catch(() => {}); context = gain = undefined; },
  };
}
