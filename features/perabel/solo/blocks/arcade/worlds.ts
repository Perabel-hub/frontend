import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { group, put, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>";
/** Noise that grows still where its grains become smaller than a dot of the picture, so that far planets do not flicker. */
const calm = /* glsl */ `float calm(vec3 p) { vec3 d = fwidth(p); return mix(0.5, fbm3(p), 1.0 - smoothstep(0.35, 1.1, max(d.x, max(d.y, d.z)))); }
float ridged(vec3 p) { float sum = 0.0, part = 0.55, before = 1.0; for (int i = 0; i < 5; i++) { float n = 1.0 - abs(noise3(p) * 2.0 - 1.0); n *= n; sum += n * part * before; before = clamp(n * 1.6, 0.0, 1.0); p = p * 2.07 + 5.3; part *= 0.5; } return sum; }`;

type Ring = { from: number; to: number; seed: number; tone: string; gap: number };
type World = {
  at: Place3; r: number; tilt: readonly [number, number]; spin: number;
  /** Sets `color` and may turn `n`, for the place `w` on a ball with the radius 1. `high` are metres of ground. */
  ground: string;
  /** The colour of its air, and how thick it is. */
  air: string; thick: number;
  /** How much cloud stands over `w`; the clouds go round on a shell of their own. */
  clouds?: string; cloudTone?: string;
  ring?: Ring;
};

/** Planets and moons of space. Each turns on its own axis, has a day and a night, air that reddens where the two meet, clouds on a shell of their own, and rings and a planet that throw their shade on each other. */
export function createWorlds(space: THREE.Object3D, sun: { value: THREE.Vector3 }, time: { value: number }, detailed: boolean, craters: string, echo: { value: THREE.Vector4 }) {
  const turning: { it: THREE.Object3D; pace: number }[] = [];
  const vertexShader = "varying vec3 way, up, there; void main() { way = position; up = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); there = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";
  const ringOf = ({ from, to, seed, gap }: Ring) => /* glsl */ `float ringAt(float r) {
      float k = (r - ${from.toFixed(2)}) / ${(to - from).toFixed(2)}; if (k < 0.0 || k > 1.0) return 0.0;
      float wide = noise3(vec3(k * 7.0, ${seed}.0, 1.0)), band = noise3(vec3(k * 31.0, ${seed}.0, 4.0)), thread = noise3(vec3(k * 140.0, ${seed}.0, 8.0));
      return clamp((wide * 0.75 + band * 0.45 + (thread - 0.5) * 0.35 - 0.16) * 1.25, 0.0, 1.0) * smoothstep(0.0, 0.07, k) * (1.0 - smoothstep(0.95, 1.0, k)) * (0.05 + 0.95 * smoothstep(0.008, 0.02, abs(k - ${gap.toFixed(2)}))) * (0.25 + 0.75 * smoothstep(0.003, 0.008, abs(k - ${(gap * .55 + .4).toFixed(2)})));
    }`;
  const made = ({ at, r, tilt, spin, ground, air, thick, clouds, cloudTone = "vec3(1.0)", ring }: World) => {
    const it = group(space, at), axis = new THREE.Vector3(0, 1, 0);
    it.rotation.set(tilt[0], 0, tilt[1]);
    axis.applyEuler(it.rotation);
    const uniforms = { sun, time, echo, axis: { value: axis }, middle: { value: new THREE.Vector3(...at) } }, head = `uniform vec3 sun, axis, middle; uniform vec4 echo; uniform float time; varying vec3 way, up, there; ${noise} ${calm} ${craters} ${ring ? ringOf(ring) : ""}
      /** How much of the sun comes through the rings. */
      float shaded(vec3 p) { ${ring ? `float along = dot(sun, axis), on = dot(middle - p, axis) / (abs(along) < 0.02 ? 0.02 : along); return on > 0.0 ? 1.0 - 0.72 * ringAt(length(p + sun * on - middle) / ${r.toFixed(1)}) : 1.0;` : "return 1.0;"} }
      vec3 dusk(float day) { return mix(vec3(1.0, 0.36, 0.14), vec3(1.0, 0.97, 0.92), smoothstep(0.0, 0.34, day)); }`;
    const ball = put(it, new THREE.SphereGeometry(r, detailed ? 96 : 56, detailed ? 72 : 40), new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: `${head} void main() {
      vec3 w = normalize(way), smooth_ = normalize(up), n = smooth_, eye = normalize(cameraPosition - there), color = vec3(0.5); float glow = 0.0, scale = ${r.toFixed(1)}; ${ground}
      float turn = dot(smooth_, sun), day = smoothstep(-0.06, 0.16, turn) * max(0.0, mix(turn, dot(n, sun), 0.85) * 0.92 + 0.08), rim = 1.0 - max(dot(smooth_, eye), 0.0);
      color *= day * 1.5 * mix(vec3(1.0), dusk(turn), ${Math.min(1, thick).toFixed(2)}) * shaded(there);
      // The night is not black: stars and the other planets leave a trace of light on it.
      color += vec3(0.0022, 0.0034, 0.0075) * (0.5 + 0.5 * n.y); color = mix(color, ${air} * dusk(turn) * smoothstep(-0.14, 0.4, turn), ${(.62 * thick).toFixed(2)} * pow(rim, 3.2)); color += glow * vec3(1.9, 0.5, 0.1);
      // Something bright happens far away: its light touches the side that looks at it, most of all the edge.
      color += vec3(0.55, 0.78, 1.0) * echo.w * max(0.0, dot(smooth_, echo.xyz) + 0.15) * (0.07 + 1.5 * pow(rim, 2.6));
      gl_FragColor = vec4(color, 1.0); ${finish} }` }));
    put(it, new THREE.SphereGeometry(r * 1.05, 64, 44), new THREE.ShaderMaterial({ ...added, uniforms, vertexShader, side: THREE.BackSide, fragmentShader: `${head} void main() {
      vec3 n = normalize(up), eye = normalize(cameraPosition - there); float turn = dot(n, sun), edge = clamp(-dot(n, eye) * 3.25, 0.0, 1.0); gl_FragColor = vec4(${air} * dusk(turn + 0.05) * pow(edge, 3.0) * smoothstep(-0.28, 0.3, turn) * ${(.95 * thick).toFixed(2)}, 0.0); ${finish} }` }));
    turning.push({ it: ball, pace: spin });
    if (clouds) {
      const shell = put(it, new THREE.SphereGeometry(r * 1.012, detailed ? 80 : 48, detailed ? 60 : 32), new THREE.ShaderMaterial({ uniforms, vertexShader, transparent: true, depthWrite: false, fragmentShader: `${head} float cloudy(vec3 w) { ${clouds} } void main() {
        vec3 w = normalize(way), n = normalize(up), eye = normalize(cameraPosition - there); float much = cloudy(w), turn = dot(n, sun);
        // A cloud is darker on the side that other clouds hide from the sun.
        float self = clamp(1.0 + (much - cloudy(normalize(w + sun * 0.02))) * 1.5, 0.45, 1.35);
        gl_FragColor = vec4(${cloudTone} * dusk(turn) * self * (0.015 + 1.35 * smoothstep(-0.08, 0.75, turn)) * shaded(there), much * (0.55 + 0.45 * max(dot(n, eye), 0.0))); ${finish} }` }));
      shell.renderOrder = 1;
      turning.push({ it: shell, pace: spin * 1.7 });
    }
    if (ring) {
      const belt = put(it, new THREE.RingGeometry(r * ring.from, r * ring.to, 200, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms, vertexShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, fragmentShader: `${head} void main() {
        vec3 to = there - middle, eye = normalize(cameraPosition - there); float r = length(to), much = ringAt(r / ${r.toFixed(1)}), along = dot(to, sun), off = length(to - sun * along), dark = along < 0.0 ? smoothstep(0.965, 1.02, off / ${r.toFixed(1)}) : 1.0;
        // Lumps of ice: they shine when the sun stands behind the player, and glow through when it stands behind them.
        float back = pow(max(dot(-eye, sun), 0.0), 5.0), grain = 0.82 + 0.36 * calm(vec3(way.xz * 0.9, ${ring.seed}.0)); vec3 color = ${ring.tone} * mix(0.62, 1.12, noise3(vec3(r / ${r.toFixed(1)} * 24.0, 2.0, ${ring.seed}.0))) * grain * (0.72 + 1.6 * back * (1.0 - much * 0.6));
        gl_FragColor = vec4(color * (0.02 + 0.98 * dark), much * 0.94); ${finish} }` }));
      belt.renderOrder = 2;
    }
    it.traverse(object => { object.userData.unlit = true; });
    it.userData.moves = true;
    return it;
  };

  const moonGround = (own: number, land: string, low: string) => `
    vec3 q = w + ${own.toFixed(1)}; float seas = smoothstep(0.44, 0.6, fbm3(q * 1.7)), high = craterAt(q * 2.6) * 1.5 * (1.0 - seas * 0.55) + craterAt(q * 6.3 + 4.0) * 0.62 + ${detailed ? "craterAt(q * 15.0 + 9.0) * 0.26 +" : ""} (calm(q * 9.0) - 0.5) * 0.45 - seas * 0.1;
    n = bumped(n, there, high * 0.085 * scale); color = mix(${land}, ${low}, seas) * (0.72 + 0.56 * calm(q * 13.0));
    // Young craters are bright and have thrown rays far over the land.
    vec3 hit = normalize(vec3(0.35, 0.45, 0.82)), to = w - hit; float away = length(to); vec3 flat_ = normalize(to - hit * dot(to, hit)); float ray = pow(noise3(flat_ * 6.0 + ${own.toFixed(1)}), 2.5) * exp(-away * 2.6) * smoothstep(0.03, 0.1, away); color += vec3(0.5) * ray * 1.3;`;
  // A giant of gas whose winds tear the belts into whirls, with one storm that has raged for ever
  const giant = made({ at: [215, 112, -430], r: 44, tilt: [.2, -.42], spin: .02, air: "vec3(1.0, 0.8, 0.55)", thick: .55, ring: { from: 1.3, to: 2.4, seed: 5, tone: "vec3(0.9, 0.8, 0.66)", gap: .62 }, ground: `
    float y = w.y; vec3 p = w; float shear = sin(y * 26.0) * 0.35; p.xz = mat2(cos(shear), -sin(shear), sin(shear), cos(shear)) * p.xz;
    vec2 eddy = vec2(fbm3(vec3(p.xz * 2.6, y * 11.0)), fbm3(vec3(p.xz * 2.6 + 8.0, y * 11.0))) - 0.5; vec3 spot = normalize(vec3(-0.42, -0.3, 0.86)); vec3 to = w - spot; float storm = exp(-dot(to * vec3(1.0, 2.1, 1.0), to * vec3(1.0, 2.1, 1.0)) * 26.0);
    float whirl = storm * 5.0, yy = y + (eddy.x * 0.085 + eddy.y * 0.03) * (0.4 + abs(sin(y * 9.0))) + storm * 0.12 * sin(atan(to.y * 2.1, to.x) * 2.0 + whirl * 3.0);
    float belt = noise3(vec3(3.0, 7.0, yy * 8.5)), thin = noise3(vec3(p.xz * 0.8, yy * 42.0)), fine = calm(vec3(p.xz * 7.0 + eddy * 9.0, yy * 70.0));
    color = mix(vec3(0.42, 0.22, 0.12), vec3(0.93, 0.8, 0.6), smoothstep(0.22, 0.74, belt)); color = mix(color, vec3(0.78, 0.5, 0.3), thin * 0.42); color *= 0.74 + 0.5 * fine; color = mix(color, vec3(0.72, 0.24, 0.12) * (0.75 + 0.5 * fine), smoothstep(0.25, 0.8, storm) * 0.85); color = mix(color, vec3(0.42, 0.42, 0.46), smoothstep(0.72, 0.98, abs(y)) * 0.6);
    color *= 0.45 + 0.6 * max(dot(smooth_, eye), 0.0);` });
  // A blue world of ice and deep air, streaked with white
  const ice = made({ at: [400, 92, -190], r: 62, tilt: [.24, .42], spin: .012, air: "vec3(0.36, 0.78, 1.0)", thick: 1, ring: { from: 1.36, to: 2.05, seed: 11, tone: "vec3(0.66, 0.82, 0.95)", gap: .44 }, ground: `
    float warp = fbm3(w * vec3(2.4, 6.0, 2.4)) - 0.5, belts = fbm3(vec3(w.xz * 1.3, w.y * 6.0 + warp * 1.6)); color = mix(vec3(0.03, 0.16, 0.44), vec3(0.28, 0.66, 0.86), smoothstep(0.3, 0.7, belts)); color = mix(color, vec3(0.02, 0.09, 0.3), exp(-pow(length((w - normalize(vec3(-0.5, 0.25, 0.8))) * vec3(1.0, 2.0, 1.0)) * 5.0, 2.0)) * 0.8); color *= 0.86 + 0.28 * calm(vec3(w.xz * 6.0, w.y * 40.0));`,
    clouds: "float warp = fbm3(w * 3.0 + 5.0); float streak = calm(vec3(w.xz * 2.6 + warp, w.y * 19.0 + warp * 3.0)); return smoothstep(0.56, 0.74, streak) * smoothstep(0.42, 0.6, fbm3(w * vec3(1.7, 4.0, 1.7) + 2.0)) * 0.95;" });
  // A red desert: canyons, old craters, dunes, ice at its poles, and storms of dust over it
  const red = made({ at: [-390, 70, -170], r: 70, tilt: [.2, -.3], spin: -.011, air: "vec3(1.0, 0.56, 0.32)", thick: .8, ground: `
    float lands = fbm3(w * 2.2 + 3.0), peaks = ridged(w * 3.4 + lands), rift = smoothstep(0.045, 0.0, abs(fbm3(w * vec3(1.5, 3.4, 1.5) + 9.0) - 0.5)) * smoothstep(0.45, 0.6, lands + 0.05), high = peaks * 0.5 + craterAt(w * 3.1 + 2.0) * 0.55 * (1.0 - rift) ${detailed ? "+ craterAt(w * 8.0) * 0.26" : ""} + (calm(w * 24.0) - 0.5) * 0.12 - rift * 0.35;
    n = bumped(n, there, high * 0.05 * scale); color = mix(vec3(0.24, 0.075, 0.035), vec3(0.78, 0.36, 0.16), smoothstep(0.3, 0.68, lands * 0.75 + peaks * 0.25)); color = mix(color, vec3(0.9, 0.56, 0.32), smoothstep(0.5, 0.8, calm(w * 7.0)) * 0.4); color *= 0.78 + 0.44 * calm(w * 30.0); color *= 1.0 - rift * 0.55;
    color = mix(color, vec3(0.95, 0.94, 0.92), smoothstep(0.85, 0.9, abs(w.y) + (calm(w * 9.0) - 0.5) * 0.13));`,
    clouds: "float warp = fbm3(w * 2.4 + 15.0); return smoothstep(0.55, 0.8, fbm3(w * vec3(2.2, 5.0, 2.2) + warp * 1.6 + 20.0)) * 0.6;", cloudTone: "vec3(0.95, 0.66, 0.44)" });
  // The moon of the earth, and smaller ones that go round their planets
  made({ at: [-196, 112, -330], r: 17, tilt: [0, .1], spin: .008, air: "vec3(0.0)", thick: 0, ground: moonGround(0, "vec3(0.52, 0.5, 0.48)", "vec3(0.17, 0.17, 0.18)") });
  const moons = ([[giant, 4.2, 74, .05, .6, 1.7, "vec3(0.62, 0.55, 0.42)", "vec3(0.3, 0.2, 0.13)"], [giant, 2.6, 124, -.03, 2.6, 5.1, "vec3(0.6, 0.64, 0.68)", "vec3(0.34, 0.38, 0.43)"], [ice, 6, 150, .035, 3.5, 8.3, "vec3(0.62, 0.68, 0.74)", "vec3(0.28, 0.36, 0.44)"], [red, 6.5, 118, .045, .9, 11.9, "vec3(0.5, 0.42, 0.36)", "vec3(0.24, 0.18, 0.15)"], [red, 3.6, 92, -.06, 4, 14.2, "vec3(0.46, 0.42, 0.4)", "vec3(0.22, 0.2, 0.2)"]] as const).map(([round, r, far, pace, start, own, land, low]) => ({
    it: made({ at: round.position.toArray() as Place3, r, tilt: [own, own * .7], spin: pace * .8, air: "vec3(0.0)", thick: 0, ground: moonGround(own, land, low) }), round, far, pace, start,
  }));
  const off = new THREE.Vector3();
  const step = (seconds: number) => {
    for (const { it, pace } of turning) it.rotation.y = seconds * pace;
    for (const { it, round, far, pace, start } of moons) { const a = start + seconds * pace; it.position.copy(off.set(Math.cos(a) * far, Math.sin(a * 2) * 2, Math.sin(a) * far).applyEuler(round.rotation)).add(round.position); }
  };
  step(0);
  return { step };
}
