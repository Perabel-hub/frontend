import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";

/** What lies flat on the board. Each is a formula in units of the table, so its edge is sharp from everywhere. */
const looks = ["shade", "slab", "ring", "hint", "mark", "from", "slot", "outline", "spread", "gold", "pulse", "turn", "pool"] as const;
export type SignLook = (typeof looks)[number];
const vertex = /* glsl */ `
attribute vec4 place, tone, more, rest; varying vec2 p; varying vec4 vTone, vMore, vRest; varying vec2 half_;
void main() {
  half_ = vec2(place.w, more.y); p = position.xy * half_; vTone = tone; vMore = more; vRest = rest; float c = cos(rest.x), s = sin(rest.x);
  // Like the walls: turned from left and right towards the far side.
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + p.x * c + p.y * s, place.y, place.z - p.x * s + p.y * c, 1.0);
}`;
const fragment = /* glsl */ `
varying vec2 p; varying vec4 vTone, vMore, vRest; varying vec2 half_; ${noise}
float box(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float line(float d, float wide, float w) { return 1.0 - smoothstep(wide, wide + w, abs(d)); }
void main() {
  int look = int(vMore.x + 0.5); float u = vMore.z, v = vMore.w, r = length(p), way = atan(p.y, p.x), w = max(fwidth(p.x), fwidth(p.y)) * 1.2 + 1e-5, a = 0.0, shine = vRest.y; vec3 c = vTone.rgb;
  if (look == 0) { float d = r / half_.x; a = (1.0 - smoothstep(1.0 - u, 1.0, d)); a *= a; }
  else if (look == 1) { float d = box(p, half_ - u, min(u, 0.05)); a = 1.0 - smoothstep(-u * 0.6, u, d); }
  else if (look == 2) {
    // A thin ring with a light that goes round it
    float d = r - half_.x * 0.84, glint = pow(0.5 + 0.5 * cos(way - u), 10.0); a = line(d, 0.02, w) * (0.72 + 0.28 * glint) + exp(-abs(d) * 34.0) * (0.16 + 0.3 * glint) * smoothstep(half_.x, half_.x * 0.9, r); c = mix(c, vec3(1.0, 0.9, 0.66), glint * 0.75);
  } else if (look == 3) {
    // Where the pawn may go: a worn coin of light in the wood
    float d = r - half_.x * 0.62; a = 0.3 * (1.0 - smoothstep(-0.03, 0.05, d)) + line(d, 0.017, w) * 0.95 + 0.2 * exp(-max(d, 0.0) * 16.0) * step(0.0, d); a *= smoothstep(half_.x, half_.x * 0.93, r);
  } else if (look == 4) {
    // The last move: a fine frame let into the block, and a breath of the player's colour
    float d = box(p, half_ * 0.86, 0.05); a = max(line(d, 0.017, w), (1.0 - smoothstep(-w, w, d)) * 0.3); c = mix(c, vec3(0.99, 0.84, 0.52), 0.25 * line(d, 0.017, w));
  } else if (look == 5) {
    // Where it came from: the corners of that frame, and a small arrow towards where it went
    vec2 q = abs(p); float d = box(p, half_ * 0.86, 0.05), corner = step(half_.x * 0.5, min(q.x, q.y)); a = line(d, 0.013, w) * corner * 0.85;
    vec2 k = vec2(cos(-u) * p.x - sin(-u) * p.y, sin(-u) * p.x + cos(-u) * p.y); float s = half_.x; vec2 t = k - vec2(s * 0.2, 0.0); float head = max(abs(t.x + abs(t.y) * 0.9) * 0.74, abs(t.y) - s * 0.25), stem = max(abs(k.y), abs(k.x + s * 0.06) - s * 0.25);
    a = max(a, (1.0 - smoothstep(0.02, 0.02 + w, min(head, stem))) * 0.8); a += 0.1 * (1.0 - smoothstep(-w, w, d));
  } else if (look == 6) {
    // A crossing where a wall may stand: a small stud of light in the groove
    float d = r - half_.x * 0.3; a = (1.0 - smoothstep(-w, w, d)) * 0.85 + 0.16 * exp(-max(d, 0.0) * 18.0) * step(0.0, d) * smoothstep(half_.x, half_.x * 0.7, r); a *= 0.9 + 0.1 * u;
  } else if (look == 7) { vec2 b = half_ - 0.07; float d = box(p, b, 0.035); a = line(d - 0.022, 0.014, w) + 0.26 * exp(-abs(d - 0.02) * 24.0) + 0.16 * (1.0 - smoothstep(-w, w, d)); a *= smoothstep(0.07, 0.045, d); }
  else if (look == 8) {
    // Light that runs from the middle of a new wall to its ends, close to its foot
    vec2 b = half_ - 0.3; float d = box(p, b, 0.03), upto = u * (half_.x + 0.1), head = exp(-pow((abs(p.x) - upto) * 5.0, 2.0)); a = exp(-max(d, 0.0) * 13.0) * (0.35 + 1.2 * head) * (1.0 - smoothstep(upto, upto + 0.12, abs(p.x))) * smoothstep(0.3, 0.2, d);
  } else if (look == 9) {
    // A cell of the goal that has lit up
    float d = box(p, half_ * 0.92, 0.05), run = exp(-pow((p.x / half_.x - u * 2.6 + 1.3) * 2.2, 2.0)); a = (1.0 - smoothstep(-w, w, d)) * (0.3 + 0.18 * smoothstep(-half_.x * 0.7, 0.0, d) + 0.34 * run) + line(d, 0.016, w) * 0.95 + 0.0; c = mix(c, vec3(1.0, 0.82, 0.46), max(line(d, 0.016, w), 0.35 * run));
  } else if (look == 10) { float front = u * half_.x, off = r - front; a = exp(-pow(max(off, 0.0) * 16.0, 2.0)) * exp(min(off, 0.0) * 7.0 / half_.x) * (0.75 + 0.25 * noise3(vec3(way * 2.0, r * 3.0, v))) * smoothstep(half_.x, half_.x * 0.9, r); }
  else if (look == 11) {
    // Another press turns the wall: two arrows round a dark coin
    float s = half_.x, d = r - s * 0.86; vec2 q = way < 0.0 ? -p : p; float at = way < 0.0 ? way + 3.14159 : way, arc = max(abs(length(q) - s * 0.46), s * 0.5 * max(0.0, max(0.5 - at, at - 2.5))), ink = 1.0 - smoothstep(s * 0.065, s * 0.065 + w, arc);
    vec2 tip = vec2(cos(2.62), sin(2.62)) * s * 0.46, dir = normalize(vec2(-sin(2.62), cos(2.62))), t = q - tip; float l = dot(t, dir), o = abs(dot(t, vec2(-dir.y, dir.x))); ink = max(ink, step(-s * 0.05, l) * (1.0 - smoothstep(0.0, w, o - (s * 0.2 - l * 0.85))) * step(l, s * 0.24));
    a = (1.0 - smoothstep(-w, w, d)); c = mix(vec3(0.045, 0.02, 0.009), vec3(0.98, 0.83, 0.52), max(ink, line(d + s * 0.05, s * 0.035, w))); a *= 0.93;
  } else { float fall = max(0.0, 1.0 - r / half_.x); a = fall * fall * (0.5 + 0.5 * fall); }
  a = min(a, 1.0) * vTone.a; if (a < 0.003) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // With shine it adds its light to the wood, without it covers the wood.
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - shine));
}`;
type Sign = {
  /** Half its width, and half its depth when that is different. */
  size: number; deep?: number; color?: number | string | THREE.Color; alpha?: number; /** Two numbers that mean something else for each look. */ u?: number; v?: number; yaw?: number; /** From 0, which covers, to 1, which only adds light. */ shine?: number;
};
/** All signs, told anew for each picture and drawn in one call, in the order in which they were told. */
export function createSigns(parent: THREE.Object3D, most = 200, order = 2) {
  const quad = new THREE.InstancedBufferGeometry(), part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(name, made); return made; };
  quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 2, 1, 0, 3, 2]);
  const parts = [part("place"), part("tone"), part("more"), part("rest")], [place, tone, more, others] = parts, tint = new THREE.Color();
  quad.instanceCount = 0;
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const mesh = new THREE.Mesh(quad, material);
  mesh.frustumCulled = false; mesh.renderOrder = order; mesh.userData.unlit = mesh.userData.moves = true;
  parent.add(mesh);
  return {
    begin() { quad.instanceCount = 0; },
    draw(look: SignLook, x: number, y: number, z: number, { size, deep = size, color = 0x0a0402, alpha = 1, u = 0, v = 0, yaw = 0, shine = 0 }: Sign) {
      const i = quad.instanceCount;
      if (i >= most || alpha <= 0.004 || size <= 0) return;
      quad.instanceCount++; tint.set(color);
      place.setXYZW(i, x, y + i * 1e-5, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXYZW(i, looks.indexOf(look), deep, u, v); others.setXYZW(i, yaw, shine, 0, 0);
    },
    end() { for (const one of parts) { one.clearUpdateRanges(); one.addUpdateRange(0, quad.instanceCount * 4); one.needsUpdate = true; } },
    dispose() { mesh.removeFromParent(); quad.dispose(); material.dispose(); },
  };
}
export type Signs = ReturnType<typeof createSigns>;
