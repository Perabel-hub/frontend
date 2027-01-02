import type { Kind } from "@/features/perabel/games/chess/chess-config";
import { chessSettings, onChessSettings } from "@/features/perabel/games/chess/chess-settings";
import { PIECES, VARIANTS, type Piece } from "@/features/perabel/games/chess/sound/chess-pieces-map";
import { createMusic } from "@/features/perabel/games/chess/sound/chess-music";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

const LANES = ["pieces", "special", "small", "music", "ambience"] as const;
type Lane = (typeof LANES)[number];
/** How loud everything is beside an ordinary move, in dB. All sounds are made equally loud, so this alone decides the balance. */
export const LEVELS = {
  land_p: -2, land_n: 0, land_b: 0, land_r: 0.5, land_q: 0, land_k: 0.5,
  take_p: 1.5, take_n: 1.5, take_b: 1.5, take_r: 1.5, take_q: 2, take_k: 1.5, major: 2,
  select: -10, deselect: -14, glide: -17, air: -16, check: 1, check_double: 1.5, castle: 0.5, passing: 1.5,
  promote_q: 2, promote_r: 2, promote_b: 2, promote_n: 2, tip: -11, topple: 2, win: 2, loss: -1, draw: -1, resign: -2, timeout: 0, turn: -12, tick: -15, undo: -12,
} as const satisfies Record<Piece, number>;
/** All of chess beside the other games of the site. */
const WHOLE = 4;
/** More sounds than this at once are never needed; the oldest one makes room. */
const VOICES = 10, MARK = 0.04, RATE = 44100, CEILING = 0.84, KNEE = 0.62;
const loud = (db: number) => 10 ** (db / 20);
/** Straight up to the knee, then it bends and never reaches the edge. */
const bend = () => Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, a = Math.abs(x); return a <= KNEE ? x : Math.sign(x) * (KNEE + (CEILING - KNEE) * Math.tanh((a - KNEE) / (CEILING - KNEE))); });

/** The way from the lanes to the loudspeaker. It also works for a context that only calculates. */
export function wire(audio: BaseAudioContext) {
  // The browser lifts everything by 2.61 dB behind this limiter, which is taken back
  const limit = new DynamicsCompressorNode(audio, { threshold: -6, knee: 4, ratio: 14, attack: 0.002, release: 0.12 }), last = new GainNode(audio, { gain: loud(-2.61) }), edge = new WaveShaperNode(audio, { curve: bend(), oversample: "2x" }), end = new GainNode(audio);
  limit.connect(last).connect(edge).connect(end).connect(audio.destination);
  const lanes = {} as Record<Lane, { level: GainNode; duck: GainNode }>;
  for (const lane of LANES) { const level = new GainNode(audio), duck = new GainNode(audio); duck.connect(level).connect(limit); lanes[lane] = { level, duck }; }
  return { lanes, end };
}
export function laneLevels(settings = chessSettings(), effects = loudness()): Record<Lane, number> {
  const all = settings.mute ? 0 : settings.master / 100, made = all * effects * loud(WHOLE);
  return { pieces: made * settings.pieces / 100, special: made * settings.special / 100, small: made * settings.pieces / 100, music: all * settings.music / 50 * 0.5, ambience: all * settings.surroundings / 50 * 0.55 };
}
/** Takes each variant in turn from a random one on, never the same twice running. */
function rounds(count: number) { let now = Math.floor(Math.random() * count); return () => (now = count < 2 ? 0 : (now + (count > 4 ? 1 + Math.floor(Math.random() * 3) : 1)) % count) + 1; }

let sheet: Promise<{ buffer: AudioBuffer; shift: number } | null> | null = null;
/** The sounds are fetched once for the whole visit. */
function loadSheet() {
  return sheet ??= (async () => {
    const answer = await fetch("/audio/chess/pieces.mp3");
    if (!answer.ok) throw new Error(String(answer.status));
    const buffer = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await answer.arrayBuffer()), mark = buffer.getChannelData(0).subarray(0, Math.round(0.095 * RATE)).findIndex((v) => Math.abs(v) > 0.3);
    return { buffer, shift: mark < 0 ? 0 : mark / buffer.sampleRate - MARK };
  })().catch(() => { sheet = null; return null; });
}
type Spot = { side: number };
/** What is waited for longest gives way last: the end, a promotion, a check, a capture, a move, and the small ones. */
const order = { end: 5, promotion: 4, check: 3, capture: 2, move: 1, small: 0 } as const;
type Rank = keyof typeof order;
let current: ChessSound | null = null;
/** The sound of the match that is open, for the settings. */
export const openChessSound = () => current;

/** Every sound of chess. Nothing is heard before the player has touched the page or while it is hidden. */
export function createChessSound() {
  let desk: ({ audio: AudioContext } & ReturnType<typeof wire>) | null = null, ready: { buffer: AudioBuffer; shift: number } | null = null, music: ReturnType<typeof createMusic> | null = null, lastTurn = 0;
  const playing: { stop: (ms: number) => void; rank: number; since: number }[] = [], turns = new Map<Piece, () => number>();
  void loadSheet().then((made) => { ready = made; });
  function follow() {
    if (!desk) return;
    const levels = laneLevels();
    for (const lane of LANES) desk.lanes[lane].level.gain.setTargetAtTime(levels[lane], desk.audio.currentTime, 0.03);
    music?.follow();
  }
  function seen() {
    if (!desk) return;
    if (document.hidden) { sound.hush(); music?.rest(); setTimeout(() => { if (document.hidden) void desk?.audio.suspend().catch(() => {}); }, 400); }
    else void desk.audio.resume().then(() => music?.follow()).catch(() => {});
  }
  /** Plays one variant, a hair higher or lower and louder or softer than the last time. */
  function play(name: Piece, rank: Rank, { side = 0, db = 0, rate = 1, lane = rank === "small" ? "small" : rank === "move" || rank === "capture" ? "pieces" : "special", delay = 0 }: Partial<Spot> & { db?: number; rate?: number; lane?: Lane; delay?: number } = {}) {
    if (!desk || !ready || desk.audio.state !== "running" || document.hidden) return;
    const { audio, lanes } = desk, count = VARIANTS[name];
    let next = turns.get(name);
    if (!next) turns.set(name, next = rounds(count));
    const [from, length] = PIECES[count > 1 ? `${name}${next()}` : name], at = audio.currentTime + delay, wood = rank === "move" || rank === "capture" || rank === "small";
    while (playing.length >= VOICES) playing.sort((a, b) => a.rank - b.rank || a.since - b.since)[0].stop(30);
    const source = new AudioBufferSourceNode(audio, { buffer: ready.buffer, playbackRate: rate * (wood ? 0.985 + Math.random() * 0.03 : 1) }), gain = new GainNode(audio, { gain: loud(LEVELS[name] + db + (wood ? Math.random() * 1.4 - 0.7 : 0)) }), pan = new StereoPannerNode(audio, { pan: Math.max(-1, Math.min(1, side)) * 0.22 });
    source.connect(gain).connect(pan).connect(lanes[lane].duck);
    const voice = { rank: order[rank], since: at, stop(ms: number) { const i = playing.indexOf(voice); if (i < 0) return; playing.splice(i, 1); const now = audio.currentTime; gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, ms / 4000); source.stop(now + ms / 1000 + 0.02); } };
    playing.push(voice);
    source.onended = () => { const i = playing.indexOf(voice); if (i >= 0) playing.splice(i, 1); pan.disconnect(); };
    source.start(at, from + ready.shift, length);
  }
  /** Music and rain step back a little while something has to be heard. */
  function duck(db: number, seconds: number) {
    if (!desk) return;
    const at = desk.audio.currentTime;
    for (const lane of ["music", "ambience"] as const) { const { gain } = desk.lanes[lane].duck; gain.cancelScheduledValues(at); gain.setTargetAtTime(loud(-db), at, 0.06); gain.setTargetAtTime(1, at + seconds, 0.35); }
  }
  /** What counts more makes what counts less fall silent, so that two of them never talk at once. */
  function above(rank: Rank) { for (const each of [...playing]) if (each.rank < order[rank] && each.rank >= order.check) each.stop(90); }

  const sound = {
    unlock() {
      try {
        if (!desk) {
          const audio = new AudioContext({ latencyHint: "interactive" });
          desk = { audio, ...wire(audio) };
          const levels = laneLevels();
          for (const lane of LANES) desk.lanes[lane].level.gain.value = levels[lane];
          music = createMusic(audio, { music: desk.lanes.music.duck, ambience: desk.lanes.ambience.duck });
          if (!ready) void loadSheet().then((made) => { ready = made; });
        }
        if (desk.audio.state !== "running" && !document.hidden) void desk.audio.resume().catch(() => {});
        music?.follow();
      } catch { /* Sound is optional on restricted devices. */ }
    },
    /** What an ordinary move sounds like. Black's ebony is a shade lower than White's boxwood. */
    land(kind: Kind, { side, white }: Spot & { white: boolean }) { play(`land_${kind}`, "move", { side, rate: white ? 1.01 : 0.985 }); },
    air(side: number) { play("air", "small", { side, lane: "pieces" }); },
    glide(side: number, ms: number) { play("glide", "small", { side, lane: "pieces", rate: Math.max(0.85, Math.min(1.25, 190 / ms)) }); },
    capture(kind: Kind, { side, major }: Spot & { major: boolean }) { if (major) { play("major", "capture", { side }); duck(2, 0.5); if (kind === "q") play("land_q", "move", { side, db: -7, delay: 0.05 }); } else play(`take_${kind}`, "capture", { side }); },
    castle(side: number) { play("castle", "move", { side }); },
    passing(side: number) { play("passing", "capture", { side }); },
    promotion(kind: "q" | "r" | "b" | "n", side: number) { above("promotion"); duck(3, 1); play(`promote_${kind}`, "promotion", { side: side * 0.5 }); },
    check(double: boolean, side: number) { above("check"); duck(3, 0.6); play(double ? "check_double" : "check", "check", { side: side * 0.4 }); },
    tip(side: number, quiet: boolean) { play("tip", "small", { side, lane: "special", db: quiet ? -3 : 0 }); },
    topple(side: number, quiet: boolean) { play("topple", "capture", { side, lane: "special", db: quiet ? -7 : 0 }); },
    win() { above("end"); duck(4, 3); play("win", "end"); },
    loss(quiet = false) { above("end"); duck(4, 2); play("loss", "end", { db: quiet ? -3 : 0 }); },
    draw() { above("end"); duck(4, 2); play("draw", "end"); },
    resign() { above("end"); duck(3, 1.4); play("resign", "end"); },
    timeout() { above("end"); duck(4, 1); play("timeout", "end"); },
    select(kind: Kind) { play("select", "small", { rate: "rk".includes(kind) ? 0.9 : "pb".includes(kind) ? 1.08 : 1 }); },
    deselect() { play("deselect", "small"); },
    undo() { play("undo", "small"); },
    home(side: number) { play("deselect", "small", { side, db: 3 }); },
    /** It is the player's turn. Said once, however often the page hears of it. */
    turn() { const now = performance.now(); if (!chessSettings().turn || now - lastTurn < 600) return; lastTurn = now; play("turn", "small"); },
    /** One of the last seconds, from a small clock on the shelf. */
    tick(left: number) { if (chessSettings().clock) play("tick", "small", { db: left <= 5 ? 2.5 : 0 }); },
    /** Lets everything that is still heard fade away, except for the music. */
    hush(ms = 90) { for (const each of [...playing]) each.stop(ms); },
    /** Where an administrator can measure what leaves. */
    meter() { if (!desk) return null; const meter = new AnalyserNode(desk.audio, { fftSize: 2048 }); desk.end.connect(meter); return meter; },
    get voices() { return playing.length; },
    /** Listens to the page and the settings for as long as the match is open. */
    open() {
      const stops = [onChessSettings(follow), onVolume(follow)], events = ["pointerdown", "pointerup", "keydown"] as const;
      current = sound;
      for (const event of events) window.addEventListener(event, sound.unlock);
      document.addEventListener("visibilitychange", seen);
      // A page that has been touched before, as on the way here from the waiting room, may sound at once.
      if (navigator.userActivation?.hasBeenActive) sound.unlock();
      return () => {
        for (const stop of stops) stop();
        for (const event of events) window.removeEventListener(event, sound.unlock);
        document.removeEventListener("visibilitychange", seen);
        if (current === sound) current = null;
        sound.hush(30); music?.dispose(); music = null;
        const audio = desk?.audio; desk = null;
        if (audio) setTimeout(() => void audio.close().catch(() => {}), 120);
      };
    },
  };
  return sound;
}
export type ChessSound = ReturnType<typeof createChessSound>;
