import * as THREE from "three";
import { titleFragment, titleVertex } from "@/features/perabel/games/yacht/effects/shaders/hologram";

/** How the metal of letters looks: 0 gold, 1 glowing iron, 2 two metals in one, 3 electric, 4 a hologram. */
export type Finish = { way: 0 | 1 | 2 | 3 | 4; low: string; mid: string; high: string; aura: string };
export type Lettering = Finish & { text: string; /** The letters come one after the other instead of all at once. */ typed?: boolean };
/** How a line of letters is seen at one moment. */
export type Look = { at: THREE.Vector3; high: number; shown?: number; shine?: number; gone?: number; glow?: number; heat?: number; time: number };
const FONT = '900 100px "Arial Black", "Segoe UI Black", "Roboto Black", "SF Pro Display", "Pretendard", system-ui, sans-serif';

/** How far each place is from the nearest marked one, squared (Felzenszwalb and Huttenlocher). */
function distances(marked: (i: number) => boolean, w: number, h: number) {
  const all = new Float32Array(w * h), n = Math.max(w, h), line = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < all.length; i++) all[i] = marked(i) ? 0 : 1e9;
  const pass = (start: number, step: number, count: number) => {
    for (let q = 0; q < count; q++) line[q] = all[start + q * step];
    let k = 0;
    v[0] = 0; z[0] = -1e12; z[1] = 1e12;
    for (let q = 1; q < count; q++) {
      let s = 0;
      do { const r = v[k]; s = (line[q] + q * q - line[r] - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q; z[k] = s; z[k + 1] = 1e12;
    }
    k = 0;
    for (let q = 0; q < count; q++) { while (z[k + 1] < q) k++; const r = v[k]; all[start + q * step] = (q - r) * (q - r) + line[r]; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  return all;
}
/** Draws the letters and measures how deep inside or how far outside of them every place is. */
function cast(text: string, high: number, typed: boolean) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d", { willReadFrequently: true })!, k = high * 0.66 / 74;
  c.font = FONT;
  const tight = -3, widths = [...text].map((letter) => c.measureText(letter).width + tight), edge = high * 0.3, wide = widths.reduce((a, b) => a + b, 0);
  const w = canvas.width = Math.ceil(wide * k + edge * 2), h = canvas.height = Math.ceil(high * 1.3), order = new Uint8Array(w);
  c.font = FONT;
  c.textBaseline = "alphabetic";
  c.setTransform(k, 0, 0, k, edge, h * 0.5 + 36 * k);
  let x = 0;
  [...text].forEach((letter, i) => {
    c.fillText(letter, x, 0);
    for (let p = Math.max(0, Math.floor(edge + x * k)); p < w; p++) order[p] = typed ? Math.round(i / Math.max(1, text.length - 1) * 255) : 0;
    x += widths[i];
  });
  const ink = c.getImageData(0, 0, w, h).data, on = (i: number) => ink[i * 4 + 3] > 127, inner = distances((i) => !on(i), w, h), outer = distances(on, w, h);
  const data = new Uint8Array(w * h * 4), deep = high * 0.1, far = high * 0.3;
  for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
    const from = y * w + px, to = ((h - 1 - y) * w + px) * 4, soft = ink[from * 4 + 3] / 255;
    data[to] = Math.min(255, (Math.max(0, Math.sqrt(inner[from]) - 1 + soft) / deep) * 255);
    data[to + 1] = Math.min(255, Math.sqrt(outer[from]) / far * 255);
    data[to + 2] = order[px];
    data[to + 3] = 255;
  }
  const map = new THREE.DataTexture(data, w, h);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return { map, w, h };
}

/** Two lines of letters of metal, used again for every show: what has been made, and its points. */
export function createTitles(parent: THREE.Object3D, sharp: number) {
  const shape = new THREE.PlaneGeometry(1, 1), made = new Map<string, ReturnType<typeof cast>>();
  const lines = [0, 1].map((i) => {
    const uniforms = { map: { value: null as THREE.Texture | null }, pixel: { value: new THREE.Vector2(0.01, 0.01) }, low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, high: { value: new THREE.Color() }, aura: { value: new THREE.Color() }, time: { value: 0 }, shown: { value: 1 }, shine: { value: 0 }, gone: { value: 0 }, glow: { value: 0.5 }, deep: { value: 10 }, heat: { value: 0 }, way: { value: 0 } };
    const material = new THREE.ShaderMaterial({ vertexShader: titleVertex, fragmentShader: titleFragment, uniforms, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(shape, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 10 + i;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { mesh, material, uniforms, ratio: 1 };
  });
  return {
    write(line: 0 | 1, { text, typed = false, way, low, mid, high, aura }: Lettering) {
      const key = `${text}/${typed}`, { uniforms: u } = lines[line];
      let one = made.get(key);
      if (!one) {
        // Points are different every time, so old ones are thrown away.
        if (made.size > 12) for (const [old, { map }] of made) { if (lines.some(({ uniforms }) => uniforms.map.value === map)) continue; map.dispose(); made.delete(old); break; }
        made.set(key, one = cast(text, sharp, typed));
      }
      u.map.value = one.map;
      u.pixel.value.set(1 / one.w, 1 / one.h);
      u.deep.value = sharp * 0.075;
      u.low.value.set(low); u.mid.value.set(mid); u.high.value.set(high); u.aura.value.set(aura);
      u.way.value = way;
      lines[line].ratio = one.w / one.h;
    },
    /** How wide the letters are when they are this high. */
    wide: (line: 0 | 1, high: number) => high * lines[line].ratio,
    draw(line: 0 | 1, facing: THREE.Quaternion, { at, high, shown = 1, shine = 0, gone = 0, glow = 0.5, heat = 0, time }: Look) {
      const { mesh, uniforms: u, ratio } = lines[line];
      mesh.visible = gone < 1 && shown > 0;
      mesh.position.copy(at);
      mesh.quaternion.copy(facing);
      mesh.scale.set(high * ratio, high, 1);
      u.shown.value = shown; u.shine.value = shine; u.gone.value = gone; u.glow.value = glow; u.heat.value = heat; u.time.value = time;
    },
    hide() { for (const { mesh } of lines) mesh.visible = false; },
    /** Lets the graphics card prepare the letters before anybody waits for them. */
    warm() { for (const { mesh } of lines) { mesh.visible = true; mesh.scale.setScalar(1e-4); } },
    dispose() { shape.dispose(); for (const { map } of made.values()) map.dispose(); for (const { mesh, material } of lines) { mesh.removeFromParent(); material.dispose(); } },
  };
}
export type Titles = ReturnType<typeof createTitles>;
