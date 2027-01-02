import * as THREE from "three";
import { fxNoise } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** What is drawn flat on the board. Each is a formula, so its edge is sharp at any size. */
const looks = ["dot", "frame", "alarm", "pool", "ring", "trace", "cross", "blade", "ink"] as const;
export type SignLook = (typeof looks)[number];
/** The end of a sign: its colour is shown as it was chosen. */
const out = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
const vertex = /* glsl */ `
attribute vec4 place, tone, more; varying vec2 at; varying vec4 vTone, vMore;
void main() { at = position.xy; vTone = tone; vMore = more; float c = cos(more.w), s = sin(more.w); vec2 p = vec2(at.x * c - at.y * s, at.x * s + at.y * c) * place.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + p.x, place.y, place.z + p.y, 1.0); }`;
const fragment = /* glsl */ `
varying vec2 at; varying vec4 vTone, vMore; ${fxNoise}
float octagon(vec2 p) { p = abs(p); return max(max(p.x, p.y), (p.x + p.y) * 0.70711); }
void main() {
  int look = int(vMore.x + 0.5); float r = length(at), o = octagon(at), w = fwidth(r) + 1e-4, a = 0.0, line = vMore.y, turn = vMore.z; vec3 tint = vTone.rgb;
  if (look == 0) {
    // Light that seems to come up through the wood, with a thin edge that keeps it readable on a small screen
    a = 0.5 * (1.0 - smoothstep(0.5, 0.78, r)) + 0.62 * (1.0 - smoothstep(0.045 - w, 0.045 + w, abs(r - 0.72))) + 0.14 * smoothstep(1.0, 0.72, r) * step(0.72, r); tint = mix(tint, tint * 1.5 + 0.08, 1.0 - smoothstep(0.0, 0.5, r));
  } else if (look == 1) {
    // The outline of a piece, with a dark edge on both sides that lifts it off the wood
    float d = abs(o - 0.84), core = 1.0 - smoothstep(line - w, line + w, d), dark = 1.0 - smoothstep(line, line + 0.075, d); a = max(core, dark * 0.55); tint = mix(vec3(0.03, 0.012, 0.005), tint, core);
  } else if (look == 2) {
    float d = abs(o - 0.8); a = (1.0 - smoothstep(line - w, line + w, d)) + 0.5 * exp(-d * 9.0) * smoothstep(1.0, 0.9, r) + 0.2 * smoothstep(0.9, 0.3, o); tint *= 1.0 + 0.5 * (1.0 - smoothstep(0.0, line, d));
  } else if (look == 3) { float fall = max(0.0, 1.0 - r); a = fall * fall * (0.55 + 0.45 * fall); }
  else if (look == 4) a = (1.0 - smoothstep(line - w, line + w, abs(r - 0.86))) + 0.3 * exp(-abs(r - 0.86) * 16.0) * smoothstep(1.0, 0.95, r);
  else if (look == 5) {
    // Where a piece came from: the corners of its outline only
    float way = abs(fract(atan(at.y, at.x) / 6.28318 * 4.0 + 0.5) - 0.5), d = abs(o - 0.84), core = (1.0 - smoothstep(line - w, line + w, d)) * smoothstep(0.17, 0.2, way), dark = (1.0 - smoothstep(line, line + 0.09, d)) * smoothstep(0.14, 0.2, way); a = max(core, dark * 0.5); tint = mix(vec3(0.03, 0.012, 0.005), tint, core);
  } else if (look == 6) { vec2 q = abs(at); float far = clamp(dot(q, vec2(0.7071)), 0.0, 0.76), d = length(q - vec2(0.7071) * far), fw = fwidth(d) + 1e-4, rough = (fxNoise(at * 7.0) - 0.5) * 0.07; a = 1.0 - smoothstep(0.13 + rough - fw, 0.13 + rough + fw, d); }
  else if (look == 7) {
    // A half moon that a blade leaves in the air. turn is how far it has been drawn
    float way = atan(at.y, at.x) / 3.14159, upto = 0.62 - turn * 1.45, thick = 0.24 * pow(max(0.0, cos(way * 1.5708)), 1.5), d = abs(r - 0.78 + thick * 0.3), lit = smoothstep(upto - 0.06, upto + 0.12, -way) * smoothstep(0.6, 0.36, abs(way));
    a = (exp(-d * d / (thick * thick * 0.05 + 1e-4)) + 0.4 * exp(-d * d / (thick * thick * 0.5 + 1e-4))) * lit; tint = mix(tint, vec3(1.0, 0.97, 0.9), exp(-d * d / (thick * thick * 0.012 + 1e-4)) * 0.8);
  } else {
    // A drop of ink that runs into the wood: turn sets its shape, line how wide it has become
    float way = atan(at.y, at.x), rough = fxFbm(at * 2.6 + turn * 13.0), fine = fxFbm(at * 9.0 + turn * 5.0), d = r + (rough - 0.5) * 0.7 + (fine - 0.5) * 0.16; a = smoothstep(line, line - 0.14 - 0.2 * line, d) * (0.5 + 0.6 * rough); a += 0.28 * exp(-fxSquare((d - line + 0.07) * 22.0)); a *= smoothstep(1.0, 0.86, r);
  }
  a *= vTone.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, min(a, 1.0));${out}
}`;

/** All signs of the board, told anew whenever something about them changes and drawn in one call. */
export function createSigns(scene: THREE.Object3D, most = 90) {
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(name, made); return made; };
  const place = part("place"), tone = part("tone"), more = part("more"), tint = new THREE.Color();
  quad.instanceCount = 0;
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), mesh = new THREE.Mesh(quad, material);
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.unlit = mesh.userData.moves = true;
  scene.add(mesh);
  return {
    begin() { quad.instanceCount = 0; },
    /** `size` is half its width. The other numbers mean something else for each look. */
    draw(look: SignLook, { x, y, z }: { x: number; y: number; z: number }, size: number, color: number | THREE.Color, alpha = 1, line = 0.05, turn = 0, round = 0) {
      const i = quad.instanceCount;
      if (i >= most || alpha <= 0.004) return;
      quad.instanceCount++;
      tint.set(color);
      place.setXYZW(i, x, y, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXYZW(i, looks.indexOf(look), line, turn, round);
    },
    end() { place.needsUpdate = tone.needsUpdate = more.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); quad.dispose(); material.dispose(); },
  };
}
export type Signs = ReturnType<typeof createSigns>;

const strokeVertex = /* glsl */ `
uniform vec3 from, along; uniform float wide; varying vec2 at; varying float far;
void main() { at = vec2(position.x * 0.5 + 0.5, position.y); far = length(along); vec3 way = along / far; gl_Position = projectionMatrix * modelViewMatrix * vec4(from + along * (at.x * 1.08 - 0.04) + vec3(-way.z, 0.0, way.x) * position.y * wide, 1.0); }`;
const strokeFragment = /* glsl */ `
varying vec2 at; varying float far; uniform vec3 tone; uniform float grown, gone, alpha, seed, time, unit, wet; ${fxNoise}
void main() {
  // One stroke of a wet brush: full where it was set down, torn into hairs where it ran dry, with light at its tip
  float s = at.x * far / unit, side = at.y, sway = (fxNoise(vec2(s * 0.7, seed * 9.0)) - 0.5) * 0.3, body = mix(0.5 - 0.16 * at.x, 0.78 - 0.9 * fxSquare(fxSquare(at.x * 2.0 - 1.0)) * 0.6, wet) + 0.14 * (fxNoise(vec2(s * 1.6 + 4.0, seed * 5.0)) - 0.5), d = abs(side - sway);
  float hairs = fxNoise(vec2(s * 1.3 + seed * 7.0, side * 17.0 + seed * 31.0)), dry = smoothstep(0.1 + 0.55 * at.x - wet * 0.42, 0.42 + 0.5 * at.x - wet * 0.36, hairs + (1.0 - at.x) * 0.55), edge = smoothstep(body, body - 0.1, d + (hairs - 0.5) * 0.12);
  float drawn = smoothstep(grown + 0.02, grown - 0.03, at.x + (hairs - 0.5) * 0.06), left = smoothstep(gone * 1.3 - 0.25, gone * 1.3, fxFbm(vec2(s * 1.2, side * 1.5 + seed * 3.0)));
  float tip = exp(-fxSquare((at.x - grown) * far / unit * 1.7)) * step(grown, 1.0) * exp(-d * d * 5.0), vein = exp(-d * d * 60.0) * (0.55 + 0.45 * fxNoise(vec2(s * 3.0 - time * 7.0, 2.0)));
  float ink = edge * dry * drawn * left; vec3 color = mix(vec3(0.02, 0.012, 0.012), tone * 0.5, vein * 0.55 + 0.12); color = mix(color, tone * 1.5 + vec3(0.25, 0.16, 0.06), clamp(tip * 1.2, 0.0, 1.0));
  float a = clamp(ink * 0.8 + tip * 0.9, 0.0, 1.0) * alpha * smoothstep(0.0, 0.03 + 0.05 * wet, at.x + (hairs - 0.6) * 0.1 * wet);
  if (a < 0.004) discard;
  gl_FragColor = vec4(color, a);${out}
}`;
/** Strokes of ink that run over the board, such as from an attacker to the king. */
export function createStrokes(scene: THREE.Object3D, unit: number, most = 8) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); shape.setIndex([0, 1, 2, 0, 2, 3]);
  const all = Array.from({ length: most }, () => {
    const uniforms = { from: { value: new THREE.Vector3() }, along: { value: new THREE.Vector3(1, 0, 0) }, wide: { value: 0.3 }, tone: { value: new THREE.Color() }, grown: { value: 0 }, gone: { value: 0 }, alpha: { value: 0 }, seed: { value: 0 }, time: { value: 0 }, unit: { value: unit }, wet: { value: 0 } };
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ vertexShader: strokeVertex, fragmentShader: strokeFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.unlit = mesh.userData.moves = true;
    scene.add(mesh);
    return { mesh, uniforms };
  });
  let used = 0;
  return {
    begin() { used = 0; },
    draw(from: THREE.Vector3, to: THREE.Vector3, { tone, grown = 2, gone = 0, alpha = 1, seed = 0, time = 0, wide = 0.3, wet = 0 }: { tone: number | THREE.Color; grown?: number; gone?: number; alpha?: number; seed?: number; time?: number; wide?: number; /** How much ink the brush holds: 1 covers the wood up to its end. */ wet?: number }) {
      if (used >= most || alpha <= 0.004 || grown <= 0 || gone >= 1) return;
      const { mesh, uniforms: u } = all[used++];
      mesh.visible = true; u.from.value.copy(from); u.along.value.copy(to).sub(from); u.tone.value.set(tone); u.grown.value = grown; u.gone.value = gone; u.alpha.value = alpha; u.seed.value = seed; u.time.value = time; u.wide.value = wide * unit; u.wet.value = wet;
    },
    end() { for (let i = used; i < most; i++) all[i].mesh.visible = false; },
    dispose() { shape.dispose(); for (const { mesh } of all) { mesh.removeFromParent(); (mesh.material as THREE.Material).dispose(); } },
  };
}
export type Strokes = ReturnType<typeof createStrokes>;
