import * as THREE from "three";

const columns = "ABCDEFGHJKLMNOPQRST";

function sheet(width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = width;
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

/** The playing surface, using the same wood, star points and coordinates as the flat board. */
export function boardTop(size: number, changed: () => void) {
  const width = 2048, { context: c, texture } = sheet(width);
  const cell = width / (size + 1), at = (i: number) => (i + 1) * cell;
  function draw(wood?: HTMLImageElement) {
    c.fillStyle = "#e0ab5e";
    c.fillRect(0, 0, width, width);
    if (wood) c.drawImage(wood, 0, 0, width, width);
    c.strokeStyle = c.fillStyle = "#2c170a";
    c.lineCap = "square";
    for (let i = 0; i < size; i++) {
      c.lineWidth = i === 0 || i === size - 1 ? 9 : 6;
      c.beginPath();
      c.moveTo(at(0), at(i)); c.lineTo(at(size - 1), at(i));
      c.moveTo(at(i), at(0)); c.lineTo(at(i), at(size - 1));
      c.stroke();
    }
    const inset = size === 9 ? 2 : 3;
    for (const x of [inset, (size - 1) / 2, size - 1 - inset]) for (const y of [inset, (size - 1) / 2, size - 1 - inset]) {
      c.beginPath();
      c.arc(at(x), at(y), Math.max(14, cell * 0.11), 0, 2 * Math.PI);
      c.fill();
    }
    c.font = `700 ${Math.min(50, cell * 0.42)}px ui-monospace, monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.globalAlpha = 0.9;
    for (let i = 0; i < size; i++) {
      c.fillText(columns[i], at(i), width - cell * 0.27);
      c.fillText(String(size - i), cell * 0.27, at(i));
    }
    c.globalAlpha = 1;
    texture.needsUpdate = true;
  }
  draw();
  const wood = new Image();
  wood.onload = () => { draw(wood); changed(); };
  wood.src = "/textures/gomoku-kaya.webp";
  return texture;
}
