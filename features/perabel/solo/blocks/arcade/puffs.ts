import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";

export type Puff = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  size: number; /** How much larger it is at its end. */ grown: number;
  /** Seconds until it appears, and how long it stays. */
  wait: number; life: number; thick: number; tone: THREE.Color;
};
export type Weather = {
  /** What lifts a puff in a second, what the air takes from its pace, and how much the air swirls. */
  rise: number; drag: number; swirl: number;
  /** Puffs push each other away like soft balls. */
  plump?: boolean;
  /** 1 for round and dense like whipped cream, 0 for torn wisps of smoke. */
  firm: number;
  /** Colour of the light on them and of their shadows. */
  light: THREE.ColorRepresentation; shadow: THREE.ColorRepresentation;
};
const STEP = 1 / 60;

/** Clouds and smoke made of soft balls: each is carried by air that swirls, and is lit as if it were round. */
export function createPuffs(face: THREE.Object3D, most: number, { rise, drag, swirl, plump, firm, light, shadow }: Weather) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), tone = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), seed = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
  shape.setAttribute("place", place);
  shape.setAttribute("tone", tone);
  shape.setAttribute("seed", seed);
  shape.instanceCount = 0;
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { light: { value: new THREE.Color(light) }, shadow: { value: new THREE.Color(shadow) } },
    vertexShader: /* glsl */ `
      attribute vec4 place, tone; attribute vec2 seed; varying vec2 at; varying vec4 color; varying vec2 own;
      void main() {
        at = position.xy; color = tone; own = seed;
        vec4 middle = modelViewMatrix * vec4(place.xyz, 1.0);
        middle.xy += position.xy * place.w;
        gl_Position = projectionMatrix * middle;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 at; varying vec4 color; varying vec2 own; uniform vec3 light, shadow; ${noise}
      void main() {
        float far = length(at);
        if (far > 1.0) discard;
        // Its edge is made of smaller balls, which turn over slowly.
        vec3 p = vec3(at * ${(firm > .5 ? 2.1 : 1.25).toFixed(2)} + own.x * 17.0, own.y * ${(firm > .5 ? .5 : 1.1).toFixed(2)});
        float lumps = fbm3(p), body = 1.0 - far * far + (lumps - 0.5) * ${(2.5 - firm).toFixed(2)};
        float cover = smoothstep(0.06, ${(.62 + (1 - firm) * .58).toFixed(2)}, body) * smoothstep(1.0, 0.6, far);
        if (cover * color.a < 0.004) discard;
        // Slopes of the lumps, taken from the points of the picture beside this one
        vec2 bend = vec2(dFdx(lumps) / max(1e-4, dFdx(at.x)), dFdy(lumps) / max(1e-4, dFdy(at.y))) * 0.32;
        vec3 up = normalize(vec3(at * 0.9 - bend, 0.35 + sqrt(max(0.0, 1.0 - far * far))));
        float lit = smoothstep(-0.55, 0.95, dot(up, normalize(vec3(-0.45, 0.75, 0.5))));
        vec3 made = color.rgb * mix(shadow, light, lit);
        gl_FragColor = vec4(made, cover * color.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.userData.moves = mesh.userData.unlit = true;
  mesh.visible = false;
  face.add(mesh);
  let flying: (Puff & { age: number; seed: number })[] = [], left = 0, clock = 0;
  function once() {
    clock += STEP;
    const slow = Math.exp(-drag * STEP);
    for (const one of flying) {
      if (one.wait > 0) { one.wait -= STEP; continue; }
      one.age += STEP;
      // Eddies of two sizes, the smaller ones faster
      const { x, y, z } = one, a = clock * 1.3, b = clock * 2.9;
      one.vx += swirl * (Math.sin(y * .55 + a + one.seed) + .7 * Math.sin(y * 1.4 - b + z)) * STEP;
      one.vy += (rise + swirl * .5 * Math.sin(x * .7 - a) + swirl * .4 * Math.cos(x * 1.5 + b)) * STEP;
      one.vz += swirl * .5 * Math.sin(x * .8 + y * .6 + a) * STEP;
      one.vx *= slow; one.vy *= slow; one.vz *= slow;
      one.x += one.vx * STEP; one.y += one.vy * STEP; one.z += one.vz * STEP;
    }
    if (plump) for (let i = 0; i < flying.length; i++) for (let j = i + 1; j < flying.length; j++) {
      const one = flying[i], two = flying[j];
      if (one.wait > 0 || two.wait > 0) continue;
      const dx = two.x - one.x, dy = two.y - one.y, dz = two.z - one.z, near = (one.size + two.size) * .62, far = dx * dx + dy * dy + dz * dz;
      if (far >= near * near) continue;
      const long = Math.sqrt(far) + .01, push = (near - long) / long * 34 * STEP;
      one.vx -= dx * push; one.vy -= dy * push; one.vz -= dz * push * .4;
      two.vx += dx * push; two.vy += dy * push; two.vz += dz * push * .4;
    }
  }
  return {
    get count() { return flying.length; },
    add(puff: Puff) { if (flying.length < most) flying.push({ ...puff, age: 0, seed: Math.random() * 6.28 }); },
    clear() { flying = []; },
    /** Draws one that nobody sees, so that its shader is ready when the first is needed. */
    warm(draw: () => void) {
      mesh.visible = true;
      shape.instanceCount = 1;
      place.setXYZW(0, 0, 0, 0, .001);
      place.needsUpdate = true;
      draw();
      mesh.visible = false;
      shape.instanceCount = 0;
    },
    step(seconds: number) {
      if (!flying.length) { left = 0; mesh.visible = false; return false; }
      left = Math.min(left + seconds, STEP * 3);
      for (; left >= STEP; left -= STEP) once();
      flying = flying.filter(one => one.age < one.life);
      const seen = flying.filter(one => one.wait <= 0).sort((a, b) => a.z - b.z);
      seen.forEach((one, i) => {
        const t = one.age / one.life, born = Math.min(1, one.age / .12);
        // It swells at once and gives way slowly.
        place.setXYZW(i, one.x, one.y, one.z, one.size * (.45 + .55 * born * (2 - born)) * (1 + (one.grown - 1) * t));
        tone.setXYZW(i, one.tone.r, one.tone.g, one.tone.b, one.thick * born * Math.min(1, (1 - t) * (firm > .5 ? 2.6 : 1.3)));
        seed.setXY(i, one.seed, one.age + one.seed);
      });
      shape.instanceCount = seen.length;
      mesh.visible = seen.length > 0;
      place.needsUpdate = tone.needsUpdate = seed.needsUpdate = true;
      return flying.length > 0;
    },
  };
}
