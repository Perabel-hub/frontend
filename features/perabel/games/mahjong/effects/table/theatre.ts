import * as THREE from "three";
import { createBrush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import { col, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { meter } from "@/features/perabel/games/mahjong/effects/engine/meter";
import { createSparks } from "@/features/perabel/games/mahjong/effects/engine/sparks";
import { createTiles } from "@/features/perabel/games/mahjong/effects/engine/tiles";
import { CALLS } from "@/features/perabel/games/mahjong/effects/table/calls";
import { changes, type MahjongCue, type TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { carry, handOf, lint } from "@/features/perabel/games/mahjong/effects/table/hand-work";
import { aura, dora, riichi, stick } from "@/features/perabel/games/mahjong/effects/table/riichi";
import { begin, draw, ready, still, turnTo } from "@/features/perabel/games/mahjong/effects/table/round";
import { FELT, spot, type TableKit, type TableShow } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import { drawn, ron, tsumo } from "@/features/perabel/games/mahjong/effects/table/wins";
import { createFurniture } from "@/features/perabel/games/mahjong/table/furniture";
import { wallHead, wallSpot } from "@/features/perabel/games/mahjong/table/wall";
import type { Play, Theatre } from "@/features/perabel/games/table-game/theatre";
import { createLighting } from "@/features/perabel/games/yacht/effects/core/lighting-controller";
import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";
import { createSheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import { createStrips } from "@/features/perabel/games/yacht/effects/core/strips";
import { createWarp } from "@/features/perabel/games/yacht/effects/core/warp";
import { createLevel } from "@/features/perabel/games/yacht/effects/presets/quality";
import { distortion } from "@/features/perabel/games/yacht/effects/shaders/distortion";
export { forge } from "@/features/perabel/games/mahjong/table/tile-forge";
import { BEATS, DEAL_DORA, DORA_LATE } from "@/features/perabel/games/mahjong/timeline";
import { clock } from "@/features/perabel/shared/effects/clock";

type Running = TableShow & { from: number };
/** A tile that was thrown and has not touched the cloth yet. */
type Thrown = { id: string; seat: number; drawn: boolean; from: number; landed: boolean };

/** All shows of a hand on the table. They follow the state of the game and never hold it up; whatever is newer ends what is older. */
export function openTheatre(theatre: Theatre): Play {
  const { stage, whole } = theatre, calm = stage.reducedMotion, level = createLevel(stage.graphics, stage.compact), layer = new THREE.Group(); whole.add(layer);
  const sparks = createSparks(layer, level.rich ? 1800 : 700, { floor: FELT }), strips = createStrips(layer, 2600), sheets = createSheets(layer, 90), brush = createBrush(layer, level.rich ? 300 : 190), tiles = createTiles(layer, stage.compact), light = createLighting(layer, level.rich, stage.mood), warp = createWarp(calm);
  const furniture = createFurniture(stage, whole), wallCue = ({ round, dealer, left, indicators }: MahjongCue) => ({ round, dealer, left, indicators: indicators.length }); let dealt = 1, risen = 1;
  // The renderer is only known while something is drawn.
  let renderer: THREE.WebGLRenderer | null = null; const probe = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); probe.frustumCulled = false; probe.onBeforeRender = (by) => { renderer = by; }; layer.add(probe);
  layer.traverse((one) => { one.userData.unlit = one.userData.moves = true; });
  if (level.post) stage.bend(distortion, warp.uniforms);
  let told = "", cue: MahjongCue | null = null, shows: Running[] = [], before = 0, blow = 0, blown = 0, frozen = 0, flying = 0, warm = 3, thrown: Thrown[] = [], dim: { much: number; at?: THREE.Vector3; wide: number; tone: string } | null = null;
  const moved = new Map<string, { off: THREE.Vector3; turn: THREE.Quaternion; size: number }>(), held = new Set<string>(), eye = v3(), none = new THREE.Quaternion(), view = { x: 0, y: 0, z: 0, scale: 1 };
  const kit: TableKit = {
    theatre, sparks, strips, sheets, brush, tiles, facing: new THREE.Quaternion(), time: 0, rich: level.rich, cue: () => cue!,
    much: (full) => Math.max(1, Math.round(level.much(full, Math.max(1, full * 0.4)) * (meter.forced === "low" ? 0.24 : meter.forced === "medium" ? 0.5 : 1))),
    wave: (at, radius, strength) => warp.wave(at, radius, strength * 0.5), pull: (at, radius, strength) => warp.pull(at, radius, strength), split: (strength) => warp.split(strength),
    hit(strength) { blow = strength; blown = kit.time; }, stop(seconds) { frozen = seconds; },
    dark(much, at, wide = 3, tone = "#000") { if (much > (dim?.much ?? 0)) dim = { much, at, wide, tone }; },
    lamp(at, tone, strength) { if (strength > light.main.intensity) light.shine(0, at, col(tone), strength); },
    move(id, off, turn = none, size = 1) { const last = moved.get(id); if (last) { last.off.add(off); if (turn !== none) last.turn = turn; last.size *= size; } else moved.set(id, { off: off.clone(), turn, size }); },
    carry(id, at, turn = none, size = 1) { const here = theatre.lies(id); if (here) moved.set(id, { off: at.clone().sub(here.at), turn, size }); },
    wall(rinshan) { const from = wallHead(wallCue(cue!), rinshan), { x, y, z } = wallSpot(from); return { seat: from.seat, at: spot(from.seat, x, z, y) }; },
    deal(now, up) { dealt = now; risen = up; },
    flies: (tile) => thrown.some(({ id, landed }) => !landed && id === `tile-${tile}`) || shows.some(({ kind, from }) => kind === "big" && clock.now() - from < BEATS.riichi.land * 1000),
    now: (id) => { const here = theatre.lies(id), held = moved.get(id); return here ? here.at.clone().add(held?.off ?? v3()) : v3(); },
    place: (id, or) => { const here = theatre.lies(id); return here ? here.at.clone() : or.clone(); },
    goal: (id, or) => (theatre.lies(id)?.goal ?? or).clone(),
  };
  function play(made: TableShow, from = clock.now()) {
    if (made.kind) shows = shows.filter((one) => { if (one.kind !== made.kind && !(made.kind === "big" && one.kind === "call")) return true; one.end?.(); return false; });
    shows.push({ ...made, from });
  }
  const stopAll = () => { for (const one of shows) one.end?.(); shows = []; thrown = []; };
  function tell(event: TableEvent, last: MahjongCue) {
    if (event.type === "round") { stopAll(); sparks.clear(); play(begin(kit, event)); play(dora(kit, { index: 0, late: DEAL_DORA })); }
    else if (event.type === "discard") thrown.push({ id: `tile-${event.tile}`, seat: event.seat, drawn: event.drawn, from: clock.now(), landed: false });
    else if (event.type === "riichi") play(riichi(kit, event));
    else if (event.type === "call") play(CALLS[event.call](kit, event));
    else if (event.type === "stick") play(stick(kit, event));
    else if (event.type === "dora") play(dora(kit, { index: event.index, late: DORA_LATE }));
    else if (event.type === "draw") play(draw(kit, event));
    else if (event.type === "turn") play(turnTo(kit, { seat: event.seat, from: last.turn }));
    else if (event.type === "tenpai" || event.type === "furiten") play(ready(kit, { furiten: event.type === "furiten" || event.furiten }));
    else if (event.type === "end") { thrown = []; play((event.end.kind === "ron" ? ron : event.end.kind === "tsumo" ? tsumo : drawn)(kit, event.end)); }
  }
  /** A tile on its way from a hand to the river. */
  function fly(now: number) {
    for (const one of thrown) {
      const t = (now - one.from) / 1000, land = one.drawn ? BEATS.drawnDiscard : BEATS.discard; if (!theatre.lies(one.id)) { one.from = -1e9; continue; }
      // One that was just drawn is at the right end of the hand, and is thrown a little lower.
      carry(kit, one.id, t, handOf(one.seat, one.drawn ? 2.9 : 0.4), one.seat, { land, high: one.drawn ? 0.3 : 0.5, lean: 1.3, twist: one.drawn ? 0.5 : 0.28, hard: one.drawn ? 0.55 : 0.8 });
      if (t >= land && !one.landed) { one.landed = true; kit.hit(one.drawn ? 0.005 : 0.01); lint(kit, kit.goal(one.id, v3()), one.drawn ? 0.5 : 0.85); }
    }
    thrown = thrown.filter(({ from }) => now - from < 1000);
  }
  return {
    view,
    update(next, first) {
      const fresh = next as MahjongCue | undefined; if (!fresh) return;
      const last = cue; cue = fresh;
      // A hand that is joined in the middle, or after the connection was lost, starts quietly.
      if (!first && last && !calm) for (const event of changes(last, fresh)) tell(event, last);
      // The end of a hand is over as soon as the large picture takes its place.
      if (last?.end && !fresh.end) { const end = shows.filter(({ kind }) => kind === "big"); for (const one of end) one.end?.(); shows = shows.filter((one) => !end.includes(one)); }
      stage.invalidate();
    },
    step(now) {
      const gap = before ? now - before : 0, seconds = Math.min(0.05, gap / 1000), shown = stage.camera(); before = now;
      // A blow holds back what flies, and nothing else.
      const rest = Math.min(frozen, seconds); frozen -= rest; flying += seconds - rest; kit.time += seconds;
      kit.facing.copy(shown.quaternion); eye.copy(shown.position); whole.worldToLocal(eye);
      sparks.step(flying); sheets.begin(kit.time); strips.begin(eye, kit.time); brush.begin(kit.time); tiles.begin(kit.time); light.begin(); warp.begin(shown, whole, kit.time); dim = null; moved.clear(); dealt = risen = 1;
      let busy = warm > 0;
      if (warm > 0) { warm--; brush.draw("立直", "red", { at: v3(0, -5, 0), high: 0.01 }); tiles.draw(null, { at: v3(0, -5, 0), turn: none, size: 0.01 }); for (const more of [{}, { over: true }, { dark: true }, { dark: true, over: true }]) sheets.draw("glow", v3(0, -5, 0), { size: 0.001, color: col("#fff"), ...more }); strips.draw([v3(0, -5, 0), v3(0, -5.01, 0)], { look: "line", color: col("#fff"), width: 0.001 }); stage.invalidate(); }
      if (cue && told !== cue.words.chi) { told = cue.words.chi; brush.later(["立直", ...Object.values(cue.words)]); }
      if (cue) {
        if (still(kit, kit.time) && !calm) busy = true;
        cue.seats.forEach((seat, at) => { if (!seat.riichi || cue!.over) return; aura(kit, at, calm ? 0 : kit.time, level.rich && !calm); if (level.rich && !calm) busy = true; });
      }
      if (shows.length || thrown.length) { level.note(gap); busy = true; }
      for (const one of shows) { const t = (now - one.from) / 1000; if (t >= one.length) { one.end?.(); one.length = -1; } else if (t >= 0) one.draw(t); }
      shows = shows.filter(({ length }) => length > 0); fly(now);
      if (dim) { const { much, at, wide, tone } = dim as { much: number; at?: THREE.Vector3; wide: number; tone: string }, size = 60, soft = Math.min(0.5, wide / size * 1.3); sheets.draw("room", at ? { x: at.x, y: 0.06, z: at.z } : v3(0, 0.06, 0), { size, color: col(tone), alpha: much, dark: true, over: true, more: at ? [0, 0, soft] : [-1, -1, 0.1] }); light.dim(much * 0.55); }
      if (cue) furniture.lay(wallCue(cue), dealt, risen);
      for (const [id, pose] of moved) { theatre.hold(id, pose); held.add(id); }
      for (const id of held) if (!moved.has(id)) { theatre.hold(id, null); held.delete(id); }
      const since = kit.time - blown, left = calm ? 0 : blow * Math.exp(-since * 8);
      if (left > 0.0008) { view.x = simplex(since * 21, 0.5, 1) * left; view.z = simplex(1.7, since * 21, 7) * left; view.scale = 1 + left * 0.05; busy = true; } else { view.x = view.z = 0; view.scale = 1; }
      sheets.end(); strips.end(); brush.end(); tiles.end(); light.end(); sparks.step(flying);
      if (meter.wanted) meter.take("table", { particles: sparks.alive, bodies: tiles.count, renderer });
      return busy || sparks.mesh.visible;
    },
    dispose() { stopAll(); furniture.dispose(); for (const each of [sparks, strips, sheets, brush, tiles, light, probe.geometry, probe.material]) each.dispose(); meter.take("table", null); layer.removeFromParent(); },
  };
}
