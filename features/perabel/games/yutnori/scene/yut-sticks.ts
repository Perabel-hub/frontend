import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** Half the length and the half width of a stick, and how far its flat side is above the middle of its weight. The recorded throws were made with the same. */
export const LONG = 0.875, WIDE = 0.215, FLAT = 0.1153, LOW = -0.1555;
/** How one stick is drawn. */
export type Stick = { at: THREE.Vector3; turn: THREE.Quaternion; /** A shine round its edge, gold light on its upper side, and how high the floor is below it. */ rim: number; gold: number; floor: number; seen: number };

/** A split round stick: a level side with rubbed edges and a round one, and ends that grow thinner. */
function shape(simple: boolean) {
  const arc = simple ? 10 : 22, across: [number, number][] = [], stations = [-1, -0.985, -0.95, -0.86, -0.7, -0.35, 0, 0.35, 0.7, 0.86, 0.95, 0.985, 1], rim = 0.03;
  // Round side from the right over the bottom to the left, then the two rubbed edges and the level side
  for (let i = 0; i <= arc; i++) { const a = -Math.PI * i / arc; across.push([Math.cos(a) * WIDE, Math.sin(a) * (-LOW + FLAT - rim) + FLAT - rim]); }
  for (let i = 1; i <= 3; i++) { const a = i / 3 * Math.PI / 2; across.push([-WIDE + rim * (1 - Math.cos(a)), FLAT - rim + rim * Math.sin(a)]); }
  across.push([0, FLAT]);
  for (let i = 0; i <= 3; i++) { const a = (1 - i / 3) * Math.PI / 2; across.push([WIDE - rim * (1 - Math.cos(a)), FLAT - rim + rim * Math.sin(a)]); }
  const n = across.length, at: number[] = [], index: number[] = [];
  const thin = (s: number) => { const u = Math.abs(s); return u > 0.94 ? 0.9 - 0.16 * ((u - 0.94) / 0.06) ** 2 : 1 - 0.1 * Math.max(0, (u - 0.45) / 0.49) ** 2; };
  for (const s of stations) for (const [x, y] of across) at.push(x * thin(s), y * thin(s), s * LONG);
  for (let k = 0; k < stations.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; index.push(a, a + n, b, b, a + n, b + n); }
  for (const [k, s] of [[0, -1], [stations.length - 1, 1]]) { const first = at.length / 3; for (const [x, y] of across) at.push(x * thin(s), y * thin(s), s * LONG); const middle = at.length / 3; at.push(0, -0.02, s * LONG * 1.004); for (let i = 0; i < n; i++) { const a = first + i, b = first + (i + 1) % n; if (k) index.push(a, middle, b); else index.push(b, middle, a); } }
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); made.setIndex(index); made.computeVertexNormals();
  return made;
}

const given = "varying vec3 vAt, vUp, vEye; varying vec4 vKind, vShow;";
const face = /* glsl */ `
uniform float fine, sweep; uniform vec3 gold; float stickHigh, flatHere, inkHere, redHere, goldHere, endHere, polish;
${noise}
float barAt(vec2 p, vec2 a, vec2 b) { vec2 w = b - a, q = p - a; return length(q - w * clamp(dot(q, w) / dot(w, w), 0.0, 1.0)); }
/** A cross that was cut with two strokes of a knife. */
float crossAt(vec2 p, float r) { return min(barAt(p, vec2(-r, -r * 1.15), vec2(r, r * 1.15)), barAt(p, vec2(-r, r * 1.15), vec2(r, -r * 1.15))); }`;
const colour = /* glsl */ `
{
  float luck = vKind.x, marked = vKind.y; vec3 up = normalize(vUp); endHere = smoothstep(0.55, 0.85, abs(up.z)); flatHere = smoothstep(0.86, 0.97, up.y) * (1.0 - endHere);
  // Each stick was split from another branch: the same rings run through its level side, its back and its ends.
  float turn = luck * 6.283; vec3 q = vAt; q.xy += vec2(0.05 * sin(turn), 0.11 + 0.05 * cos(turn)); q.x += 0.03 * sin(vAt.z * 2.1 + turn) + 0.012 * sin(vAt.z * 7.0 + turn * 3.0);
  float wave = noise3(vec3(q.xy * 5.0, q.z * 1.1) + luck * 37.0), rings = length(q.xy * vec2(1.0, 1.25)) * (46.0 + luck * 16.0) + wave * 2.1, ring = fract(rings), late = smoothstep(0.3, 0.84, ring) * smoothstep(1.0, 0.9, ring);
  float fibre = noise3(vec3(q.xy * 74.0, q.z * 2.6) + luck * 9.0), pore = smoothstep(0.66, 0.92, noise3(vec3(q.xy * 96.0, q.z * 6.0) + luck * 51.0)), cloud = noise3(vec3(q.xy * 3.0, q.z * 1.4) + luck * 77.0);
  // Level: birch that was split open, pale and silky. Round: the same wood, stained and polished by many hands.
  vec3 pale = mix(vec3(0.80, 0.585, 0.345), vec3(0.70, 0.475, 0.25), fract(luck * 3.7)), deep = mix(vec3(0.225, 0.088, 0.036), vec3(0.30, 0.125, 0.045), fract(luck * 5.3));
  vec3 open = pale * (0.9 + 0.2 * cloud); open = mix(open, pale * vec3(0.66, 0.52, 0.4), late * 0.42); open *= 0.94 + 0.12 * fibre; open = mix(open, pale * 0.45, pore * 0.28);
  vec3 back = deep * (0.78 + 0.5 * cloud); back = mix(back, deep * 0.5, late * 0.5); back *= 0.9 + 0.2 * fibre; back = mix(back, deep * 0.3, pore * 0.4);
  vec3 timber = mix(back, open, flatHere); timber = mix(timber, mix(pale * 0.62, pale * 0.34, late), endHere);
  // Rubbed edges are paler than the back and darker than the level side.
  float edge = smoothstep(0.2, 0.62, up.y) * (1.0 - flatHere) * (1.0 - endHere), touch = noise3(vec3(vAt.z * 9.0 + luck * 20.0, vAt.x * 14.0, 3.0));
  timber = mix(timber, mix(deep * 2.1, pale * 0.8, 0.62), edge * smoothstep(0.24, 0.62, touch) * 0.85);
  float worn = smoothstep(0.8, 1.0, abs(vAt.z) / ${LONG}) * smoothstep(0.4, 0.7, touch); timber = mix(timber, pale * 0.68, worn * 0.4 * (1.0 - flatHere));
  inkHere = redHere = goldHere = 0.0; float cut = 9.0; vec2 p = vec2(vAt.x, vAt.z);
  if (up.y < -0.1) {
    // Three crosses on the back. On the marked stick the middle one is red in a ring of gold.
    vec2 b = vec2(atan(vAt.x, -(vAt.y - 0.06)) * 0.17, vAt.z); float one = min(crossAt(b - vec2(0.0, 0.46), 0.082), crossAt(b + vec2(0.0, 0.46), 0.082)), mid = crossAt(b, 0.082), w = fwidth(mid) + 1e-4, rough = (touch - 0.5) * 0.012;
    cut = min(one, mid); inkHere = 1.0 - smoothstep(0.019 + rough - w, 0.019 + rough + w, cut);
    if (marked > 0.5) { redHere = (1.0 - smoothstep(0.019 - w, 0.019 + w, mid)); float r = abs(length(b) - 0.152); goldHere = 1.0 - smoothstep(0.011 - w, 0.011 + w, r); cut = min(cut, r); }
  } else if (flatHere > 0.01) {
    // Two fine lines and a small flower near each end are cut into the level side.
    vec2 e = vec2(p.x, abs(p.y)); float w = fwidth(p.y) + fwidth(p.x) + 1e-4, lines = min(abs(e.y - 0.755), abs(e.y - 0.715)), r = length(e - vec2(0.0, 0.6)), way = atan(e.x, e.y - 0.6), petal = abs(r - 0.036 - 0.032 * abs(cos(way * 2.0)));
    cut = min(lines + 0.004, min(petal + 0.002, abs(r - 0.012))); inkHere = (1.0 - smoothstep(0.0055, 0.0055 + w, cut)) * 0.8 * min(1.0, 0.011 / w);
    if (marked > 0.5) {
      // The stick that counts backwards: a red seal in a ring of gold, seen from far away
      float far = length(p), cross_ = crossAt(p, 0.058); w = fwidth(far) + 1e-4; redHere = 1.0 - smoothstep(0.136 - w, 0.136 + w, far); goldHere = max(1.0 - smoothstep(0.013 - w, 0.013 + w, abs(far - 0.155)), (1.0 - smoothstep(0.016 - w, 0.016 + w, cross_)) * redHere);
      inkHere *= 1.0 - redHere; cut = min(cut, min(abs(far - 0.136), cross_));
    }
  }
  timber = mix(timber, vec3(0.026, 0.012, 0.007), inkHere * (0.82 + 0.18 * fibre)); timber = mix(timber, vec3(0.46, 0.032, 0.018) * (0.82 + 0.3 * fibre), redHere); timber = mix(timber, gold * (0.8 + 0.3 * fibre), goldHere);
  // Scratches from all the stones and floors they have hit
  float line_ = floor(p.x * 90.0 + p.y * 7.0), scratch = step(0.93, hash12(vec2(line_, luck * 40.0))) * smoothstep(0.6, 0.68, noise3(vec3(line_ * 3.1, p.y * 2.4, luck * 9.0))) * fine; timber = mix(timber, timber * 1.35 + 0.02, scratch * 0.55 * (1.0 - goldHere));
  stickHigh = (fibre * 0.2 - late * 0.25 - pore * 0.45 - scratch * 0.5) * 0.0045 * fine - (1.0 - smoothstep(0.006, 0.03, cut)) * 0.016;
  // Less light reaches the cuts and the ends.
  timber *= 1.0 - 0.3 * (1.0 - smoothstep(0.014, 0.04, cut)) * (1.0 - redHere); timber *= 1.0 - 0.22 * endHere;
  polish = mix(0.36, 0.52, flatHere) + 0.1 * (cloud - 0.5) + 0.14 * late + 0.2 * pore + 0.3 * inkHere - 0.12 * goldHere + 0.3 * endHere;
  diffuseColor.rgb = timber * mix(vec3(0.5, 0.42, 0.36), vec3(0.74, 0.66, 0.58), max(flatHere, endHere));
}`;
const shine = /* glsl */ `
{
  float slope = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), pass = exp(-pow((vAt.z / ${LONG} - vShow.z) * 3.2, 2.0));
  totalEmissiveRadiance += gold * vShow.x * (slope * slope * 1.5 + 0.1) + mix(gold, vec3(1.0, 0.93, 0.78), 0.45) * vShow.y * (0.2 + 0.75 * pass) * (0.5 + 0.5 * max(0.0, normalize(vEye).y));
}`;

const shadeVertex = /* glsl */ `
attribute vec4 place, line; varying vec2 at; varying vec4 vLine; varying float high;
void main() {
  high = place.w; vLine = line; float wide = 0.34 + high * 0.55, half_ = line.z + wide; at = vec2(position.x * wide, position.y * half_);
  vec2 way = line.xy, side = vec2(way.y, -way.x), p = side * at.x + way * at.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + p.x + high * 0.34, place.y, place.z + p.y + high * 0.3, 1.0);
}`;
const shadeFragment = /* glsl */ `
varying vec2 at; varying vec4 vLine; varying float high; uniform float lamps;
void main() {
  float d = length(vec2(at.x, max(0.0, abs(at.y) - vLine.z * 0.94))), soft = 0.07 + high * 0.5, core = (1.0 - smoothstep(0.17 - soft * 0.35, 0.17 + soft, d)) / (1.0 + high * 2.6) * 0.62, touch = (1.0 - smoothstep(0.05, 0.3, d)) * 0.34 * exp(-high * 5.0);
  float a = (core * lamps + touch) * vLine.w; if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.03, 0.014, 0.008), a);
}`;

export type Sticks = ReturnType<typeof createSticks>;
/** The four sticks in one call, the trace of a fast one in another, and the soft shade below each of them, which grows wider and paler with its height. */
export function createSticks(stage: Stage, parent: THREE.Object3D, gold: THREE.Color) {
  const { graphics, compact } = stage, GHOSTS = graphics.colorGrade ? 3 : 0, geometry = shape(compact && !graphics.colorGrade), many = 4;
  const part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, made); return made; };
  const kind = part("aKind"), show = part("aShow"), uniforms = { gold: { value: gold }, fine: { value: graphics.textures ? 1 : 0.5 }, sweep: { value: 0 } };
  for (let i = 0; i < many; i++) kind.setXYZW(i, 0.13 + i * 0.237, i ? 0 : 1, 0, 0);
  const material = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: graphics.textures ? 0.34 : 0, clearcoatRoughness: 0.3 }), "plain", { depth: 0 });
  material.userData.first = material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec4 aKind, aShow;\n${given}\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; vUp = normal; vKind = aKind; vShow = aShow; vEye = mat3(instanceMatrix) * normal;");
    shader.fragmentShader = `${given}\n${shader.fragmentShader}`.replace("void main() {", `${face}\nvoid main() {`)
      .replace("#include <map_fragment>", colour)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(polish, 0.2, 0.95);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = goldHere * 0.8;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; vec2 dh = vec2(dFdx(stickHigh), dFdy(stickHigh)); vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - grad); }`)
      .replace("#include <emissivemap_fragment>", shine)
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a += min(0.7, 0.35 * vShow.x + 0.4 * vShow.y);");
  };
  material.customProgramCacheKey = () => "yut stick";
  const mesh = new THREE.InstancedMesh(geometry, material, many); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.moves = true; parent.add(mesh); stage.own([material]);

  // What the eye keeps of a stick that spins fast: the same shape, thin as breath
  const veil = new THREE.InstancedBufferGeometry(); veil.index = geometry.index; veil.setAttribute("position", geometry.getAttribute("position")); veil.setAttribute("normal", geometry.getAttribute("normal"));
  const much = new THREE.InstancedBufferAttribute(new Float32Array(many * Math.max(1, GHOSTS)), 1).setUsage(THREE.DynamicDrawUsage); veil.setAttribute("aMuch", much);
  const air = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "attribute float aMuch; varying float vMuch; varying vec3 vN, vUp; void main() { vMuch = aMuch; vUp = normal; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "varying float vMuch; varying vec3 vN, vUp; void main() { float a = vMuch * (0.35 + 0.65 * abs(vN.z)); if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.20, 0.085, 0.036), vec3(0.66, 0.47, 0.27), smoothstep(0.5, 0.9, vUp.y)), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const ghosts = GHOSTS ? new THREE.InstancedMesh(veil, air, many * GHOSTS) : null; if (ghosts) { ghosts.count = 0; ghosts.frustumCulled = false; ghosts.renderOrder = 4; ghosts.userData.unlit = ghosts.userData.moves = true; parent.add(ghosts); }

  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 2, 1, 0, 3, 2]); quad.instanceCount = many;
  const place = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4).setUsage(THREE.DynamicDrawUsage), line = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute("place", place); quad.setAttribute("line", line);
  const under = new THREE.ShaderMaterial({ vertexShader: shadeVertex, fragmentShader: shadeFragment, uniforms: { lamps: { value: graphics.softShadows ? 0.35 : graphics.textures ? 0.55 : 0.6 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), shades = new THREE.Mesh(quad, under);
  shades.frustumCulled = false; shades.renderOrder = 1; shades.userData.unlit = shades.userData.moves = true; parent.add(shades);

  const matrix = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3(), way = new THREE.Vector3();
  let haunted = 0;
  return {
    mesh,
    begin() { haunted = 0; },
    /** A place where a stick has just been. */
    ghost(at: THREE.Vector3, turn: THREE.Quaternion, alpha: number) { if (!ghosts || haunted >= many * GHOSTS || alpha < 0.01) return; ghosts.setMatrixAt(haunted, matrix.compose(at, turn, one)); much.setX(haunted++, alpha); },
    lay(all: readonly Stick[], sweep: number) {
      all.forEach(({ at, turn, rim, gold: lit, floor, seen }, i) => {
        mesh.setMatrixAt(i, matrix.compose(at, turn, size.setScalar(Math.max(1e-4, seen)))); show.setXYZW(i, rim, lit, sweep, 0);
        way.set(0, 0, 1).applyQuaternion(turn); const flat = Math.hypot(way.x, way.z) || 1e-4;
        place.setXYZW(i, at.x, floor + 0.006 + i * 2e-5, at.z, Math.max(0, at.y - floor - 0.13 - Math.abs(way.y) * LONG * 0.6)); line.setXYZW(i, way.x / flat, way.z / flat, LONG * flat, seen);
      });
      mesh.instanceMatrix.needsUpdate = show.needsUpdate = place.needsUpdate = line.needsUpdate = true;
      if (ghosts) { ghosts.count = haunted; if (haunted) ghosts.instanceMatrix.needsUpdate = much.needsUpdate = true; }
    },
    dispose() { mesh.dispose(); ghosts?.dispose(); air.dispose(); veil.dispose(); under.dispose(); },
  };
}
