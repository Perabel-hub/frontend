import * as THREE from "three";
import { createSpring } from "@/features/perabel/shared/effects/spring";

const WAVES = 3;
/** What happens to the whole picture for a moment: waves that bend it, colours that part, light at its edges and a push to the camera. `createPost` draws it, the scene moves the camera by `push`. */
export function createScreen(still: boolean) {
  const waves = Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, 0)), going = Array.from({ length: WAVES }, () => ({ t: Infinity, strength: 0, wait: 0 }));
  const uniforms = { waves: { value: waves }, split: { value: 0 }, energy: { value: new THREE.Vector4(1, 1, 1, 0) } };
  const x = createSpring(520, 17), y = createSpring(620, 19), roll = createSpring(420, 15), tone = new THREE.Color();
  let next = 0, heat = 0, wanted = 0, pulse = 0, clock = 0;
  return {
    uniforms,
    /** How far the camera is pushed, in cells, and how far it leans. */
    push: { get x() { return x.at; }, get y() { return y.at; }, get roll() { return roll.at; } },
    /** A wave runs out from a place on the picture, given from 0 to 1. */
    wave(at: { x: number; y: number }, strength: number, wait = 0) {
      if (still) return;
      const each = next++ % WAVES;
      waves[each].set(at.x, at.y, 0, 0);
      going[each] = { t: 0, strength, wait };
    },
    split(strength: number) { if (!still) uniforms.split.value = Math.max(uniforms.split.value, strength); },
    impulse(down: number, side = 0) { if (still) return; y.hit(-down); x.hit(side); roll.hit(side * .012); },
    /** Light at the edges, which grows with a series of clears and beats with each of them. */
    warm(color: string, much: number) {
      if (much > wanted || (much && much === wanted)) pulse = 1;
      wanted = much;
      if (much) { tone.set(color); uniforms.energy.value.set(tone.r, tone.g, tone.b, uniforms.energy.value.w); }
    },
    step(seconds: number) {
      let moving = [x, y, roll].map(spring => spring.step(seconds)).some(Boolean);
      going.forEach((each, i) => {
        if (each.wait > 0) { each.wait -= seconds; moving = true; return; }
        if (each.t === Infinity) return;
        each.t += seconds;
        const u = each.t / .62;
        waves[i].z = .95 * (1 - (1 - Math.min(1, u)) ** 2.4);
        waves[i].w = u < 1 ? each.strength * (1 - u) ** 1.6 : 0;
        if (u >= 1) each.t = Infinity;
        moving = true;
      });
      if (uniforms.split.value) { uniforms.split.value *= Math.exp(-seconds * 8); if (uniforms.split.value < .02) uniforms.split.value = 0; moving = true; }
      heat += (wanted - heat) * (1 - Math.exp(-seconds * (wanted > heat ? 9 : 2.6)));
      if (Math.abs(wanted - heat) < .004) heat = wanted;
      pulse *= Math.exp(-seconds * 4.5);
      clock = heat ? clock + seconds : 0;
      uniforms.energy.value.w = heat * (.72 + .16 * Math.sin(clock * 5.2) + pulse * .4);
      return moving || heat > 0;
    },
    clear() { wanted = heat = pulse = 0; uniforms.energy.value.w = uniforms.split.value = 0; for (const each of going) each.t = Infinity; for (const wave of waves) wave.w = 0; for (const spring of [x, y, roll]) spring.set(0); },
  };
}
export type Screen = ReturnType<typeof createScreen>;
