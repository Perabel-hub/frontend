import { chessSettings } from "@/features/perabel/games/chess/chess-settings";

/** In seconds: how long one piece fades into its own beginning or into another one. */
const ACROSS = 5;
type Way = "music" | "ambience";

/** Plays one long file without a seam, fading its end into its beginning. The file comes while it is heard and is never kept whole. */
function player(audio: AudioContext, to: AudioNode, file: string) {
  let gone = false;
  const sides = new Set<{ element: HTMLAudioElement; gain: GainNode }>();
  function leave(side: { element: HTMLAudioElement; gain: GainNode }, seconds: number) {
    const at = audio.currentTime;
    side.gain.gain.cancelScheduledValues(at); side.gain.gain.setTargetAtTime(0, at, seconds / 4);
    setTimeout(() => { sides.delete(side); side.element.pause(); side.element.removeAttribute("src"); side.element.load(); side.gain.disconnect(); }, seconds * 1000 + 100);
  }
  function start() {
    const element = new Audio(`/audio/chess/${file}.mp3`), gain = new GainNode(audio, { gain: 0 }), side = { element, gain }; let handed = false;
    element.preload = "auto";
    audio.createMediaElementSource(element).connect(gain).connect(to);
    gain.gain.setTargetAtTime(1, audio.currentTime, ACROSS / 4);
    element.ontimeupdate = () => { if (!handed && !gone && element.duration && element.currentTime > element.duration - ACROSS - 0.5) { handed = true; start(); leave(side, ACROSS); } };
    sides.add(side);
    void element.play().catch(() => { /* It is tried again with the next touch. */ });
  }
  start();
  return {
    go() { for (const { element } of sides) if (element.paused) void element.play().catch(() => {}); },
    rest() { for (const { element } of sides) element.pause(); },
    stop(seconds: number) { gone = true; for (const side of sides) leave(side, seconds); },
  };
}

/** The music and what is heard of the place. Both are silent until the player has chosen something. */
export function createMusic(audio: AudioContext, lanes: Record<Way, AudioNode>) {
  const now: Record<Way, { file: string; player: ReturnType<typeof player> } | null> = { music: null, ambience: null };
  return {
    follow() {
      const { mute, track, ambience, music, surroundings, master } = chessSettings();
      for (const [way, file, volume] of [["music", track, music], ["ambience", ambience, surroundings]] as const) {
        const wanted = mute || !volume || !master ? "none" : file, old = now[way];
        if (old?.file === wanted) { if (!document.hidden) old.player.go(); continue; }
        old?.player.stop(old && wanted !== "none" ? 3 : 1.2);
        now[way] = wanted === "none" ? null : { file: wanted, player: player(audio, lanes[way], wanted) };
      }
    },
    rest() { now.music?.player.rest(); now.ambience?.player.rest(); },
    dispose() { now.music?.player.stop(0.1); now.ambience?.player.stop(0.1); now.music = now.ambience = null; },
  };
}
