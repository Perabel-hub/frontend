import * as THREE from "three";

export const WAVES = 4;
export type Wave = {
  /** Where it starts. With `way` it is a straight front that runs in this direction from there. */
  from: readonly [number, number, number]; way?: readonly [number, number, number];
  /** How fast it runs, how thick its front is, and how long what it has passed still answers, all in units of the world. */
  pace: number; wide: number; tail?: number;
  much: number; tone?: number;
  /** How many seconds it lasts, and how long it waits. */
  life: number; wait?: number;
};
/** For the shaders of a place: `waveAt(i, p)` is how strongly one wave is felt there, `waveLight(p)` the light of all of them, `wavePush(p)` how they push things, and `waveSum(p)` their strength. */
export const waveCode = /* glsl */ `
uniform float waveTail[${WAVES}]; uniform vec4 waveFrom[${WAVES}], waveWay[${WAVES}], waveTone[${WAVES}];
float waveAt(int i, vec3 p) {
  if (waveTone[i].w <= 0.0) return 0.0;
  vec3 d = p - waveFrom[i].xyz; float far = waveWay[i].w > 0.0 ? dot(d, waveWay[i].xyz) : length(d), front = far - waveFrom[i].w, wide = abs(waveWay[i].w);
  return waveTone[i].w * (front > 0.0 ? exp(-front * front / (wide * wide) * 4.0) : exp(front / (wide * waveTail[i])));
}
vec3 waveLight(vec3 p) { vec3 sum = vec3(0.0); for (int i = 0; i < ${WAVES}; i++) sum += waveTone[i].rgb * waveAt(i, p); return sum; }
float waveSum(vec3 p) { float sum = 0.0; for (int i = 0; i < ${WAVES}; i++) sum += waveAt(i, p); return sum; }
vec3 wavePush(vec3 p) { vec3 sum = vec3(0.0); for (int i = 0; i < ${WAVES}; i++) { float much = waveAt(i, p); if (much > 0.001) sum += (waveWay[i].w > 0.0 ? waveWay[i].xyz : normalize(p - waveFrom[i].xyz + 1e-4)) * much; } return sum; }`;

/** Fronts of light or wind that run through a place. Every shader that wants to feel them gets the same few numbers, so that they cost nothing however much they touch. */
export function createWaves() {
  const from = Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, 0)), way = Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, -1)), tone = Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, 0));
  const tail = new Float32Array(WAVES).fill(1), going = Array.from({ length: WAVES }, () => ({ t: Infinity, life: 1, pace: 0, much: 0 })), color = new THREE.Color();
  return {
    uniforms: { waveFrom: { value: from }, waveWay: { value: way }, waveTone: { value: tone }, waveTail: { value: tail } },
    send({ from: start, way: to, pace, wide, tail: long = 1, much, tone: hex = 0xffffff, life, wait = 0 }: Wave) {
      // The one that is nearest to its end makes room.
      let at = 0;
      for (let i = 1; i < WAVES; i++) if (going[i].t / going[i].life > going[at].t / going[at].life) at = i;
      color.set(hex);
      from[at].set(...start, 0);
      if (to) way[at].set(...to, wide); else way[at].set(0, 0, 0, -wide);
      tone[at].set(color.r, color.g, color.b, 0);
      tail[at] = long;
      Object.assign(going[at], { t: -wait, life, pace, much });
    },
    /** Returns whether one of them still runs. */
    step(seconds: number) {
      let moving = false;
      for (let i = 0; i < WAVES; i++) {
        const one = going[i];
        if (one.t === Infinity) continue;
        one.t += seconds;
        moving = true;
        if (one.t < 0) continue;
        const u = one.t / one.life;
        from[i].w = one.pace * one.t;
        tone[i].w = u < 1 ? one.much * Math.min(1, u * 12) * (1 - u) ** 1.3 : 0;
        if (u >= 1) one.t = Infinity;
      }
      return moving;
    },
    clear() { for (let i = 0; i < WAVES; i++) { going[i].t = Infinity; tone[i].w = 0; } },
  };
}
export type Waves = ReturnType<typeof createWaves>;
