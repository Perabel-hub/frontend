import * as THREE from "three";

/** What is carved into each piece. The two kings bear the names of their states, and cannon and soldier differ by side. */
export const letters: Record<string, string> = { K: "楚", A: "士", E: "象", N: "馬", R: "車", C: "包", P: "卒", k: "漢", a: "士", e: "象", n: "馬", r: "車", c: "砲", p: "兵" };
const signs = [...new Set(Object.values(letters))];
const SIZE = 256, ACROSS = 4, REACH = 20;
/** How far the picture tells the distance to the edge of a stroke, as a part of one sign. */
export const LETTER_REACH = REACH / SIZE;
export const LETTERS_ACROSS = ACROSS;
/** Brush faces first: they have the swelling strokes of a hand that holds a brush. */
export const BRUSH = '"Gungsuh", "궁서", "GungSeo", "Kaiti SC", "KaiTi", "STKaiti", "BiauKai", "DFKai-SB", "Nanum Myeongjo", "Noto Serif KR", "Noto Serif CJK KR", "Batang", "AppleMyungjo", "Yu Mincho", "Hiragino Mincho ProN", serif';
export const signOf = (code: string) => signs.indexOf(letters[code]);

/** The square of the distance to the nearest place that holds 0, along one line. By Felzenszwalb and Huttenlocher. */
function along(grid: Float64Array, from: number, step: number, n: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 0; q < n; q++) f[q] = grid[from + q * step];
  for (let q = 1, k = 0, s = 0; q < n; q++) {
    do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; grid[from + q * step] = f[r] + (q - r) ** 2; }
}
function distances(grid: Float64Array) {
  const f = new Float64Array(SIZE), v = new Uint16Array(SIZE), z = new Float64Array(SIZE + 1);
  for (let x = 0; x < SIZE; x++) along(grid, x, SIZE, SIZE, f, v, z);
  for (let y = 0; y < SIZE; y++) along(grid, y * SIZE, 1, SIZE, f, v, z);
  return grid;
}

let made: { texture: THREE.DataTexture; users: number } | null = null;
/**
 * All signs in one picture that holds no colour but the distance to the edge of a stroke. From that the finish of a piece
 * works out the walls and the floor of the carving, and its edge stays sharp at any size. It is made once for the page.
 */
export function letterPicture() {
  if (!made) {
    const data = new Uint8Array((SIZE * ACROSS) ** 2), canvas = document.createElement("canvas"), c = canvas.getContext("2d", { willReadFrequently: true })!;
    canvas.width = canvas.height = SIZE;
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    signs.forEach((sign, n) => {
      c.clearRect(0, 0, SIZE, SIZE);
      c.fillStyle = c.strokeStyle = "#fff"; c.font = `700 ${SIZE * 0.78}px ${BRUSH}`;
      const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below, actualBoundingBoxLeft: left, actualBoundingBoxRight: right } = c.measureText(sign);
      // Every sign fills its place equally, and a thin face is made as strong as the others.
      const fit = Math.min(1.25, SIZE * 0.82 / Math.max(above + below, left + right));
      c.save(); c.translate(SIZE / 2, SIZE / 2); c.scale(fit, fit);
      c.lineWidth = SIZE * 0.022;
      c.fillText(sign, (left - right) / 2, (above - below) / 2); c.strokeText(sign, (left - right) / 2, (above - below) / 2);
      c.restore();
      const seen = c.getImageData(0, 0, SIZE, SIZE).data, out = new Float64Array(SIZE * SIZE), in_ = new Float64Array(SIZE * SIZE);
      for (let i = 0; i < out.length; i++) {
        const a = seen[i * 4 + 3] / 255;
        out[i] = a >= 1 ? 0 : a <= 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2; in_[i] = a >= 1 ? 1e20 : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2;
      }
      distances(out); distances(in_);
      const left_ = n % ACROSS * SIZE, top = Math.floor(n / ACROSS) * SIZE;
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = y * SIZE + x, d = Math.sqrt(in_[i]) - Math.sqrt(out[i]); data[(top + y) * SIZE * ACROSS + left_ + x] = Math.max(0, Math.min(255, Math.round(127.5 + d / REACH * 127.5))); }
    });
    const texture = new THREE.DataTexture(data, SIZE * ACROSS, SIZE * ACROSS, THREE.RedFormat);
    texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter; texture.generateMipmaps = true; texture.needsUpdate = true;
    made = { texture, users: 0 };
  }
  made.users++;
  const own = made; let gone = false;
  return { texture: own.texture, dispose() { if (gone) return; gone = true; if (!--own.users) { own.texture.dispose(); if (made === own) made = null; } } };
}
