import * as THREE from "three";

export function sheet(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { context: canvas.getContext("2d")!, texture };
}

export function woodGrain(base: string, dark: string, seed: number, lines: number) {
  const width = 1024, { context: c, texture } = sheet(width);
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.fillStyle = base;
  c.fillRect(0, 0, width, width);
  c.strokeStyle = dark;
  for (let i = 0; i < lines; i++) {
    const y = random() * width, sway = 2 + random() * 6, wave = 0.004 + random() * 0.01, phase = random() * 7;
    c.globalAlpha = 0.03 + random() * 0.09;
    c.lineWidth = 0.6 + random() * 2.2;
    c.beginPath();
    for (let x = 0; x <= width; x += 8) c.lineTo(x, y + Math.sin(x * wave + phase) * sway);
    c.stroke();
  }
  texture.anisotropy = 4;
  return texture;
}

export const seeded = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

export function grain(base: string, dark: string, repeat: number, seed = 7, lines = 260) {
  const texture = woodGrain(base, dark, seed, lines);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}
/** Floor boards or tiles: `rows` across the picture, each cut in `cuts` pieces of slightly different colour. */
export function planks(colors: string[], gap: string, rows: number, cuts: number, repeat: number, seed = 5) {
  const size = 1024, { context: c, texture } = sheet(size), random = seeded(seed);
  const high = size / rows, long = size / cuts;
  c.fillStyle = gap;
  c.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const shift = cuts > 1 ? random() * long : 0;
    for (let k = -1; k <= cuts; k++) {
      c.fillStyle = colors[Math.floor(random() * colors.length)];
      c.fillRect(k * long + shift + 1.5, row * high + 1.5, long - 3, high - 3);
    }
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  return texture;
}
/** A picture drawn once, for signs, rugs and views from a window. */
export function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const { context, texture } = sheet(width, height);
  draw(context);
  texture.anisotropy = 4;
  return texture;
}
