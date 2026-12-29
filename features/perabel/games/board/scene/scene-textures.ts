import * as THREE from "three";
import type { SceneGame } from "@/features/perabel/games/board/scene/scene-state";

const INK = "#2c170a";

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

export type BoardFace = { game: SceneGame; width: number; height: number; flipped: boolean; columns: string };

/** The playing surface, with the same lines, star points and coordinates as the flat board. */
export function boardTop({ game, width, height, flipped, columns }: BoardFace, changed: () => void) {
  const cell = 2048 / (Math.max(width, height) + 1);
  const across = Math.round(cell * (width + 1)), down = Math.round(cell * (height + 1));
  const { context: c, texture } = sheet(across, down);
  const at = (i: number) => (i + 1) * cell;
  const squares = game === "chess" || game === "othello";
  function line(x1: number, y1: number, x2: number, y2: number) {
    c.beginPath();
    c.moveTo(at(x1), at(y1));
    c.lineTo(at(x2), at(y2));
    c.stroke();
  }
  function dot(x: number, y: number, r: number) {
    c.beginPath();
    c.arc(at(x), at(y), r, 0, 2 * Math.PI);
    c.fill();
  }
  function draw(wood?: HTMLImageElement) {
    c.fillStyle = "#e0ab5e";
    c.fillRect(0, 0, across, down);
    if (wood) c.drawImage(wood, 0, 0, across, down);
    if (squares) {
      c.fillStyle = "#4a2614d9";
      c.fillRect(0, 0, across, down);
    }
    if (game === "chess") {
      for (let i = 0; i < width * height; i++) {
        const x = i % width, y = Math.floor(i / width), light = (x + y) % 2 === 0;
        if (wood) c.drawImage(wood, x * 40, y * 40, wood.width / 3, wood.height / 3, at(x - 0.5), at(y - 0.5), cell, cell);
        c.fillStyle = light ? "#fff0d06b" : "#5b321be0";
        c.fillRect(at(x - 0.5), at(y - 0.5), cell, cell);
      }
    }
    if (game === "othello") {
      c.fillStyle = "#2f6b50";
      c.fillRect(at(-0.5), at(-0.5), cell * width, cell * height);
    }
    c.strokeStyle = c.fillStyle = squares ? "#1c1008" : INK;
    c.lineCap = "square";
    if (squares) {
      c.lineWidth = game === "chess" ? 4 : 6;
      for (let i = 0; i <= width; i++) if (game === "othello" || i % width === 0) {
        line(i - 0.5, -0.5, i - 0.5, height - 0.5);
        line(-0.5, i - 0.5, width - 0.5, i - 0.5);
      }
      if (game === "othello") for (const x of [1.5, 5.5]) for (const y of [1.5, 5.5]) dot(x, y, 13);
    } else {
      for (let i = 0; i < height; i++) { c.lineWidth = i % (height - 1) ? 6 : 9; line(0, i, width - 1, i); }
      for (let i = 0; i < width; i++) { c.lineWidth = i % (width - 1) ? 6 : 9; line(i, 0, i, height - 1); }
      if (game === "janggi") {
        c.lineWidth = 6;
        for (const y of [0, height - 3]) { line(3, y, 5, y + 2); line(5, y, 3, y + 2); }
      } else {
        const inset = width === 9 ? 2 : 3, stars = [inset, (width - 1) / 2, width - 1 - inset];
        for (const x of stars) for (const y of stars) dot(x, y, Math.max(14, cell * 0.11));
      }
    }
    c.font = `700 ${Math.min(50, cell * 0.42)}px ui-monospace, monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = squares ? "#f0d5a4" : INK;
    c.globalAlpha = 0.9;
    const margin = cell * (squares ? 0.24 : 0.27);
    for (let i = 0; i < width; i++) c.fillText(columns[flipped ? width - 1 - i : i], at(i), down - margin);
    for (let i = 0; i < height; i++) c.fillText(String(flipped ? i + 1 : height - i), margin, at(i));
    c.globalAlpha = 1;
    texture.needsUpdate = true;
  }
  draw();
  const wood = new Image();
  wood.onload = () => { draw(wood); changed(); };
  wood.onerror = changed;
  wood.src = "/textures/gomoku-kaya.webp";
  return texture;
}

/** The painted face of an octagonal Janggi piece. */
export function pieceFace(letter: string, color: string) {
  const width = 256, { context: c, texture } = sheet(width);
  c.fillStyle = "#f6dfae";
  c.fillRect(0, 0, width, width);
  c.strokeStyle = "#b98d4c";
  c.lineWidth = 5;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * (i + 0.5) / 4;
    c.lineTo(width / 2 + Math.cos(angle) * 112, width / 2 + Math.sin(angle) * 112);
  }
  c.closePath();
  c.stroke();
  c.fillStyle = color;
  c.font = '800 158px "Malgun Gothic", "Apple SD Gothic Neo", serif';
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below } = c.measureText(letter);
  c.fillText(letter, width / 2, width / 2 + (above - below) / 2);
  texture.anisotropy = 8;
  return texture;
}

/** Move numbers written on the stones. */
export function numberSheet(size: number) {
  const width = 2048, cell = width / (size + 1), { context: c, texture } = sheet(width);
  return {
    texture,
    write(board: string[], numbers: number[]) {
      c.clearRect(0, 0, width, width);
      c.textAlign = "center";
      c.textBaseline = "middle";
      board.forEach((code, i) => {
        if (!code || !numbers[i]) return;
        c.font = `800 ${cell * (numbers[i] > 99 ? 0.36 : 0.44)}px system-ui, sans-serif`;
        c.fillStyle = code === "w" ? "#1b1712" : "#fff7e6";
        c.fillText(String(numbers[i]), (i % size + 1) * cell, (Math.floor(i / size) + 1) * cell);
      });
      texture.needsUpdate = true;
    },
  };
}
