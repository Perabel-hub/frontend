import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";
import type { Current } from "@/features/perabel/solo/blocks/arcade/lagoon/current";
import { leaned, patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** Noise with names of its own, as it is laid into materials that may already bring theirs */
const own = /* glsl */ `
float dHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 dHash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float dNoise(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(dHash(i), dHash(i + e.yxx), u.x), mix(dHash(i + e.xyx), dHash(i + e.yyx), u.x), u.y), mix(mix(dHash(i + e.xxy), dHash(i + e.yxy), u.x), mix(dHash(i + e.xyy), dHash(i + e.yyy), u.x), u.y), u.z); }
/** The colour of the open water in a direction: nearly black below, blue ahead, and bright where the day comes in from above */
vec3 waterAt(vec3 w) { vec3 c = mix(vec3(0.003, 0.035, 0.085), vec3(0.010, 0.165, 0.29), smoothstep(-0.35, 0.18, w.y)); c = mix(c, vec3(0.07, 0.50, 0.62), smoothstep(0.12, 0.62, w.y)); return mix(c, vec3(0.45, 0.95, 0.98), smoothstep(0.55, 1.0, w.y) * 0.8); }
/** The same water when the day above has gone */
vec3 duskOf(vec3 c, float d) { return c * mix(vec3(1.0), vec3(0.16, 0.26, 0.46), d) + vec3(0.006, 0.006, 0.03) * d; }
/** Light that the waves gather into nets: bright lines between cells that wander and melt into each other */
float causticCells(vec2 p, float t) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = dHash2(i + o), d = o + 0.5 + 0.42 * sin(t * (0.7 + h.y * 0.6) + h * 6.283) - f; float r = dot(d, d); if (r < a) { b = a; a = r; } else if (r < b) b = r; } return 1.0 - smoothstep(0.0, 0.42, sqrt(b) - sqrt(a)); }
float causticAt(vec3 here, float t) { vec2 p = here.xz + here.y * vec2(0.34, 0.16); p += (vec2(dNoise(vec3(p * 0.16, t * 0.25)), dNoise(vec3(p * 0.16 + 9.0, t * 0.25))) - 0.5) * 5.0; float one = causticCells(p * 0.17, t), two = causticCells(p * 0.29 + 5.0, t * 1.2); return pow(one, 2.4) * 0.75 + pow(two, 3.0) * 0.45 + one * two * 0.9; }`;

/** Puts everything under `root` under water: nets of light play on whatever faces up, red is lost with every step of the way to the eye, and the blue of the water lies in front of what is far. */
export function submerge(root: THREE.Object3D, current: Current, detailed: boolean) {
  const known = new Set<THREE.Material>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of [object.material].flat() as THREE.Material[]) {
      if (known.has(material) || !(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) continue;
      known.add(material);
      const before = (material.userData.first ?? (material.userData.own ? material.onBeforeCompile : undefined)) as THREE.Material["onBeforeCompile"] | undefined, key = before ? material.customProgramCacheKey() : "", alive = (material.userData.alive ?? 0) as number;
      const under: THREE.Material["onBeforeCompile"] = (shader, renderer) => {
        before?.(shader, renderer);
        shader.uniforms.brineTime = current.time; shader.uniforms.brineSurge = current.surge; shader.uniforms.bloom = current.bloom; shader.uniforms.dim = current.dim;
        shader.vertexShader = `varying vec3 vBrine;\n${shader.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
          #ifdef USE_INSTANCING
          vBrine = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
          vBrine = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif`);
        shader.fragmentShader = `varying vec3 vBrine; uniform float brineTime, dim; uniform vec4 brineSurge; uniform vec3 bloom;\n${shader.fragmentShader}`.replace("void main() {", `${own}\nvoid main() {`).replace("#include <opaque_fragment>", `#include <opaque_fragment>
          { vec3 way = vBrine - cameraPosition; float far = length(way); way /= far; float facing = inverseTransformDirection(normal, viewMatrix).y, high = clamp((vBrine.y + 14.0) / 60.0, 0.0, 1.0);
            ${detailed ? "if (far < 190.0 && facing > -0.2) gl_FragColor.rgb *= 0.84 + 0.85 * causticAt(vBrine, brineTime) * smoothstep(-0.2, 0.7, facing) * smoothstep(190.0, 60.0, far);" : "gl_FragColor.rgb *= 0.95;"}
            gl_FragColor.rgb = duskOf(gl_FragColor.rgb, dim * 0.92);
            // A front of pressure gathers the light in a ring that runs over everything.
            if (brineSurge.w > 0.0) { float d = (length(vBrine.xz - brineSurge.xy) - brineSurge.z) / (3.0 + brineSurge.z * 0.05); gl_FragColor.rgb *= 1.0 + brineSurge.w * 1.1 * exp(-d * d) * smoothstep(-0.2, 0.6, facing) - brineSurge.w * 0.25 * exp(-(d + 1.6) * (d + 1.6)); }
            ${alive ? `{ // What lives here glows: in the order of its distance, and for a series colony by colony
              float away = length(vBrine.xz + vec2(0.0, 4.0)), colony = dNoise(vBrine * 0.11 + 3.0), grown = dNoise(vBrine * 0.9), lit = max(bloom.y * smoothstep(bloom.x, bloom.x - 16.0, away), smoothstep(colony - 0.06, colony + 0.06, bloom.z * 0.9 + 0.02) * step(0.001, bloom.z)), pulse = 0.78 + 0.22 * sin(brineTime * 1.7 + colony * 30.0);
              ${alive === 3 ? "float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); vec3 own = (vec3(0.16, 0.42, 0.62) * (0.35 + 0.65 * smoothstep(-0.2, 0.9, facing)) * (0.4 + diffuseColor.g) + vec3(0.30, 0.85, 1.0) * rim * 0.75) * 1.5; lit = 0.3 + 0.7 * dim;" : alive > 1 ? "float lines = smoothstep(0.045, 0.0, abs(dNoise(vBrine * 0.42) - 0.5)) + 0.6 * smoothstep(0.03, 0.0, abs(dNoise(vBrine * 1.1 + 9.0) - 0.5)); vec3 own = vec3(0.10, 0.85, 0.78) * lines * 1.5; lit *= step(0.5, bloom.y * 2.0);" : "vec3 own = diffuseColor.rgb / max(0.2, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))); own = mix(own * own, vec3(0.20, 0.80, 1.0), 0.28) * (0.45 + 1.7 * grown * grown + 0.9 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0));"}
              gl_FragColor.rgb += own * lit * pulse * 0.75; }` : ""}
            float lost = max(0.0, far - 62.0); gl_FragColor.rgb *= exp(-lost * vec3(0.0105, 0.0024, 0.0018)) * (0.98 + 0.5 * high);
            gl_FragColor.rgb = mix(duskOf(waterAt(way), dim), gl_FragColor.rgb, exp(-lost * 0.0058)); }`);
      };
      material.userData.first = under;
      material.onBeforeCompile = under;
      material.customProgramCacheKey = () => `brine ${detailed} ${alive} ${key}`;
    }
  });
}

/** The sand of the bed: ripples that fork and fade, shallow hollows, grains, and crumbs of shell and coral. Nothing in it repeats. */
export const createBed = (detailed: boolean) => patched(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .96 }), `bed ${detailed}`, {
  head: /* glsl */ `
    float bHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float bn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(bHash(i), bHash(i + vec2(1.0, 0.0)), u.x), mix(bHash(i + vec2(0.0, 1.0)), bHash(i + vec2(1.0, 1.0)), u.x), u.y); }
    float crest(vec2 p) { float turn = dot(p, vec2(0.25, 0.97)) * 1.9 + (bn(p * 0.09) - 0.5) * 9.0 + (bn(p * 0.37) - 0.5) * 2.4, w = 0.5 + 0.5 * sin(turn + 0.6 * sin(turn)); return w * smoothstep(0.2, 0.6, bn(p * 0.05 + 4.0)); }
    float bedHigh(vec2 p) { return crest(p) * 0.2 + bn(p * 0.35) * 0.5 + bn(p * 1.1) * 0.12 ${detailed ? "+ bn(p * 6.0) * 0.022" : ""}; }`,
  color: /* glsl */ `vec2 p = vPlace.xz; float wide = max(length(dFdx(p)), length(dFdy(p))), close = 1.0 - smoothstep(0.03, 0.15, wide), broad = bn(p * 0.05) * 0.6 + bn(p * 0.17) * 0.4;
    vec3 tone = mix(vec3(0.52, 0.42, 0.28), vec3(0.80, 0.69, 0.50), smoothstep(0.25, 0.75, broad)); tone *= 0.78 + 0.3 * crest(p); tone *= 0.9 + 0.2 * bn(p * 1.7);
    vec2 g = mat2(0.8, 0.6, -0.6, 0.8) * p * 14.0; float one = bHash(floor(g)); tone *= mix(1.0, 0.82 + 0.36 * one, close); tone = mix(tone, vec3(0.95, 0.9, 0.82), step(0.982, one) * close);
    vec2 c = floor(p * 1.3), q = fract(p * 1.3) - 0.5; float a = bHash(c), b = bHash(c + 17.0), chip = step(0.9, a) * smoothstep(0.19, 0.12, length((q - vec2(a * 5.0 - 4.75, b - 0.5) * 0.5) * vec2(1.0, 0.6 + b))); tone = mix(tone, mix(vec3(0.85, 0.52, 0.45), vec3(0.9, 0.86, 0.76), b), chip * 0.8); diffuseColor.rgb = tone;`,
  normal: `{ float e = max(0.06, wide * 1.2), h0 = bedHigh(p); vec3 slope = vec3(bedHigh(p + vec2(e, 0.0)) - h0, 0.0, bedHigh(p + vec2(0.0, e)) - h0) / e * (1.0 - smoothstep(50.0, 170.0, length(cameraPosition - vPlace))); ${leaned} }`,
});
/** Rock that has lain in the sea for ages: worn beds and cracks, green on top, and crusts of pink and orange life on its sides */
export const crusted = <M extends THREE.Material>(material: M) => patched(material, "crust", {
  vertexHead: "varying vec3 vTurned;", move: "vTurned = normalize(mat3(modelMatrix) * objectNormal);",
  head: `varying vec3 vTurned; ${own.replace(/\bd(Hash2?|Noise)\b/g, "r$1").replace(/\b(waterAt|duskOf|causticCells|causticAt)\b/g, "r_$1")}`,
  color: /* glsl */ `{ vec3 p = vPlace; float broad = rNoise(p * 0.09), mid = rNoise(p * 0.4 + 3.0), small = rNoise(p * 1.6), fine = rNoise(p * 5.0), up = vTurned.y;
    vec3 tone = mix(vec3(0.16, 0.17, 0.17), vec3(0.50, 0.47, 0.41), mid * 0.5 + small * 0.35 + fine * 0.2); tone *= 1.0 - 0.55 * smoothstep(0.9, 1.0, 1.0 - abs(rNoise(p * vec3(0.5, 0.25, 0.5) + 8.0) * 2.0 - 1.0)) * smoothstep(0.35, 0.6, small);
    tone = mix(tone, vec3(0.20, 0.30, 0.10) * (0.6 + fine), smoothstep(0.1, 0.7, up + (small - 0.5) * 0.8) * smoothstep(0.3, 0.6, mid) * 0.8);
    tone = mix(tone, vec3(0.52, 0.16, 0.25) * (0.7 + 0.6 * fine), smoothstep(0.62, 0.7, rNoise(p * 0.55 + 21.0) * 0.75 + small * 0.25) * 0.75); tone = mix(tone, vec3(0.68, 0.33, 0.10) * (0.7 + 0.6 * fine), smoothstep(0.7, 0.76, rNoise(p * 0.75 + 41.0) * 0.8 + fine * 0.2) * 0.8);
    diffuseColor.rgb = tone * (0.75 + 0.5 * broad); }`,
});

/** Shafts of daylight that come down slanting, flicker with the waves above, and turn their broad side to the eye */
function createShafts({ time, dim }: Current, floor: number, many: number) {
  const random = seeded(12), plane = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1, 1, 10), own_ = new Float32Array(many * 4);
  plane.index = quad.index; plane.setAttribute("position", quad.getAttribute("position")); plane.setAttribute("uv", quad.getAttribute("uv")); plane.instanceCount = many;
  for (let i = 0; i < many; i++) own_.set([(i / (many - 1) - .5) * 250 + random() * 16, -26 - random() * 95, 9 + random() * 20, random()], i * 4);
  plane.setAttribute("beam", new THREE.InstancedBufferAttribute(own_, 4));
  const made = new THREE.Mesh(plane, new THREE.ShaderMaterial({ ...added, uniforms: { time, dim }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 beam; varying vec2 at; varying float seed, far; void main() {
      vec3 axis = normalize(vec3(0.34, 1.0, 0.16)), foot = vec3(beam.x, ${floor.toFixed(1)}, beam.y), here = foot + axis * (position.y + 0.5) * 92.0; vec3 side = normalize(cross(axis, cameraPosition - here)); here += side * position.x * beam.z * (1.35 - 0.5 * uv.y); at = uv; seed = beam.w * 91.0; far = length(cameraPosition - here); gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }`,
    fragmentShader: `uniform float time, dim; varying vec2 at; varying float seed, far; ${own} void main() {
      float across = smoothstep(0.0, 0.35, at.x) * smoothstep(1.0, 0.65, at.x), rays = dNoise(vec3(at.x * 5.0 + seed, time * 0.16, seed)) * 0.6 + dNoise(vec3(at.x * 13.0 + seed, time * 0.3, seed + 4.0)) * 0.4, pulse = 0.45 + 0.55 * dNoise(vec3(seed, time * 0.22, 3.0));
      float light = across * smoothstep(0.34, 0.85, rays) * pulse * smoothstep(0.0, 0.5, at.y) * smoothstep(1.0, 0.8, at.y) * smoothstep(30.0, 80.0, far); gl_FragColor = vec4(mix(vec3(0.34, 0.86, 0.90) * 0.34, vec3(0.16, 0.24, 0.52) * 0.16, dim) * light, 0.0); }` }));
  made.frustumCulled = false; made.renderOrder = 2; made.userData.moves = made.userData.unlit = true;
  return made;
}
/** What drifts in every sea: flakes, grains and tiny creatures that catch the light */
function createSnow({ time, plankton }: Current, many: number) {
  const random = seeded(55), made = new THREE.BufferGeometry(), place = new Float32Array(many * 3), kind = new Float32Array(many * 2), tall = { value: 1 }, size = new THREE.Vector2();
  for (let i = 0; i < many; i++) { place.set([random() * 170, random() * 62, random() * 130], i * 3); kind.set([.05 + random() ** 4 * .2, random()], i * 2); }
  made.setAttribute("position", new THREE.BufferAttribute(place, 3)); made.setAttribute("kind", new THREE.BufferAttribute(kind, 2));
  const snow = new THREE.Points(made, new THREE.ShaderMaterial({ ...added, uniforms: { time, tall, plankton },
    vertexShader: `attribute vec2 kind; uniform float time, tall, plankton; varying float light, star; void main() {
      vec3 p = position + vec3(time * 0.5 + sin(time * 0.3 + kind.y * 40.0) * 1.4, sin(time * 0.23 + kind.y * 70.0) * 1.1 - time * 0.22, cos(time * 0.27 + kind.y * 50.0) * 1.4); p = mod(p, vec3(170.0, 62.0, 130.0)) + vec3(-85.0, -14.0, -90.0);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; star = plankton * step(0.45, kind.y); float wide = kind.x * (1.0 + star * 1.5) * projectionMatrix[1][1] * tall * 0.5 / -v.z; gl_PointSize = clamp(wide, 1.3, 22.0); light = min(1.0, wide / 1.3) * smoothstep(14.0, 34.0, -v.z) * smoothstep(150.0, 60.0, -v.z) * (0.4 + 0.6 * sin(time * (0.4 + kind.y) + kind.y * 90.0) * sin(time * 0.31 + kind.y * 30.0)) * step(200.0, tall); }`,
    fragmentShader: "varying float light, star; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4((vec3(0.62, 0.95, 0.92) * smoothstep(1.0, 0.1, r) * 0.55 + vec3(0.22, 0.85, 1.0) * star * (exp(-r * r * 5.0) * 1.1 + exp(-r * r * 40.0) * 1.4) * smoothstep(1.0, 0.8, r)) * max(light, 0.0), 0.0); }" }));
  snow.onBeforeRender = renderer => { const to = renderer.getRenderTarget(); tall.value = to ? to.height : renderer.getDrawingBufferSize(size).y; };
  snow.frustumCulled = false; snow.renderOrder = 3; snow.userData.moves = snow.userData.unlit = true;
  return snow;
}
/** Bubbles that rise in threads from the bed. Each is clear in the middle and bright at its rim, with the day mirrored on its upper side, a pale crescent inside below, and the colours of a thin skin; large ones are flat, tremble and sway, small ones hurry after them in nearly straight lines. */
function createThreads(time: { value: number }, springs: readonly (readonly [number, number])[], floor: number, each: number, detailed: boolean) {
  const random = seeded(31), ball = new THREE.SphereGeometry(1, detailed ? 22 : 12, detailed ? 16 : 8), made = new THREE.InstancedBufferGeometry(), all = springs.length * each, from = new Float32Array(all * 4), own_ = new Float32Array(all * 2);
  made.index = ball.index; made.setAttribute("position", ball.getAttribute("position")); made.instanceCount = all;
  for (let i = 0; i < all; i++) { const [x, z] = springs[i % springs.length], r = .05 + random() ** 3.2 * .5; from.set([x + (random() - .5) * .7, floor, z + (random() - .5) * .7, r], i * 4); own_.set([random(), random()], i * 2); }
  made.setAttribute("from", new THREE.InstancedBufferAttribute(from, 4)); made.setAttribute("own", new THREE.InstancedBufferAttribute(own_, 2));
  const mesh = new THREE.Mesh(made, new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 from; attribute vec2 own; uniform float time; varying vec3 n, here; varying float seed, fade; void main() {
      float big = smoothstep(0.08, 0.4, from.w), speed = mix(3.4, 6.6, big), life = 46.0 / speed, t = fract(time / life + own.x), up = t * 46.0, turn = time * mix(2.0, 3.6, big) + own.y * 40.0;
      vec3 p = position; p.y *= 1.0 - 0.28 * big; p *= 1.0 + big * 0.07 * sin(time * 9.0 + own.y * 30.0 + position.x * 2.5 + position.y * 3.0); n = normalize(position * vec3(1.0, 1.0 + 0.6 * big, 1.0));
      float wander = mix(0.14, 0.75, big) * smoothstep(0.0, 6.0, up), size = from.w * (0.75 + 0.5 * t) * smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.97, t);
      here = vec3(from.x, from.y + up, from.z) + vec3(sin(turn) * wander + sin(up * 0.11 + own.y * 6.0) * 1.3, 0.0, cos(turn * 0.9) * wander) + p * size; seed = own.y; fade = 1.0; gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0); }`,
    fragmentShader: `uniform float time; varying vec3 n, here; varying float seed, fade; ${own} void main() {
      vec3 way = here - cameraPosition; float far = length(way); way /= far; vec3 N = normalize(n); float face = max(dot(N, -way), 0.0), edge = 1.0 - face, rim = smoothstep(0.45, 0.97, edge);
      vec3 sky = waterAt(reflect(way, N)), through = waterAt(refract(way, N, 1.33)) , skin = 0.5 + 0.5 * cos(6.283 * (edge * 1.9 + N.y * 0.6 + seed + vec3(0.0, 0.33, 0.67)));
      vec3 color = mix(through * 1.1, sky * 1.5 + 0.10, rim) + skin * vec3(0.5, 0.6, 0.7) * rim * 0.28; float glint = pow(max(dot(N, normalize(vec3(-0.35, 0.72, 0.6))), 0.0), 70.0), low = pow(max(dot(N, normalize(vec3(0.3, -0.75, 0.55))), 0.0), 5.0) * smoothstep(0.25, 0.8, edge);
      color += vec3(0.9, 1.0, 1.0) * (glint * 1.6 + low * 0.5); float cover = clamp(0.05 + rim * 0.72 + glint + low * 0.35, 0.0, 0.96) * exp(-max(0.0, far - 40.0) * 0.011); gl_FragColor = vec4(color, cover); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.userData.moves = mesh.userData.unlit = true;
  return mesh;
}
/** All that fills the water itself */
export function fillWater(deep: THREE.Object3D, current: Current, floor: number, detailed: boolean) {
  deep.add(createShafts(current, floor, detailed ? 15 : 7), createSnow(current, detailed ? 1500 : 260), createThreads(current.time, [[-21, -12], [24, -13], [13.5, -9], [-34, -28], [34, -30], [-46, 4], [47, 2], [-5, -34]], floor, detailed ? 26 : 9, detailed));
}
/** The open water all around, with the trembling skin of the sea above */
export const openWater = ({ time, dim }: Current) => new THREE.ShaderMaterial({ uniforms: { time, dim }, side: THREE.BackSide, depthWrite: false,
  vertexShader: "varying vec3 way; void main() { vec4 p = modelMatrix * vec4(position, 1.0); way = p.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `uniform float time, dim; varying vec3 way; ${own} void main() {
    vec3 w = normalize(way), color = waterAt(w);
    if (w.y > 0.06) { vec2 p = w.xz / w.y * 46.0; float net = causticAt(vec3(p.x, 0.0, p.y), time * 1.1), sun = pow(max(dot(w, normalize(vec3(0.3, 0.9, -0.34))), 0.0), 7.0); color += vec3(0.30, 0.80, 0.84) * net * smoothstep(0.06, 0.5, w.y) * (0.28 + sun * 1.5) + vec3(0.5, 0.9, 0.85) * sun * 0.35; }
    gl_FragColor = vec4(duskOf(color, dim), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
