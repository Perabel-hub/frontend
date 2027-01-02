import * as THREE from "three";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** How the signs are written: gold leaf, red lacquer, ink, jade, pale platinum, violet and cold steel. */
export const INKS = {
  gold: { low: "#6e3c08", high: "#ffdc8c", edge: "#2a0f04", halo: "#ff9a2e", metal: 1 }, red: { low: "#5c0a08", high: "#e8382a", edge: "#1c0303", halo: "#ff3a1c", metal: 0.25 },
  ink: { low: "#050506", high: "#23242a", edge: "#000000", halo: "#c9b28a", metal: 0.1 }, jade: { low: "#0b4a34", high: "#a6f5c8", edge: "#03170f", halo: "#3fdc92", metal: 0.7 },
  pale: { low: "#8a7a5c", high: "#fffaf0", edge: "#33240e", halo: "#ffe9b0", metal: 0.9 }, violet: { low: "#3c1670", high: "#dcb4ff", edge: "#12041f", halo: "#9a4dff", metal: 0.7 },
  steel: { low: "#26343f", high: "#d5e8f2", edge: "#070c10", halo: "#69bfe0", metal: 0.9 }, teal: { low: "#0b4f4c", high: "#b6fff0", edge: "#021715", halo: "#2fd8c4", metal: 0.4 }, orange: { low: "#8a2a04", high: "#ffc06a", edge: "#240a02", halo: "#ff7a1e", metal: 0.5 },
  grey: { low: "#33363b", high: "#aeb3b8", edge: "#0c0d0f", halo: "#7e868e", metal: 0.1 }, ivory: { low: "#b9a77e", high: "#fff7e2", edge: "#2c2412", halo: "#e8cf94", metal: 0.3 }, foil: { low: "#7a3c06", high: "#f0b243", edge: "#1f0b03", halo: "#ff9a2e", metal: 1 },
} as const;
export type Ink = keyof typeof INKS;
const FONT = '"Noto Serif KR", "Batang", "Yu Mincho", "Hiragino Mincho ProN", Georgia, serif';

type Line = [number, number][];
/** The strokes of the two signs for riichi in the order in which a hand writes them, in a box from 0 to 1. */
const STROKES: Record<string, Line[]> = {
  立: [[[0.48, 0.06], [0.54, 0.2]], [[0.12, 0.27], [0.88, 0.25]], [[0.3, 0.38], [0.38, 0.76]], [[0.7, 0.36], [0.6, 0.78]], [[0.06, 0.88], [0.95, 0.86]]],
  直: [[[0.12, 0.17], [0.88, 0.15]], [[0.5, 0.04], [0.48, 0.28]], [[0.3, 0.32], [0.3, 0.76]], [[0.3, 0.32], [0.74, 0.32], [0.74, 0.76]], [[0.32, 0.46], [0.72, 0.46]], [[0.32, 0.6], [0.72, 0.6]], [[0.32, 0.74], [0.72, 0.74]], [[0.1, 0.34], [0.12, 0.92], [0.94, 0.9]]],
};
/** When a brush comes to this place of a sign, from 0 to 1. */
function timeOf(strokes: Line[], x: number, y: number) {
  let best = 9, when = 0;
  strokes.forEach((line, n) => {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), far = (x - ax - dx * u) ** 2 + (y - ay - dy * u) ** 2;
      if (far < best) { best = far; when = (n + (i - 1 + u) / (line.length - 1)) / strokes.length; }
    }
  });
  return when;
}
/** Three soft passes over a picture of one channel. */
function blur(from: Float32Array, w: number, h: number, r: number) {
  let a = from, b = new Float32Array(from.length); const wide = r * 2 + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { let sum = 0; for (let x = -r; x < w; x++) { if (x + r < w) sum += a[y * w + x + r]; if (x - r - 1 >= 0) sum -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = sum / wide; } }
    const c = pass ? a : new Float32Array(from.length);
    for (let x = 0; x < w; x++) { let sum = 0; for (let y = -r; y < h; y++) { if (y + r < h) sum += b[(y + r) * w + x]; if (y - r - 1 >= 0) sum -= b[(y - r - 1) * w + x]; if (y >= 0) c[y * w + x] = sum / wide; } }
    a = c; if (!pass) b = new Float32Array(from.length);
  }
  return a;
}
type Painted = { data: Uint8Array<ArrayBuffer>; w: number; h: number; wide: number; tall: number };
/** The words that were painted last. Painting one takes longer than a frame, so what is known to come is painted while nothing else happens. */
const painted = new Map<string, Painted>(), queue: [text: string, letter: number, stack: boolean, font: string][] = []; let busy = false;
function paint(text: string, letter: number, stack: boolean, font: string) {
  const key = `${text}/${letter}/${stack}/${font}`, word = painted.get(key) ?? paintWord(text, letter, stack, font);
  painted.delete(key); painted.set(key, word); if (painted.size > 28) painted.delete(painted.keys().next().value!);
  return word;
}
function paintNext() {
  const next = queue.shift(); busy = !!next; if (!next) return;
  if (!painted.has(next.join("/"))) paint(...next);
  (globalThis.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 60)))(paintNext, { timeout: 1500 });
}
function paintWord(text: string, letter: number, stack: boolean, family: string): Painted {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d", { willReadFrequently: true })!, signs = [...text], font = `900 ${letter}px ${family}`, pad = Math.round(letter * 0.42);
  c.font = font;
  const widths = signs.map((sign) => Math.max(letter * 0.3, c.measureText(sign).width)), across = stack ? Math.max(...widths) : widths.reduce((a, b) => a + b, 0);
  const w = canvas.width = Math.ceil(across + pad * 2), h = canvas.height = Math.ceil(letter * (stack ? signs.length : 1) * 1.08 + pad * 2);
  c.font = font; c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
  const boxes: [number, number, number][] = []; let x = pad;
  signs.forEach((sign, i) => { const at: [number, number, number] = stack ? [w / 2, pad + letter * (i + 0.5) * 1.08, widths[i]] : [x + widths[i] / 2, h / 2, widths[i]]; boxes.push(at); c.fillText(sign, at[0], at[1] + letter * 0.03); x += widths[i]; });
  const seen = c.getImageData(0, 0, w, h).data, sharp = new Float32Array(w * h), data = new Uint8Array(w * h * 4);
  for (let i = 0; i < sharp.length; i++) sharp[i] = seen[i * 4 + 3] / 255;
  const near = blur(sharp, w, h, Math.round(letter * 0.035)), far = blur(sharp, w, h, Math.round(letter * 0.15));
  // Which sign a column belongs to, or a row when they stand on each other.
  const owner = Uint8Array.from({ length: stack ? h : w }, (_, at) => { let n = 0; for (let j = 1; j < boxes.length; j++) if (Math.abs(at - boxes[j][stack ? 1 : 0]) < Math.abs(at - boxes[n][stack ? 1 : 0])) n = j; return n; });
  const drawn = signs.map((sign) => STROKES[sign]), count = signs.length;
  for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
    const i = y * w + px, o = ((h - 1 - y) * w + px) * 4; if (far[i] < 0.002) continue;
    data[o] = sharp[i] * 255; data[o + 1] = near[i] * 255; data[o + 2] = far[i] * 255;
    const n = owner[stack ? y : px], box = boxes[n], u = (px - box[0]) / Math.max(box[2], letter * 0.6) + 0.5, v = (y - box[1]) / letter + 0.5, strokes = drawn[n], own = strokes ? timeOf(strokes, u, v) : u * 0.42 + v * 0.58;
    data[o + 3] = Math.max(0, Math.min(1, (n + Math.max(0, Math.min(1, own))) / count)) * 255;
  }
  return { data, w, h, wide: w / letter, tall: h / letter };
}
function mapOf({ data, w, h }: Painted) {
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}
const fragment = /* glsl */ `
varying vec2 at; uniform sampler2D map; uniform vec3 low, high, edge, halo; uniform vec2 box; uniform float metal, shown, gone, sweep, glow, alpha, time, wet; ${fxNoise}
void main() {
  vec4 m = texture2D(map, at); vec2 p = at * box, px = 1.5 / vec2(textureSize(map, 0));
  // A dry brush leaves streaks at the end of a stroke, and its edge is never straight.
  float dry = fxNoise(vec2(p.x * 5.0, p.y * 46.0)), when = m.a + (fxFbm(p * 9.0) - 0.5) * 0.12, drawn = smoothstep(when, when + 0.05, shown * 1.16);
  float streak = mix(1.0, smoothstep(0.08, 0.4, dry + m.g * 0.9), wet);
  float burn = fxFbm(p * 5.0 + 3.0) * 0.8 + fxNoise(p * 24.0) * 0.2, left = smoothstep(gone * 1.25 - 0.14, gone * 1.25 - 0.02, burn), line = left * (1.0 - smoothstep(0.0, 0.16, burn - gone * 1.25 + 0.06)) * step(0.001, gone);
  float body = smoothstep(0.35, 0.62, m.r) * drawn * streak * left, rim = smoothstep(0.16, 0.5, m.g) * drawn * left;
  vec2 slope = vec2(texture2D(map, at + vec2(px.x, 0.0)).g - texture2D(map, at - vec2(px.x, 0.0)).g, texture2D(map, at + vec2(0.0, px.y)).g - texture2D(map, at - vec2(0.0, px.y)).g) * 4.2;
  slope += (vec2(fxNoise(p * 30.0), fxNoise(p * 30.0 + 9.0)) - 0.5) * 0.35 * metal;
  vec3 n = normalize(vec3(-slope, 1.0)), lamp = normalize(vec3(-0.45, 0.75, 0.6));
  float lit = dot(n, lamp) * 0.5 + 0.5, sky = 0.5 + 0.5 * sin(n.y * 5.0 + p.y * 2.4 + n.x * 2.0), shiny = pow(max(0.0, dot(reflect(-lamp, n), vec3(0.0, 0.0, 1.0))), 18.0);
  vec3 color = mix(low, high, clamp(mix(lit * 0.9 + m.g * 0.25, lit * 0.45 + sky * 0.62, metal), 0.0, 1.0)) + high * shiny * (0.35 + metal * 0.9);
  float run = exp(-fxSquare((p.x + p.y * 0.5 - sweep * (box.x + box.y)) * 3.4)); color += mix(high, vec3(1.0), 0.3) * run * (0.25 + 0.4 * metal) * step(0.001, sweep) * step(sweep, 0.999);
  color = mix(edge, color, smoothstep(0.3, 0.75, m.r)); color += (halo * 1.6 + high) * line * 2.4;
  float cover = max(body, rim * 0.82), air = m.b * m.b * drawn * (1.0 - gone) * glow;
  gl_FragColor = vec4((color * body + edge * (cover - body)) * alpha + halo * air * alpha * (1.0 - cover * 0.7), 1.0);
  ${fxOut}
  gl_FragColor.a = cover * alpha;
}`;
export type Pose = { at: THREE.Vector3; /** How high one sign is. */ high: number; turn?: THREE.Quaternion; /** Leans in its own plane. */ lean?: number; shown?: number; gone?: number; sweep?: number; glow?: number; alpha?: number; wide?: number };

/** Words written with a brush. Each text is painted once, before it is needed. A letter of its own has to be loaded before that. */
export function createBrush(parent: THREE.Object3D, letter: number, order = 11, font = FONT) {
  const plane = new THREE.PlaneGeometry(1, 1), made = new Map<string, { mesh: THREE.Mesh; u: Record<string, THREE.IUniform>; wide: number; tall: number; used: boolean }>(), time = { value: 0 }, lean = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1), none = new THREE.Quaternion();
  function write(text: string, ink: Ink, { stack = false, wet = 1 } = {}) {
    const key = `${text}/${ink}/${stack}`; let word = made.get(key);
    if (word) return word;
    const sign = paint(text, letter, stack, font), { wide, tall } = sign, { low, high, edge, halo, metal } = INKS[ink];
    const u: Record<string, THREE.IUniform> = { map: { value: mapOf(sign) }, low: { value: new THREE.Color(low) }, high: { value: new THREE.Color(high) }, edge: { value: new THREE.Color(edge) }, halo: { value: new THREE.Color(halo) }, box: { value: new THREE.Vector2(wide, tall) }, metal: { value: metal }, shown: { value: 0 }, gone: { value: 0 }, sweep: { value: 0 }, glow: { value: 0 }, alpha: { value: 1 }, time, wet: { value: wet } };
    const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    const mesh = new THREE.Mesh(plane, material); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.userData.unlit = mesh.userData.moves = true; parent.add(mesh);
    made.set(key, word = { mesh, u, wide, tall, used: false });
    return word;
  }
  return {
    /** Gets a word ready. */
    write(text: string, ink: Ink, more?: { stack?: boolean; wet?: number }) { const { wide, tall } = write(text, ink, more); return { wide, tall }; },
    /** Paints words that may be needed soon, one at a time while the page is idle. */
    later(texts: string[], stack = false) { queue.push(...texts.map((text): [string, number, boolean, string] => [text, letter, stack, font])); if (!busy) { busy = true; setTimeout(paintNext, 300); } },
    begin(now: number) { time.value = now; for (const word of made.values()) word.used = false; },
    draw(text: string, ink: Ink, { at, high, turn = none, lean: by = 0, shown = 1, gone = 0, sweep = 0, glow = 0.6, alpha = 1, wide = 1 }: Pose, more?: { stack?: boolean; wet?: number }) {
      if (!text || shown <= 0 || gone >= 1 || alpha <= 0.004) return;
      const word = write(text, ink, more), { mesh, u } = word;
      word.used = true; mesh.position.copy(at); mesh.quaternion.copy(turn).multiply(lean.setFromAxisAngle(front, by)); mesh.scale.set(high * word.wide * wide, high * word.tall, 1);
      u.shown.value = shown; u.gone.value = gone; u.sweep.value = sweep; u.glow.value = glow; u.alpha.value = alpha;
    },
    end() { for (const word of made.values()) word.mesh.visible = word.used; },
    /** Throws away every word, such as those of a scene that is over. */
    clear() { for (const { mesh, u } of made.values()) { mesh.removeFromParent(); (mesh.material as THREE.Material).dispose(); (u.map.value as THREE.Texture).dispose(); } made.clear(); },
    dispose() { this.clear(); plane.dispose(); },
  };
}
export type Brush = ReturnType<typeof createBrush>;
