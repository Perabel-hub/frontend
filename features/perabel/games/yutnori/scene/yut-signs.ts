import * as THREE from "three";
import { ACROSS_ART, artOf, type Ornament } from "@/features/perabel/games/yutnori/scene/yut-ornaments";
import { fxNoise } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** What is drawn with light and gold over the board. Each is a formula or one of the painted patterns, so its edge stays sharp. */
const looks = ["art", "ring", "pool", "ripple", "goal", "dot", "ink", "rays", "wash", "swipe"] as const;
export type SignLook = (typeof looks)[number];
export type Sign = {
  /** Half of its width. */
  size: number; color: number | THREE.Color; alpha?: number;
  /** Which pattern `art` shows. */
  art?: Ornament;
  /** Without one it lies on the board. */
  turn?: THREE.Quaternion; /** Turned in its own plane. */ spin?: number; flip?: boolean;
  /** How far it has been drawn, from its middle outwards, and how much of it has crumbled away. */
  shown?: number; gone?: number;
  /** How thick a line is, as a part of the size. */
  line?: number;
  /** How dark the ink below a pattern is, which makes it readable on paper. */
  dark?: number;
  /** In front of everything. */
  over?: boolean;
};
const lying = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), none = new THREE.Quaternion();
const vertex = /* glsl */ `
attribute vec4 place, turn, tone, more, extra; varying vec2 at; varying vec4 vTone, vMore, vExtra;
void main() {
  at = position.xy; vTone = tone; vMore = more; vExtra = extra; float c = cos(more.w), s = sin(more.w); vec2 q = vec2(at.x * c - at.y * s, at.x * s + at.y * c) * place.w; q.y *= extra.y < 0.0 ? -1.0 : 1.0;
  vec3 p = vec3(q, 0.0), t = 2.0 * cross(turn.xyz, p); p += turn.w * t + cross(turn.xyz, t); gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xyz + p, 1.0);
}`;
const fragment = /* glsl */ `
varying vec2 at; varying vec4 vTone, vMore, vExtra; uniform sampler2D art; uniform float time; ${fxNoise}
void main() {
  int look = int(vMore.x + 0.5); float r = length(at), w = fwidth(r) + 1e-4, a = 0.0, shown = vMore.z, gone = vExtra.x, line = vExtra.z, dark = vExtra.w, way = atan(at.y, at.x); vec3 tint = vTone.rgb;
  float burn = gone > 0.0 ? fxFbm(at * 3.2 + vMore.y * 3.0) * 0.8 + 0.2 * fxNoise(at * 19.0) : 1.0, left = smoothstep(gone * 1.3 - 0.16, gone * 1.3, burn);
  if (look == 0) {
    float n = floor(vMore.y + 0.5); vec2 uv = clamp(vec2(at.x, -at.y) * 0.47 + 0.5, 0.004, 0.996), m = texture2D(art, (vec2(mod(n, ${ACROSS_ART}.0), floor(n / ${ACROSS_ART}.0)) + uv) / ${ACROSS_ART}.0).rg;
    // It grows out of its middle and a little round it, as a hand would draw it, with a bright edge where it grows.
    float when = r * 0.78 + 0.22 * fract(way / 6.28318 + r * 0.6 + 0.25), drawn = smoothstep(when - 0.02, when + 0.05, shown * 1.1), tip = exp(-fxSquare((when - shown * 1.1) * 13.0)) * step(shown, 0.999);
    float body = smoothstep(0.34, 0.6, m.r) * drawn * left, soft = smoothstep(0.02, 0.5, m.g) * drawn * left, foil = 0.78 + 0.5 * fxNoise(at * 14.0) * fxNoise(at * 5.0 + 3.0) + 0.3 * m.g;
    tint = mix(vec3(0.04, 0.017, 0.007), tint * foil + tip * 0.8 * vTone.rgb, body); a = max(body, soft * dark) + soft * tip * 0.4;
  } else if (look == 1) {
    // A ring that lies round a piece: a clear line, a dark one beside it and light that fades outwards
    float d = abs(r - 0.8), core = 1.0 - smoothstep(line - w, line + w, d), shade = 1.0 - smoothstep(line, line + 0.07, d); a = max(core, shade * 0.45) + 0.34 * exp(-max(0.0, r - 0.8) * 13.0) * step(0.8, r) * smoothstep(1.0, 0.94, r); tint = mix(vec3(0.05, 0.02, 0.008), tint, max(core, step(0.8 + line, r)));
  } else if (look == 2) { float fall = max(0.0, 1.0 - r); a = fall * fall * (0.5 + 0.5 * fall); }
  else if (look == 3) {
    // A ripple as on water, a little broken by the fibres of the paper
    float rough = (fxNoise(vec2(way * 5.0, r * 3.0)) - 0.5) * 0.03, d = abs(r - 0.86 + rough); a = (1.0 - smoothstep(line * 0.35, line, d)) + 0.28 * smoothstep(0.3, 0.86, r) * step(r, 0.86); tint *= 0.9 + 0.3 * fxNoise(vec2(way * 9.0, 2.0));
  } else if (look == 4) {
    // Where a piece may go: eight petals of light in a ring, turning slowly
    float turn = way + time * 0.35, petal = abs(cos(turn * 4.0)), d = abs(r - 0.79), core = 1.0 - smoothstep(0.045 - w, 0.045 + w, d), leaf = 1.0 - smoothstep(-0.03, 0.03, abs(r - 0.57) - 0.1 * petal * step(0.5, petal)); leaf *= step(0.5, petal);
    a = max(max(core, leaf * 0.75), (1.0 - smoothstep(0.045, 0.13, d)) * 0.42) + 0.2 * (1.0 - smoothstep(0.2, 0.8, r)); tint = mix(vec3(0.06, 0.025, 0.01), tint, max(max(core, leaf), 1.0 - smoothstep(0.6, 0.72, r)));
  } else if (look == 5) { float core = 1.0 - smoothstep(0.42 - w, 0.42 + w, r), shade = 1.0 - smoothstep(0.42, 0.8, r); a = max(core, shade * 0.4); tint = mix(vec3(0.05, 0.02, 0.008), tint, core); }
  else if (look == 6) { float rough = fxFbm(at * 2.4 + vMore.y * 13.0), fine = fxFbm(at * 9.0 + vMore.y * 5.0), d = r + (rough - 0.5) * 0.7 + (fine - 0.5) * 0.18; a = smoothstep(shown, shown - 0.12 - 0.3 * shown, d) * (0.45 + 0.7 * rough) * smoothstep(1.0, 0.84, r) * left; }
  else if (look == 8) { vec2 q = abs(at); float far = max(q.x, q.y), cloud = fxFbm(at * 2.2 + time * 0.1); a = (1.0 - smoothstep(0.9, 1.0, far)) * (0.78 + 0.35 * cloud); }
  else if (look == 9) {
    // One broad stroke of ink behind a word: wet where it begins, and streaked where the brush runs dry
    vec2 q = vec2(at.x, at.y + 0.1 * sin(at.x * 2.2 + 0.6)); float hair = fxNoise(vec2(q.x * 2.2 + 5.0, q.y * 34.0)), fine = fxNoise(vec2(q.x * 7.0, q.y * 90.0)), dry = smoothstep(-0.2, 1.0, q.x), high = 0.34 + 0.05 * sin(q.x * 3.0 + 1.0) + (fxNoise(vec2(q.x * 6.0, 3.0)) - 0.5) * 0.07;
    float body = smoothstep(high, high - 0.05 - 0.08 * dry, abs(q.y) + (hair - 0.5) * 0.12 * dry), ends = smoothstep(-0.97, -0.84 + 0.12 * hair, q.x) * smoothstep(0.98, 0.7 - 0.3 * hair, q.x), drawn = smoothstep(shown * 2.2 - 1.05, shown * 2.2 - 1.2, q.x);
    a = body * ends * drawn * mix(1.0, smoothstep(0.22, 0.62, hair * 0.7 + fine * 0.4), dry * 0.9) * left;
  }
  else { float beams = pow(0.5 + 0.5 * sin(way * 11.0 + time * 0.5 + 2.0 * fxNoise(vec2(way * 2.0, 1.0))), 3.0); a = beams * smoothstep(1.0, 0.12, r) * smoothstep(0.0, 0.2, r) * 0.6; }
  a *= vTone.a; if (a < 0.004) discard;
  gl_FragColor = vec4(tint, min(a, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** All of them, told anew for every picture: one call for those among the pieces and one for those before them. */
export function createSigns(parent: THREE.Object3D, art: THREE.Texture, most = 120) {
  const corners = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3), uniforms = { art: { value: art }, time: { value: 0 } }, tint = new THREE.Color();
  const layers = [false, true].map((over) => {
    const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute("position", corners); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = 0;
    const [place, turn, tone, more, extra] = ["place", "turn", "tone", "more", "extra"].map((name) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(name, made); return made; });
    const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, depthTest: !over, side: THREE.DoubleSide, toneMapped: false }), mesh = new THREE.Mesh(quad, material);
    mesh.frustumCulled = false; mesh.renderOrder = over ? 10 : 2; mesh.userData.unlit = mesh.userData.moves = true; parent.add(mesh);
    return { quad, place, turn, tone, more, extra, material, mesh };
  });
  return {
    begin(seconds: number) { uniforms.time.value = seconds; for (const { quad } of layers) quad.instanceCount = 0; },
    draw(look: SignLook, { x, y, z }: { x: number; y: number; z: number }, { size, color, alpha = 1, art: pattern = "roundel", turn = lying, spin = 0, flip, shown = 1, gone = 0, line = 0.06, dark = 0.5, over }: Sign) {
      const layer = layers[over ? 1 : 0], i = layer.quad.instanceCount; if (i >= most || alpha <= 0.004 || size <= 0 || gone >= 1) return;
      layer.quad.instanceCount++; tint.set(color);
      layer.place.setXYZW(i, x, y, z, size); layer.turn.setXYZW(i, turn.x, turn.y, turn.z, turn.w); layer.tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); layer.more.setXYZW(i, looks.indexOf(look), look === "art" ? artOf(pattern) : spin, shown, spin); layer.extra.setXYZW(i, gone, flip ? -1 : 1, line, dark);
    },
    end() { for (const { quad, place, turn, tone, more, extra } of layers) if (quad.instanceCount) for (const part of [place, turn, tone, more, extra]) { part.clearUpdateRanges(); part.addUpdateRange(0, quad.instanceCount * 4); part.needsUpdate = true; } },
    dispose() { for (const { mesh, quad, material } of layers) { mesh.removeFromParent(); quad.dispose(); material.dispose(); } },
  };
}
export type Signs = ReturnType<typeof createSigns>;

/** Small tags of hanji with a word on them: what was thrown, what a way is made with, and how many pieces stand on each other. */
export function createTags(parent: THREE.Object3D, anisotropy: number, most = 12) {
  const shape = new THREE.PlaneGeometry(1, 1), maps = new Map<string, { map: THREE.Texture; wide: number }>();
  const all = Array.from({ length: most }, () => { const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); mesh.visible = false; mesh.renderOrder = 9; mesh.userData.unlit = mesh.userData.moves = true; parent.add(mesh); return mesh; });
  let used = 0;
  function paint(text: string, lit: boolean) {
    const key = `${text}/${lit}`, old = maps.get(key); if (old) return old;
    const h = 128, canvas = document.createElement("canvas"), c = canvas.getContext("2d")!, font = '900 78px "Noto Serif KR", "Batang", "Yu Mincho", Georgia, serif'; c.font = font; const w = canvas.width = Math.ceil(Math.max(h, c.measureText(text).width + 66)); canvas.height = h;
    c.beginPath(); const cut = 20, e = 6; c.moveTo(e + cut, e); c.lineTo(w - e - cut, e); c.quadraticCurveTo(w - e - cut, e + cut, w - e, e + cut); c.lineTo(w - e, h - e - cut); c.quadraticCurveTo(w - e - cut, h - e - cut, w - e - cut, h - e); c.lineTo(e + cut, h - e); c.quadraticCurveTo(e + cut, h - e - cut, e, h - e - cut); c.lineTo(e, e + cut); c.quadraticCurveTo(e + cut, e + cut, e + cut, e); c.closePath();
    c.fillStyle = lit ? "#7c1f14" : "#efe0bd"; c.fill(); c.lineWidth = 7; c.strokeStyle = lit ? "#f4cd76" : "#7a4a1e"; c.stroke();
    c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = lit ? "#fff1cc" : "#2c150a"; c.fillText(text, w / 2, h / 2 + 5);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; const made = { map, wide: w / h }; maps.set(key, made); return made;
  }
  return {
    begin() { used = 0; },
    draw(text: string, at: THREE.Vector3, high: number, { lit = false, alpha = 1, turn }: { lit?: boolean; alpha?: number; turn?: THREE.Quaternion } = {}) {
      const mesh = all[used]; if (!mesh || !text || alpha <= 0.01) return; used++; const { map, wide } = paint(text, lit), material = mesh.material;
      mesh.visible = true; mesh.position.copy(at); mesh.quaternion.copy(turn ?? (turn === undefined ? lying : none)); mesh.scale.set(high * wide, high, 1); material.opacity = alpha; if (material.map !== map) { const first = !material.map; material.map = map; if (first) material.needsUpdate = true; }
    },
    end() { for (let i = used; i < most; i++) all[i].visible = false; },
    dispose() { shape.dispose(); for (const mesh of all) { mesh.removeFromParent(); mesh.material.dispose(); } for (const { map } of maps.values()) map.dispose(); },
  };
}
export type Tags = ReturnType<typeof createTags>;
