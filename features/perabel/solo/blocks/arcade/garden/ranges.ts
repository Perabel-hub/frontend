import * as THREE from "three";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { ridged } from "@/features/perabel/solo/blocks/arcade/land";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";

const finish = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>", { smoothstep: smooth } = THREE.MathUtils;
/** Ranges from near to far: how far away they begin, how deep they are, how high they rise, how fine their ridges are, and a number of their own. */
const ranges = [[318, 150, 58, .0085, 3], [520, 120, 100, .0068, 11], [700, 130, 150, .0052, 27], [890, 130, 215, .0042, 41], [1080, 120, 285, .0034, 58]] as const;
const REACH = 2.1;
/** How high the crest may be in a direction. The valley before the sun is open, so that it sets between two slopes. */
const risen = (a: number, n: number) => { const sun = Math.exp(-(((a + .355) / .12) ** 2)), side = .62 + .38 * Math.sin(a * (2.3 + n * .7) + n * 2.1) + .24 * Math.sin(a * 5.1 + n * 4.4); return Math.max(.2, side) * (1 - sun * (n === 4 ? .5 : .66)) + smooth(Math.abs(a), .7, 1.5) * .3; };
function heightAt(n: number, a: number, v: number) {
  const [from, deep, high, fine, own] = ranges[n], r = from + deep * v, x = Math.sin(a) * r, z = -Math.cos(a) * r, crest = ridged(x * fine + own, z * fine + own * 1.7, 6);
  return (n ? -6 : 6) + (smooth(v, 0, .62) * (1 - .35 * smooth(v, .7, 1))) * high * risen(a, n) * ([.5, .58, .7, .78, .84][n] + [1.1, .95, .72, .56, .46][n] * crest) + ridged(x * fine * 6 + own, z * fine * 6, 3) * high * .05 * smooth(v, .1, .5);
}

/** Cedars and round trees, seen from afar */
const silhouettes = () => picture(512, 256, c => {
  const random = seeded(13); c.clearRect(0, 0, 512, 256);
  const tree = (x: number, kind: number) => { for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 170; i++) { const t = random(), y = kind ? 26 + t * 150 : 8 + t * 226, wide = kind ? 52 * Math.sin(Math.PI * Math.min(1, .12 + t * .84)) ** .6 : 4 + 42 * t ** .85 * (.72 + .28 * Math.sin(t * 46)), px = x + (random() - .5) * 2 * wide; c.fillStyle = `hsl(${70 + random() * 40} 30% ${26 + layer * 16 + random() * 16}%)`; c.beginPath(); c.ellipse(px, y, 5 + random() * 7, 3 + random() * 4, (px - x) * .012, 0, 7); c.fill(); } c.fillStyle = "#4a3a30"; c.fillRect(x - 3, 180, 6, 76); };
  for (let i = 0; i < 4; i++) tree(64 + i * 128, i % 2);
});

/** Five ranges behind each other, woods on the nearest two, mist in the valleys between them, and birds that cross the evening sky. */
export function createRanges(parent: THREE.Object3D, outdoors: Outdoors, detailed: boolean) {
  const random = seeded(907);
  ranges.forEach(([from, deep, high], n) => {
    const nx = detailed ? [300, 260, 240, 220, 200][n] : 90, nz = detailed ? [30, 26, 24, 20, 18][n] : 8, place = new Float32Array((nx + 1) * (nz + 1) * 3), index: number[] = [];
    for (let k = 0, at = 0; k <= nz; k++) for (let i = 0; i <= nx; i++, at++) { const a = (i / nx * 2 - 1) * REACH, r = from + deep * k / nz; place.set([Math.sin(a) * r, heightAt(n, a, k / nz), -Math.cos(a) * r], at * 3); if (i < nx && k < nz) index.push(at, at + 1, at + nx + 1, at + 1, at + nx + 2, at + nx + 1); }
    const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.BufferAttribute(place, 3)); made.setIndex(index); made.computeVertexNormals();
    const mesh = new THREE.Mesh(made, outdoors.paint(`range ${n}`, {
      clear: true,
      look: /* glsl */ `float scale = ${[1, .7, .5, .36, .28][n].toFixed(2)}; vec3 q = p * scale; float broad = noise3(q * 0.03), mid = noise3(q * 0.13), woods = noise3(q * vec3(0.42, 0.55, 0.42)), fine = ${detailed ? "noise3(q * 1.05)" : "0.5"}, high = (p.y + 20.0) / ${high.toFixed(1)}, steep = smoothstep(0.66, 0.5, n.y + (mid - 0.5) * 0.3);
        // Crowns of trees with shade between them, red and yellow ones among the cedars, and bare rock where it is too steep for them
        vec3 green = mix(vec3(0.07, 0.11, 0.05), vec3(0.19, 0.22, 0.08), woods), autumn = mix(vec3(0.42, 0.13, 0.04), vec3(0.55, 0.32, 0.07), fine); tone = mix(green, autumn, smoothstep(0.5, 0.72, mid * 0.6 + broad * 0.5) * 0.75) * (0.45 + 0.9 * smoothstep(0.25, 0.7, woods * 0.6 + fine * 0.4));
        float beds = noise3(vec3(q.x * 0.1, q.y * 0.5 + mid * 2.0, q.z * 0.1)); vec3 cliff = mix(vec3(0.20, 0.18, 0.17), vec3(0.46, 0.40, 0.35), beds) * (0.6 + 0.6 * woods); tone = mix(tone, cliff, steep * smoothstep(0.35, 0.6, broad + 0.1)); bumps = (woods * 2.2 + fine * 0.9) / scale * 0.55;
        // The sun stands behind them and draws a bright line along each crest.
        float crest = pow(1.0 - abs(dot(normalize(vWorldUp), toEye)), 3.0), before = pow(max(dot(-toEye, sunWay), 0.0), 2.5); glow += sunTone * crest * before * ${[.1, .1, .09, .08, .07][n].toFixed(2)} * smoothstep(0.35, 0.9, high);`,
    }));
    mesh.userData.moves = true; mesh.renderOrder = -4; parent.add(mesh);
  });
  // Trees on the near slopes, which always turn their picture to the player
  const many = detailed ? 5200 : 1100, card = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), map = silhouettes(), spots: [number, number, number, number, number][] = [];
  for (let i = 0; i < many; i++) { const n = i % 5 < 3 ? 0 : 1, a = (random() * 2 - 1) * 1.9, v = .06 + random() ** .8 * .62, r = ranges[n][0] + ranges[n][1] * v, y = heightAt(n, a, v); if (y < -2 && random() > .3) continue; spots.push([Math.sin(a) * r, y, -Math.cos(a) * r, (n ? 11 : 9) * (.65 + random() * .8), random()]); }
  const spot = new Float32Array(spots.length * 4), tone = new Float32Array(spots.length * 4), color = new THREE.Color(), tones = [0x6f8a52, 0x5f7c4c, 0x86904e, 0xb0502a, 0xc77a30, 0x7c8a4a];
  spots.forEach(([x, y, z, s, own], i) => { spot.set([x, y - .4, z, s], i * 4); color.set(tones[Math.floor(own * tones.length)]).multiplyScalar(.7 + (own * 37 % 1) * .6); tone.set([color.r, color.g, color.b, Math.floor(own * 91) % 4], i * 4); });
  const shape = new THREE.InstancedBufferGeometry(); shape.index = card.index; shape.setAttribute("position", card.getAttribute("position")); shape.setAttribute("uv", card.getAttribute("uv")); shape.setAttribute("normal", card.getAttribute("normal")); shape.setAttribute("spot", new THREE.InstancedBufferAttribute(spot, 4)); shape.setAttribute("tone", new THREE.InstancedBufferAttribute(tone, 4)); shape.instanceCount = spots.length;
  const wood = new THREE.Mesh(shape, outdoors.paint("far trees", {
    map, alphaTest: .35, clear: true, vertexHead: "attribute vec4 spot, tone; varying vec4 vTone; varying vec2 vCard;",
    move: "{ vec3 w = (modelMatrix * vec4(spot.xyz, 1.0)).xyz, aside = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - w)); float blow = windAt(spot.xz); transformed = spot.xyz + (aside * position.x * 0.5 * (0.85 + tone.r) + vec3(0.0, position.y, 0.0)) * spot.w; transformed.x += sin(time * 1.2 + spot.x * 0.1) * position.y * position.y * 0.5 * blow; upFrom = normalize(aside * position.x * 1.6 + vec3(0.0, position.y * 0.9, 0.0) + normalize(cameraPosition - w) * 0.5); vTone = tone; vCard = vec2((uv.x + floor(tone.w + 0.5)) * 0.25, uv.y); }",
    head: "varying vec4 vTone; varying vec2 vCard;",
    look: "vec4 leaf = texture2D(map, vCard); if (leaf.a < 0.35) discard; diffuseColor.a = 1.0; tone = vTone.rgb * leaf.rgb * 1.3; through = 0.3; ao = 0.45 + 0.55 * vCard.y;",
  })); wood.frustumCulled = false; wood.userData.moves = true; wood.renderOrder = -3; parent.add(wood);
  // Mist that hangs in the valleys and is drawn along them by the wind
  for (const [r, low, high, strong] of detailed ? [[335, -8, 22, .34], [505, -6, 40, .5], [690, -4, 60, .6], [880, 0, 86, .62]] : [[505, -6, 40, .45], [880, 0, 86, .55]]) {
    const sheet = new THREE.Mesh(new THREE.CylinderGeometry(r, r, high - low, 60, 1, true, Math.PI - REACH, REACH * 2).translate(0, (high + low) / 2, 0), new THREE.ShaderMaterial({
      uniforms: outdoors.uniforms, transparent: true, depthWrite: false, side: THREE.BackSide,
      vertexShader: "varying vec3 vPlace; varying vec2 on; void main() { on = uv; vec4 w = modelMatrix * vec4(position, 1.0); vPlace = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: /* glsl */ `varying vec3 vPlace; varying vec2 on; ${outdoors.head}
        void main() { float a = on.x * ${(REACH * 2 * 4.2).toFixed(1)}; vec3 q = vec3(a * 1.5 - time * 0.012, on.y * 2.1 + sin(a * 0.9) * 0.4, ${(r * .01).toFixed(2)} + time * 0.006); float body = fbm3(q), near = max(dot(normalize(vPlace - cameraPosition), sunWay), 0.0); float much = smoothstep(0.36, 0.66, body + 0.24 * (1.0 - on.y)) * smoothstep(0.0, 0.16, on.y) * smoothstep(1.0, 0.25, on.y) * ${strong.toFixed(2)};
          gl_FragColor = vec4(hazeTone * 1.08 + sunTone * (pow(near, 6.0) * 0.16 + pow(near, 40.0) * 0.16), much); ${finish} }`,
    })); sheet.userData.moves = sheet.userData.unlit = true; sheet.renderOrder = -2; parent.add(sheet);
  }
  // A few wild geese. They beat their wings one after the other and glide now and then.
  const birds = new THREE.InstancedBufferGeometry(), B = 9, bird = new Float32Array(B * 4), wing = [[0, 0, -.9, 0], [0, 0, 1.1, 0], [1, 0, -.1, .5], [0, 0, -.5, 0], [0, 0, .6, 0], [2.3, 0, .5, 1], [1, 0, -.1, .5], [1.05, 0, .45, .5]];
  const sides: number[] = [], at: number[] = []; for (const s of [-1, 1]) { const o = at.length / 4; for (const [x, , z, h] of wing) at.push(s * x, 0, z, h); sides.push(o, o + 2, o + 1, o + 3, o + 6, o + 4, o + 6, o + 5, o + 7); }
  birds.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: at.length / 4 }, (_, i) => at.slice(i * 4, i * 4 + 3)).flat(), 3)); birds.setAttribute("beat", new THREE.Float32BufferAttribute(Array.from({ length: at.length / 4 }, (_, i) => at[i * 4 + 3]), 1)); birds.setIndex(sides); for (let i = 0; i < B; i++) bird.set([(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5.4, Math.ceil(i / 2) * 1.1, Math.ceil(i / 2) * 6.5 + random() * 2, random() * 6.28], i * 4); birds.setAttribute("bird", new THREE.InstancedBufferAttribute(bird, 4)); birds.instanceCount = B;
  const flock = new THREE.Mesh(birds, new THREE.ShaderMaterial({
    uniforms: outdoors.uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute float beat; attribute vec4 bird; uniform float time; varying vec3 vPlace;
      void main() { float cycle = 74.0, n = floor(time / cycle), t = fract(time / cycle), own = fract(sin(n * 12.9) * 43758.5), flap = sin(time * 6.5 + bird.w) * smoothstep(-0.5, 0.2, sin(time * 0.55 + bird.w)); vec3 b = position * 2.1; b.y += beat * flap * 2.0 + beat * 0.5;
        // They fly from left to right over the valley, each time on another line.
        vec3 o = vec3(-bird.z, bird.y, bird.x * 1.4) + vec3(sin(time * 0.7 + bird.w), cos(time * 0.9 + bird.w), 0.0); vec3 w = vec3(mix(-330.0, 360.0, t), 58.0 + own * 26.0 + sin(t * 5.0 + own * 6.0) * 7.0, -390.0 - own * 90.0) + vec3(b.z, b.y, b.x) + o; vec4 p = modelMatrix * vec4(w, 1.0); vPlace = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vPlace; ${outdoors.head} void main() { gl_FragColor = vec4(hazed(vec3(0.05, 0.04, 0.05), vPlace), 1.0); ${finish} }`,
  })); flock.frustumCulled = false; flock.userData.moves = flock.userData.unlit = true; flock.renderOrder = -1; parent.add(flock);
  /** The ground on the nearest range, for a tower that stands there */
  return { stand: (a: number, v: number): [number, number, number] => { const r = ranges[0][0] + ranges[0][1] * v; return [Math.sin(a) * r, heightAt(0, a, v), -Math.cos(a) * r]; } };
}
