import * as THREE from "three";
import { paintAtlas } from "@/features/perabel/games/skullking/effects/core/atlas";
import { BEND, createBend } from "@/features/perabel/games/skullking/effects/core/bend";
import { createDebris } from "@/features/perabel/games/skullking/effects/core/debris";
import { stopped } from "@/features/perabel/games/skullking/effects/core/ease";
import { createFields } from "@/features/perabel/games/skullking/effects/core/fields";
import { createFrames } from "@/features/perabel/games/skullking/effects/core/frames";
import type { Coming, Kit, Show } from "@/features/perabel/games/skullking/effects/core/kit";
import { BUDGET, createLevel } from "@/features/perabel/games/skullking/effects/core/level";
import { createParticles } from "@/features/perabel/games/skullking/effects/core/particles";
import { createStrips } from "@/features/perabel/games/skullking/effects/core/strips";
import { createModels } from "@/features/perabel/games/skullking/effects/models/models";
import { meter } from "@/features/perabel/games/skullking/effects/meter";
import type { SkullCue } from "@/features/perabel/games/skullking/effects/scenes";
import { entries } from "@/features/perabel/games/skullking/effects/shows/entries";
import { fights } from "@/features/perabel/games/skullking/effects/shows/fights";
import { createLasting } from "@/features/perabel/games/skullking/effects/shows/lasting";
import { scenes } from "@/features/perabel/games/skullking/effects/shows/table-shows";
import type { Entry } from "@/features/perabel/games/skullking/effects/timings";
import type { Arrival, Fight, Play, Theatre } from "@/features/perabel/games/table-game/theatre";
import { clock } from "@/features/perabel/shared/effects/clock";

/** How quickly a show that was interrupted is gone. */
const CUT_MS = 220;
type Run = { show: Show; start: number; done: number; cut: number | null };

/** All shows of Skull King on one table. What they are made of is made once and used again. */
export function openTheatre(theatre: Theatre): Play {
  const { stage, whole } = theatre, still = stage.reducedMotion, level = createLevel(stage.graphics, stage.compact), strong = level.tier === "high" || level.tier === "ultra";
  const budget = BUDGET[strong ? "ultra" : level.tier], particles = createParticles(whole, budget.most), debris = createDebris(whole, budget.bodies, strong), strips = createStrips(whole, strong ? 5200 : 2600), fields = createFields(whole), models = createModels(whole, strong), bend = createBend();
  // Without a last pass nothing shines beyond its edges, and the alpha of the page itself may not go above 1.
  if (level.post) stage.bend(BEND, bend.uniforms); else particles.uniforms.glowing.value = strips.glowing.value = fields.glowing.value = 0;
  const lamps = Array.from({ length: strong ? 2 : 1 }, () => { const lamp = new THREE.PointLight(0xffffff, 0, 12, 1.5); whole.add(lamp); return lamp; });
  const runs = new Set<Run>(), seen = new Set<string>(), jolts: { start: number; ms: number; much: number; x: number; z: number; seed: number }[] = [], view = { x: 0, y: 0, z: 0, scale: 1 };
  let now = 0, before = 0, dim = 0, fade = 1, frozen = 0, renderer: THREE.WebGLRenderer | null = null, target: THREE.WebGLRenderTarget | null = null, atlas: THREE.WebGLRenderTarget | null = null, warm = 0, id = "", closed = false;
  const opened = stage.wait();

  const kit: Kit = {
    level, still, whole, models, debris, bend, time: 0, eye: new THREE.Vector3(), facing: new THREE.Quaternion(),
    strips: { draw: (points, strip, count) => strips.draw(points, fade < 1 ? { ...strip, alpha: (strip.alpha ?? 1) * fade } : strip, count) },
    fields: { draw: (look, at, field) => fields.draw(look, at, fade < 1 ? { ...field, alpha: (field.alpha ?? 1) * fade } : field) },
    send: (look, at, more) => particles.send({ look, at, ...more }),
    play(show, wait = 0) {
      if (show.key) for (const run of runs) if (run.show.key === show.key) cut(run);
      const run: Run = { show, start: now + wait, done: 0, cut: null };
      show.cues?.sort((a, b) => a[0] - b[0]);
      runs.add(run);
      stage.invalidate();
      return () => cut(run);
    },
    lamp(at, color, strength, which = 0) {
      const lamp = lamps[which] ?? lamps[0], much = strength * fade;
      if (much * 1 < lamp.intensity) return;
      lamp.position.set(at.x, at.y, at.z); lamp.color.copy(color); lamp.intensity = much;
    },
    dim(much) { dim = Math.max(dim, much * fade); },
    shake(much, ms, way) { if (!still) jolts.push({ start: now, ms, much, x: way?.x ?? 0, z: way?.z ?? 0, seed: jolts.length * 2.4 + now % 7 }); },
    freeze(ms) { frozen = Math.max(frozen, now + ms); },
  };
  function cut(run: Run) { if (run.cut === null && runs.has(run)) { run.cut = now; if (now < run.start) { runs.delete(run); run.show.end?.(); } } }
  const lasting = createLasting(kit, theatre);

  /** The picture that holds the renderer: it is only known while something is drawn. */
  const probe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, -40, 0, 0, -40, 0, 0, -40, 0], 3)), new THREE.MeshBasicMaterial());
  probe.frustumCulled = false;
  probe.userData.unlit = probe.userData.moves = true;
  (probe.material as THREE.Material).userData.own = true;
  probe.onBeforeRender = (by) => { renderer = by; target = by.getRenderTarget(); };
  whole.add(probe);
  function show(visible: boolean) { for (const mesh of [...particles.meshes, ...strips.meshes, ...fields.meshes, ...debris.meshes]) mesh.visible = visible; if (visible) models.warm(); }
  /** Everything is painted and prepared before the table is shown, so that no show makes the game wait. */
  function prepare() {
    if (!warm && renderer) {
      warm = 1;
      const by = renderer;
      atlas = paintAtlas(by, !strong);
      particles.uniforms.atlas.value = atlas.texture;
      fields.warm();
      show(true);
      const back = by.getRenderTarget();
      by.setRenderTarget(target);
      const done = by.compileAsync(whole, stage.camera(), whole.parent as THREE.Scene);
      by.setRenderTarget(back);
      show(false);
      done.catch(() => {}).finally(() => { if (closed) return; warm = 2; stage.invalidate(); });
    } else if (warm === 2) { warm = 3; show(true); stage.invalidate(); } else if (warm === 3) { warm = 4; show(false); probe.removeFromParent(); opened(); }
  }

  return {
    view,
    update(next, first) {
      const cue = (next ?? null) as SkullCue | null;
      if (!cue) return;
      // No picture is drawn while nothing moves, so the time of the last one may be long ago.
      now = clock.now();
      if (cue.id !== id) { id = cue.id; seen.clear(); }
      for (const scene of cue.scenes) {
        if (seen.has(scene.id)) continue;
        seen.add(scene.id);
        if (!still && (!first || scene.fresh)) scenes(kit, scene);
      }
      if (cue.skip) for (const run of runs) if (run.show.key === "final") cut(run);
      lasting.update(cue, first);
      stage.invalidate();
    },
    arrive({ thing, holder, from, at, turn, start }) {
      const card = Number(thing.id.split("-")[1]), coming: Coming = { card: holder, from, at, turn, w: thing.w, d: thing.d, size: thing.w / 1.3, seed: card * 7.13 + 1, rock: (pose) => theatre.hold(thing.id, pose) }, { land, stop, pose, show: made } = entries(kit, thing.entry as Entry, card, coming);
      const place = { at: new THREE.Vector3().copy(at), turn: new THREE.Quaternion().copy(turn), size: 1 };
      let state: ReturnType<Arrival["step"]> = "way";
      now = start;
      const end = kit.play({ ...made, stop, key: `card-${card}` });
      return {
        get lies() { return state !== "way"; },
        step(moment) {
          if (state === "land") state = "after";
          if (state === "after") { if (holder.position.distanceToSquared(at) > 0.16) { end(); state = "over"; } else if (moment - start > made.length + (stop?.[1] ?? 0)) state = "over"; return state; }
          const raw = Math.max(0, moment - start);
          place.at.copy(at); place.turn.copy(turn); place.size = 1;
          if (raw < land) pose(Math.min(land, stopped(raw, stop)), place); else state = "land";
          holder.position.copy(place.at); holder.quaternion.copy(place.turn); holder.scale.setScalar(Math.max(0.001, place.size));
          return state;
        },
        dispose() { if (state !== "over") end(); },
      };
    },
    fight(strike, by, prey, start, land): Fight | null {
      const frames = createFrames([by, ...prey]), made = fights(kit, strike.look, { by, prey, frames, land, card: Number(strike.id.split("/").at(-1)) || 0 });
      if (!made) { frames.dispose(); return null; }
      const end = kit.play(made.show, start - now);
      return { step(moment) { const raw = moment - start; made.move(Math.max(0, stopped(raw, made.show.stop)), raw < 0); return raw < made.length; }, involves: frames.involves, dispose() { if (now - start < made.length) end(); frames.dispose(); } };
    },
    step(moment) {
      const gap = before ? moment - before : 0, seconds = Math.min(0.05, Math.max(0, gap) / 1000);
      before = now = moment;
      if (warm < 4) { prepare(); return warm < 4 && warm !== 1; }
      const camera = stage.camera();
      kit.time += still ? 0 : seconds;
      kit.facing.copy(camera.quaternion);
      kit.eye.copy(camera.position); whole.worldToLocal(kit.eye);
      for (const lamp of lamps) lamp.intensity = 0;
      dim = 0;
      fields.begin(kit.time); strips.begin(kit.eye, kit.time); models.begin(kit.time); bend.begin(camera, whole, kit.time);
      for (const run of runs) {
        const raw = now - run.start;
        if (raw < 0) continue;
        const t = stopped(raw, run.show.stop);
        fade = run.cut === null ? 1 : 1 - (now - run.cut) / CUT_MS;
        if (fade <= 0 || t >= run.show.length) { runs.delete(run); run.show.end?.(); continue; }
        // What a tab in the background has missed is not thrown up all at once when somebody comes back.
        while (run.cut === null && run.show.cues && run.done < run.show.cues.length && run.show.cues[run.done][0] <= t) { const [at, go] = run.show.cues[run.done++]; if (t - at < 250) go(); }
        run.show.draw?.(t);
      }
      fade = 1;
      if (lasting.draw()) dim = Math.max(dim, 0);
      const flow = now < frozen ? seconds * 0.06 : seconds, flash = lamps[0];
      particles.uniforms.lampTone.value.copy(flash.color).multiplyScalar(Math.min(3, flash.intensity / 26));
      particles.uniforms.lampAt.value.set(0, 0.4, 0);
      const flying = particles.step(flow), falling = debris.step(flow);
      view.x = view.y = view.z = 0;
      for (let i = jolts.length - 1; i >= 0; i--) {
        const { start, ms, much, x, z, seed } = jolts[i], u = (now - start) / ms;
        if (u >= 1) { jolts.splice(i, 1); continue; }
        // It gives way at once where it was hit, and then shivers in all directions.
        const left = (1 - u) ** 2.4, beat = (now - start) / 1000;
        view.y -= much * left * Math.cos(beat * 62) * 0.9; view.x += much * left * (Math.sin(beat * 47 + seed) * 0.55 + x * Math.cos(beat * 30)); view.z += much * left * (Math.sin(beat * 53 + seed * 2) * 0.45 + z * Math.cos(beat * 30));
      }
      stage.mood.dim = dim;
      fields.end(); strips.end(); models.end();
      const busy = runs.size > 0 || flying || falling || jolts.length > 0;
      if (busy && gap) level.note(gap);
      if (meter.wanted) meter.take({ tier: level.tier, particles: flying ? particles.count : 0, bodies: falling ? debris.count : 0, shows: runs.size, renderer });
      return busy || lasting.busy;
    },
    dispose() {
      closed = true;
      if (warm < 4) opened();
      stage.mood.dim = 0;
      runs.clear();
      for (const each of [particles, debris, strips, fields, models]) each.dispose();
      for (const lamp of lamps) { lamp.removeFromParent(); lamp.dispose(); }
      atlas?.dispose();
      probe.geometry.dispose(); (probe.material as THREE.Material).dispose(); probe.removeFromParent();
      meter.take(null);
    },
  };
}
