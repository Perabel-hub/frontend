import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import { createBand, EVERY, type Band } from "@/features/perabel/solo/blocks/sound/band";
import { barOf, scores, type Mood } from "@/features/perabel/solo/blocks/sound/score";

/** Another number makes sure that no browser plays an older file to the bars of a newer one. */
const MADE = "?v=3";
const fallback = "/audio/petris/prism-drift.mp3";
/** The file has this much of the end of the song before it, and as much of its beginning after it, so that it goes round without a gap. */
const LEAD = .25;
/** Nothing in the songs is higher than this can carry, and an unpacked song takes a third less memory. */
const RATE = 32000;
/** Songs are made quiet, with room for loud moments; this makes up for it. */
const LOUD = 1.25;
/** How long one song gives way to the next, and how long one that begins takes to be there */
const CROSS = 1.6, IN = .9;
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
/** Equal power: in the middle of a change both songs together are as loud as one. */
const rising = Float32Array.from({ length: 33 }, (_, i) => Math.sin(i / 32 * Math.PI / 2)), falling = rising.slice().reverse();

type Track = { url: string; /** Written for this game, so its bars and chords are known. */ own: boolean };
type Loaded = { theme: Theme; buffer: AudioBuffer; own: boolean };
/** A song that is played, and whoever joins in */
type Deck = { theme: Theme; stop: (seconds: number) => void; band: Band | null };
/** One song at a time. Without its file the fallback is played, and without that one nothing: music must never prevent the game. */
export function createMusic(preview = localPreviewEnabled()) {
  let context: AudioContext | undefined, gain: GainNode | undefined, dip: GainNode | undefined, deck: Deck | undefined;
  let chosen: Theme | undefined, wanted = false, turn = 0, rest: ReturnType<typeof setTimeout> | undefined, timer: ReturnType<typeof setInterval> | undefined;
  let lively = true, mood: Mood = { combo: 0, danger: false, near: false };
  /** Which beginning of each song was heard last */
  const begun = new Map<Theme, number>();
  const tracks = (theme: Theme): Track[] => [
    ...(preview ? [{ url: `/audio/petris/local-preview/${previewTrack[theme]}.mp3`, own: false }] : []),
    { url: `/audio/petris/${theme}.mp3${MADE}`, own: true },
    { url: fallback, own: false },
  ];
  async function unpack(url: string, player: AudioContext) {
    try {
      const response = await fetch(url);
      if (response.ok) return await player.decodeAudioData(await response.arrayBuffer());
    } catch { /* The next one may be there. */ }
    return null;
  }
  async function load(theme: Theme, player: AudioContext): Promise<Loaded | undefined> {
    for (const { url, own } of tracks(theme)) {
      const buffer = await unpack(url, player);
      if (buffer) return { theme, buffer, own };
    }
  }
  function begin({ theme, buffer, own }: Loaded) {
    if (!context || !dip) return;
    const player = context, score = scores[theme], at = player.currentTime + .03, source = player.createBufferSource(), fade = player.createGain(), change = !!deck;
    source.buffer = buffer;
    source.loop = true;
    let from = 0;
    if (own) {
      source.loopStart = LEAD; source.loopEnd = LEAD + score.seconds;
      // Not every game begins with the same bars.
      const before = begun.get(theme), which = before === undefined ? Math.floor(Math.random() * score.starts.length) : (before + 1) % score.starts.length;
      begun.set(theme, which);
      from = score.starts[which] * barOf(score);
    }
    fade.gain.setValueCurveAtTime(rising, at, change ? CROSS : IN);
    source.connect(fade).connect(dip);
    source.start(at, own ? LEAD + from : 0);
    deck?.stop(CROSS);
    const zero = at - from, joined = player.createGain();
    joined.connect(fade);
    const mine: Deck = deck = {
      theme, band: null,
      stop(seconds) {
        const now = player.currentTime;
        joined.gain.setTargetAtTime(0, now, seconds / 4);
        fade.gain.cancelScheduledValues(now);
        fade.gain.setValueCurveAtTime(falling.map(v => v * Math.min(1, fade.gain.value || 1)), now, seconds);
        source.stop(now + seconds + .05);
      },
    };
    // The song does not wait for those who may join in later.
    if (own) void unpack(`/audio/petris/${theme}-kit.mp3${MADE}`, player).then(sounds => { if (!sounds || deck !== mine) return; mine.band = createBand(player, joined, sounds, score, () => zero); mine.band.feel(mood); });
  }
  function tick() { if (lively && wanted) deck?.band?.tick(); }
  /** A song that stops does so within a moment, not with a crack; the clock of the player then stands still, so it goes on from there. */
  function hush(seconds = .14) {
    wanted = false;
    if (!context || !gain || rest) return;
    gain.gain.setTargetAtTime(0, context.currentTime, seconds / 5);
    rest = setTimeout(() => { rest = undefined; if (!wanted) void context?.suspend().catch(() => {}); }, seconds * 1000);
  }
  return {
    play(theme: Theme, percent: number) {
      const volume = Math.max(0, Math.min(100, percent)) / 100;
      if (!volume || document.hidden) { hush(); return; }
      wanted = true;
      clearTimeout(rest);
      rest = undefined;
      try {
        if (!context) {
          // A song may come a little later, but it must never break off while a place is drawn: it asks for a large reserve.
          context = new AudioContext({ sampleRate: RATE, latencyHint: .15 }); gain = context.createGain(); dip = context.createGain(); gain.gain.value = 0;
          // Whatever joins in, the sum never cracks.
          const edge = context.createDynamicsCompressor();
          edge.threshold.value = -4; edge.knee.value = 3; edge.ratio.value = 12; edge.attack.value = .003; edge.release.value = .18;
          dip.connect(gain).connect(edge).connect(context.destination);
          timer = setInterval(tick, EVERY);
        }
        void context.resume().catch(() => {});
        gain!.gain.cancelScheduledValues(context.currentTime);
        gain!.gain.setTargetAtTime(volume * LOUD, context.currentTime, .06);
      } catch { return; }
      // A song that is there goes on, also from one game to the next.
      if (chosen === theme) return;
      chosen = theme;
      const mine = ++turn;
      void load(theme, context).then(loaded => {
        if (mine !== turn) return;
        // Nothing could be had: it is asked for again at the next start.
        if (!loaded) { chosen = undefined; return; }
        begin(loaded);
      });
    },
    /** Tells how the game goes. The song answers with the next bar. */
    feel(next: Mood) {
      if (lively && mood.danger && !next.danger && wanted) deck?.band?.flourish(4, .8);
      mood = next;
      deck?.band?.feel(next);
    },
    /** Whether the song answers to the game at all */
    enliven(on: boolean) { lively = on; },
    /** Something great happened: the song adds a flourish of its own, in time and in tune. */
    cheer(great: boolean) { if (lively && wanted) deck?.band?.flourish(great ? 8 : 5, great ? 1 : .7); },
    /** Steps back by a decibel or two while something important speaks. */
    yield(seconds: number, decibels = 1.6) {
      if (!context || !dip) return;
      const now = context.currentTime;
      dip.gain.cancelScheduledValues(now); dip.gain.setTargetAtTime(10 ** (-decibels / 20), now, .04); dip.gain.setTargetAtTime(1, now + seconds, .25);
    },
    /** The chord that is heard right now, the root first, or null while there is no song */
    get chord() { return wanted && context?.state === "running" ? deck?.band?.chordNow() ?? null : null; },
    /** The game is over. After a good one the song comes home before it falls silent. */
    finish(good: boolean) {
      if (!wanted) return;
      const band = good ? deck?.band : null;
      if (!band || !context || !dip) { hush(1.1); return; }
      const long = band.finale(), now = context.currentTime;
      // Only what joins in is left: the song itself steps back behind its last chords.
      dip.gain.cancelScheduledValues(now); dip.gain.setTargetAtTime(.5, now, .5); dip.gain.setTargetAtTime(1, now + long + .5, .05);
      wanted = false;
      gain!.gain.setTargetAtTime(0, now + long - 1.6, .4);
      clearTimeout(rest);
      rest = setTimeout(() => { rest = undefined; if (!wanted) void context?.suspend().catch(() => {}); }, (long + .2) * 1000);
    },
    pause() { hush(); },
    dispose() { wanted = false; turn++; clearTimeout(rest); clearInterval(timer); rest = timer = undefined; deck = undefined; chosen = undefined; void context?.close().catch(() => {}); context = gain = dip = undefined; },
  };
}
export type Music = ReturnType<typeof createMusic>;
