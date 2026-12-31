import * as THREE from "three";
import { picture, seeded, sheet } from "@/features/perabel/games/table/stage/textures";

const TAU = Math.PI * 2;
export const NEON = ["#35e6ff", "#ff4fb4", "#ffd23f", "#8d6bff", "#4dffa6"];

/** Letters like a glass tube filled with light: a wide glow, the colour, and a white core. */
export function neonText(text: string, color: string, width = 1024, height = 256, size = 150) {
  return picture(width, height, c => {
    c.font = `italic 900 ${size}px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const wide = c.measureText(text).width, fit = Math.min(1, (width - 90) / wide);
    c.translate(width / 2, height / 2); c.scale(fit, fit);
    c.shadowColor = color; c.strokeStyle = color;
    for (const [blur, line, alpha] of [[60, 14, .5], [26, 11, .8], [6, 9, 1]]) {
      c.shadowBlur = blur; c.lineWidth = line; c.globalAlpha = alpha; c.strokeText(text, 0, 0);
    }
    c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = "#ffffff"; c.strokeText(text, 0, 0);
  });
}

/** The lit sign on top of the cabinet. */
export function marquee(colors: readonly string[]) {
  return picture(1280, 208, c => {
    const back = c.createLinearGradient(0, 0, 1280, 208);
    ["#160a4d", "#4a1487", "#0a2a72"].forEach((color, at) => back.addColorStop(at / 2, color));
    c.fillStyle = back; c.fillRect(0, 0, 1280, 208);
    // Rays from behind the letters
    c.save(); c.translate(640, 150);
    for (let i = 0; i < 36; i++) {
      c.rotate(TAU / 36);
      c.fillStyle = i % 2 ? "#ff5fc018" : "#4be8ff20";
      c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -60); c.lineTo(900, 60); c.fill();
    }
    c.restore();
    const random = seeded(77), tile = 40;
    const block = (x: number, y: number, color: string, wide = tile) => {
      c.fillStyle = color; c.fillRect(x, y, wide - 2, wide - 2);
      c.shadowBlur = 0;
      c.fillStyle = "#ffffff66"; c.fillRect(x, y, wide - 2, wide * .15); c.fillRect(x, y, wide * .15, wide - 2);
      c.fillStyle = "#0000004d"; c.fillRect(x, y + wide * .78, wide - 2, wide * .17); c.fillRect(x + wide * .78, y, wide * .17, wide - 2);
    };
    for (let side = 0; side < 2; side++) for (let column = 0; column < 7; column++) {
      const high = Math.max(1, Math.round(4.6 - column * .8 + random() * 1.3));
      for (let k = 0; k < high; k++) block(side ? 1280 - (column + 1) * tile : column * tile, 208 - (k + 1) * tile, colors[Math.floor(random() * 7)]);
    }
    // A long row of blocks in place of letters
    const shapes = [[[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 0], [2, 0]], [[0, 0], [1, 0], [2, 0], [2, 1]]], big = 1.35;
    c.save(); c.translate(306, 40); c.scale(big, big);
    shapes.forEach((cells, i) => cells.forEach(([x, y]) => { c.shadowColor = colors[i]; c.shadowBlur = 26; block(i * 104 + x * tile * .72, (1 - y) * tile * .72 + 22, colors[i], tile * .72); }));
    c.restore();
  });
}

/** Carpet of an old arcade: shapes in glowing colours on dark blue. */
export function carpet() {
  const texture = picture(1024, 1024, c => {
    const random = seeded(23);
    c.fillStyle = "#0d0a2b"; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5200; i++) { c.fillStyle = i % 2 ? "#ffffff0a" : "#0000002e"; c.fillRect(random() * 1024, random() * 1024, 3, 3); }
    c.lineCap = "round"; c.lineJoin = "round";
    for (let i = 0; i < 74; i++) {
      const x = random() * 1024, y = random() * 1024, size = 22 + random() * 46, turn = random() * TAU, shape = i % 5;
      c.strokeStyle = c.fillStyle = NEON[Math.floor(random() * NEON.length)];
      c.globalAlpha = .62; c.lineWidth = 9;
      // Shapes over an edge come back at the other side, so the picture repeats without a seam.
      for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) {
        if (Math.abs(x + dx - 512) > 620 || Math.abs(y + dy - 512) > 620) continue;
        c.save(); c.translate(x + dx, y + dy); c.rotate(turn); c.beginPath();
        if (shape === 0) { for (let k = 0; k <= 40; k++) c.lineTo((k / 20 - 1) * size * 1.5, Math.sin(k * .8) * 13); c.stroke(); }
        else if (shape === 1) { c.moveTo(0, -size * .7); c.lineTo(size * .7, size * .5); c.lineTo(-size * .7, size * .5); c.closePath(); c.stroke(); }
        else if (shape === 2) { c.arc(0, 0, size * .55, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, size * .16, 0, TAU); c.fill(); }
        else if (shape === 3) { c.moveTo(-size, 0); c.lineTo(-size * .3, -16); c.lineTo(size * .1, 14); c.lineTo(size, -6); c.stroke(); }
        else for (let k = 0; k < 4; k++) c.fillRect(k * 17 - 34, (k % 2) * 17 - 8, 13, 13);
        c.restore();
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** The dark back of the board with a thin line around every cell. */
/** The ground of a board with a fine net. The first `open` rows lie over the field: they have no net, and a soft line parts them from it. */
export function well(columns: number, rows: number, [near, between, edge]: readonly string[], open = 0) {
  return picture(columns * 48, rows * 48, c => {
    const w = columns * 48, h = rows * 48, back = c.createRadialGradient(w / 2, h * .2, 20, w / 2, h * .4, h * .8);
    back.addColorStop(0, near); back.addColorStop(.55, between); back.addColorStop(1, edge);
    c.fillStyle = back; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#86b6ff2b"; c.lineWidth = 2;
    c.beginPath();
    for (let x = 1; x < columns; x++) { c.moveTo(x * 48, open * 48); c.lineTo(x * 48, h); }
    for (let y = open + 1; y < rows; y++) { c.moveTo(0, y * 48); c.lineTo(w, y * 48); }
    c.stroke();
    if (!open) return;
    const line = c.createLinearGradient(0, 0, w, 0);
    line.addColorStop(0, "#dcebff80"); line.addColorStop(.5, "#dcebff38"); line.addColorStop(1, "#dcebff80");
    c.fillStyle = line; c.fillRect(0, open * 48 - 2, w, 4);
  });
}

/** One side of a block: a bright bevel around a raised middle, or the stripes of a steel one. It is tinted by the colour of the block. */
export function tile(steel: boolean) {
  return picture(128, 128, c => {
    const slope = (color: string, points: number[]) => {
      c.fillStyle = color; c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.fill();
    };
    slope("#ffffff", [0, 0, 128, 0, 106, 22, 22, 22]); slope("#f0f0f0", [0, 0, 22, 22, 22, 106, 0, 128]);
    slope("#8c8c8c", [128, 0, 128, 128, 106, 106, 106, 22]); slope("#6a6a6a", [0, 128, 22, 106, 106, 106, 128, 128]);
    const face = c.createLinearGradient(22, 22, 106, 106);
    face.addColorStop(0, "#ffffff"); face.addColorStop(1, "#cfcfcf");
    c.fillStyle = face; c.fillRect(22, 22, 84, 84);
    if (!steel) return;
    c.beginPath(); c.rect(22, 22, 84, 84); c.clip(); c.strokeStyle = "#5a5a5a"; c.lineWidth = 12;
    for (let i = -3; i < 6; i++) { c.beginPath(); c.moveTo(i * 28, 128); c.lineTo(i * 28 + 128, 0); c.stroke(); }
  });
}

/** One side of a lacquered block: a soft edge, a golden line and a flower with five petals. The first is tinted by the colour of the block. */
export function inlay(stone: boolean) {
  return picture(128, 128, c => {
    c.fillStyle = stone ? "#b5b0aa" : "#e9e9e9"; c.fillRect(0, 0, 128, 128);
    const random = seeded(stone ? 8 : 3);
    // Grain of the wood under the lacquer
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? "#ffffff2e" : "#00000024"; c.fillRect(0, random() * 128, 128, 1 + random() * 2.4); }
    const edge = c.createLinearGradient(0, 0, 128, 128);
    edge.addColorStop(0, "#ffffff"); edge.addColorStop(.5, "#ffffff00"); edge.addColorStop(.5, "#00000000"); edge.addColorStop(1, "#000000a0");
    c.strokeStyle = edge; c.lineWidth = 15; c.strokeRect(5, 5, 118, 118);
    c.strokeStyle = "#fff6cf"; c.lineWidth = 4; c.strokeRect(21, 21, 86, 86);
    if (stone) {
      c.strokeStyle = "#4f4a46"; c.lineWidth = 9; c.beginPath(); c.moveTo(38, 38); c.lineTo(90, 90); c.moveTo(90, 38); c.lineTo(38, 90); c.stroke();
      return;
    }
    c.fillStyle = "#fff6cf";
    for (let i = 0; i < 5; i++) { const turn = i / 5 * TAU - TAU / 4; c.beginPath(); c.arc(64 + Math.cos(turn) * 14, 64 + Math.sin(turn) * 14, 9.5, 0, TAU); c.fill(); }
    c.fillStyle = "#8a8a8a"; c.beginPath(); c.arc(64, 64, 5, 0, TAU); c.fill();
  });
}

/** One side of a block in the other places. `stone` is a row that rises from below. */
export function cellFace(look: string, stone: boolean) {
  return picture(128, 128, c => {
    const fill = (color: string | CanvasGradient, x = 0, y = 0, w = 128, h = 128) => { c.fillStyle = color; c.fillRect(x, y, w, h); }, random = seeded(7);
    const fade = (stops: string[]) => { const made = c.createLinearGradient(0, 0, 128, 128); stops.forEach((color, i) => made.addColorStop(i / (stops.length - 1), color)); return made; };
    if (look === "crystal") {
      // A dark cell in a bright rim, with a second light deep inside
      fill(fade(["#fff", "#9a9a9a"])); fill("#4a4a4a", 13, 13, 102, 102); fill(fade(["#b8b8b8", "#5a5a5a", "#8a8a8a"]), 19, 19, 90, 90);
      c.strokeStyle = "#fff"; c.lineWidth = 5; c.strokeRect(40, 40, 48, 48);
      c.beginPath(); for (const [x, y] of [[19, 19], [109, 19], [19, 109], [109, 109]]) { c.moveTo(x, y); c.lineTo(x < 64 ? 40 : 88, y < 64 ? 40 : 88); } c.lineWidth = 3; c.stroke();
    } else if (look === "pixel") {
      fill("#3c3c3c"); fill("#fff", 8, 8, 112, 112); fill("#8a8a8a", 24, 104, 96, 16); fill("#8a8a8a", 104, 24, 16, 96); fill("#c9c9c9", 24, 24, 80, 80);
      fill("#4a4a4a", 40, 40, 48, 48); fill("#fff", 40, 40, 16, 16);
    } else if (look === "pearl") {
      const glow = c.createRadialGradient(46, 40, 4, 64, 64, 90); glow.addColorStop(0, "#fff"); glow.addColorStop(.4, "#e2e2e2"); glow.addColorStop(1, "#8e8e8e"); fill(glow);
      c.strokeStyle = "#ffffff70"; c.lineWidth = 4; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(64, 118); c.quadraticCurveTo(64 + (i - 3) * 12, 70, 64 + (i - 3) * 17, 18 + Math.abs(i - 3) * 7); c.stroke(); }
    } else {
      // Frost at the edges, and cracks inside the ice
      fill(fade(["#ffffff", "#bdbdbd", "#e6e6e6"])); c.strokeStyle = "#ffffff"; c.lineWidth = 12; c.strokeRect(4, 4, 120, 120); c.lineWidth = 2;
      for (let i = 0; i < 9; i++) { let x = random() * 128, y = random() * 128; c.strokeStyle = i % 2 ? "#ffffffcc" : "#80808066"; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += random() * 40 - 20, y += random() * 40 - 20); c.stroke(); }
      c.translate(64, 64); c.strokeStyle = "#fff"; c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 32); c.moveTo(0, 20); c.lineTo(9, 28); c.moveTo(0, 20); c.lineTo(-9, 28); c.stroke(); }
    }
    if (stone && look !== "crystal") { c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = "#0005"; c.lineWidth = 8; c.beginPath(); c.moveTo(34, 34); c.lineTo(94, 94); c.moveTo(94, 34); c.lineTo(34, 94); c.stroke(); }
  });
}

/** Printed art of the control panel and the sides. */
export function panelArt(width: number, height: number, seed: number) {
  return picture(width, height, c => {
    const random = seeded(seed), back = c.createLinearGradient(0, 0, width, height);
    ["#1c1560", "#2d1470", "#0b2f69"].forEach((color, at) => back.addColorStop(at / 2, color));
    c.fillStyle = back; c.fillRect(0, 0, width, height);
    for (let i = 0; i < 26; i++) {
      const x = random() * width, high = 24 + random() * 120, tilt = high * .55;
      c.fillStyle = NEON[i % NEON.length]; c.globalAlpha = .16 + random() * .3;
      const y = random() * height, wide = 8 + random() * 30;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + wide, y); c.lineTo(x + wide - tilt, y + high); c.lineTo(x - tilt, y + high); c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 240; i++) { c.fillStyle = "#ffffff33"; c.fillRect(random() * width, random() * height, 2, 2); }
  });
}

/** Four invented games that play by themselves on the other cabinets, in the four quarters of one picture. */
export function attract() {
  const { context: c, texture } = sheet(512), random = seeded(5);
  const stars = Array.from({ length: 46 }, () => [random() * 256, random() * 256, 20 + random() * 60]);
  const scene = (at: number, draw: () => void) => {
    c.save(); c.translate((at % 2) * 256, Math.floor(at / 2) * 256);
    c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); draw(); c.restore();
  };
  const sprite = (rows: string[], x: number, y: number, size: number, color: string) => {
    c.fillStyle = color;
    rows.forEach((row, j) => [...row].forEach((dot, i) => { if (dot === "#") c.fillRect(x + i * size, y + j * size, size, size); }));
  };
  const alien = ["..#..#..", ".######.", "##.##.##", "########", ".#.##.#.", "#......#"], ship = ["...##...", "...##...", ".######.", "########", "##.##.##"];
  return {
    texture,
    draw(time: number) {
      scene(0, () => {
        c.fillStyle = "#05051c"; c.fillRect(0, 0, 256, 256);
        for (const [x, y, v] of stars) { c.fillStyle = "#cfe4ff"; c.fillRect(x, (y + time * v) % 256, 2, 2); }
        const sway = Math.sin(time * 1.3) * 22;
        for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) sprite(alien, 34 + i * 40 + sway, 34 + j * 34, 3, NEON[(j + 1) % 5]);
        const x = 116 + Math.sin(time * .9) * 80;
        sprite(ship, x, 214, 4, "#7df3ff");
        c.fillStyle = "#fff27a"; for (let k = 0; k < 3; k++) c.fillRect(x + 14, 206 - ((time * 190 + k * 70) % 200), 4, 14);
      });
      scene(1, () => {
        const sky = c.createLinearGradient(0, 0, 0, 130);
        sky.addColorStop(0, "#2a0f5e"); sky.addColorStop(1, "#ff6a8b"); c.fillStyle = sky; c.fillRect(0, 0, 256, 130);
        c.fillStyle = "#ffd75e"; c.beginPath(); c.arc(128, 122, 40, Math.PI, 0); c.fill();
        const bend = Math.sin(time * .7) * 60;
        for (let y = 130; y < 256; y += 3) {
          const near = (y - 126) / 130, dark = (Math.floor(5 / near + time * 9) % 2) === 0, mid = 128 + bend * (1 - near) ** 2, half = 8 + near * 118;
          c.fillStyle = dark ? "#1b7a4a" : "#239a5c"; c.fillRect(0, y, 256, 3);
          c.fillStyle = dark ? "#ff4b5c" : "#ffffff"; c.fillRect(mid - half * 1.12, y, half * 2.24, 3);
          c.fillStyle = "#39394c"; c.fillRect(mid - half, y, half * 2, 3);
          if (dark) { c.fillStyle = "#ffffff"; c.fillRect(mid - 2 - near * 3, y, 4 + near * 6, 3); }
        }
        const x = 104 + Math.sin(time * 1.1) * 34;
        c.fillStyle = "#ffcf33"; c.fillRect(x, 208, 48, 20); c.fillRect(x + 9, 196, 30, 14); c.fillStyle = "#12121e"; c.fillRect(x + 3, 224, 10, 9); c.fillRect(x + 35, 224, 10, 9);
      });
      scene(2, () => {
        c.fillStyle = "#08061f"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#5b6cff"; c.lineWidth = 4;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) c.strokeRect(24 + i * 56, 24 + j * 56, 40, 40);
        const lap = time * 70 % 448, side = Math.floor(lap / 112), run = lap % 112;
        const [x, y] = [[72 + run, 72], [184, 72 + run], [184 - run, 184], [72, 184 - run]][side];
        c.fillStyle = "#ffe08a"; for (let k = 0; k < 16; k++) c.fillRect(14 + (k % 4) * 56 + 56, 72 + Math.floor(k / 4) * 28, 4, 4);
        c.fillStyle = "#4dffa6"; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill();
        c.fillStyle = "#ff4fb4"; c.fillRect(256 - y - 8, x - 8, 17, 17);
      });
      scene(3, () => {
        c.fillStyle = "#132a66"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#2d5fb8";
        for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(((i * 60 - time * 18) % 360 + 360) % 360 - 40, 214, 52, 0, TAU); c.fill(); }
        c.fillStyle = "#35c46a"; c.fillRect(0, 214, 256, 42); c.fillStyle = "#8b5a2b"; c.fillRect(0, 222, 256, 34);
        for (let i = 0; i < 4; i++) { const x = ((i * 84 - time * 62) % 336 + 336) % 336 - 40; c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(x, 132 + (i % 2) * 28, 8, 0, TAU); c.fill(); }
        const hop = Math.abs(Math.sin(time * 3)) * 54;
        c.fillStyle = "#ff5f5f"; c.fillRect(84, 178 - hop, 26, 20); c.fillStyle = "#ffe0bd"; c.fillRect(88, 166 - hop, 20, 14); c.fillStyle = "#2b3fc2"; c.fillRect(84, 198 - hop, 10, 16); c.fillRect(100, 198 - hop, 10, 16);
      });
      texture.needsUpdate = true;
    },
  };
}

export type Reading = { label: string; value: string; color: string; share?: number };
const COUNT = 380;
/** Lit numbers beside the board. They are only drawn again when they change. */
export function display(across: number, down: number, row: boolean, ground = "#070a1f") {
  const width = Math.round(across * 64), height = Math.round(down * 64), { context: c, texture } = sheet(width, height);
  const count = (value: string) => (/^\d[\d,]*$/.test(value) ? Number(value.replaceAll(",", "")) : null);
  let shown = "", goal: Reading[] = [], waited = 0;
  /** Where every number began to count, and for how many milliseconds it has been counting. */
  const steps = new Map<string, { from: number; to: number; age: number }>();
  function draw() {
      const readings = goal.map(each => { const step = steps.get(each.label); return step && step.age < COUNT ? { ...each, value: Math.round(step.from + (step.to - step.from) * (1 - (1 - step.age / COUNT) ** 3)).toLocaleString(), pop: 1 - step.age / COUNT } : { ...each, pop: 0 }; });
      c.clearRect(0, 0, width, height);
      c.fillStyle = ground; c.fillRect(0, 0, width, height);
      c.fillStyle = "#ffffff05"; for (let y = 0; y < height; y += 6) c.fillRect(0, y, width, 2);
      const step = (row ? width : height) / readings.length;
      readings.forEach(({ label, value, color, share, pop }, i) => {
        c.save();
        if (row) c.translate(i * step, 0); else c.translate(0, i * step);
        const wide = row ? step : width, high = row ? height : step, big = row ? 58 : Math.min(78, high * .46);
        if (i) { c.fillStyle = "#6d86d055"; if (row) c.fillRect(0, 18, 2, high - 36); else c.fillRect(22, 0, wide - 44, 2); }
        c.textAlign = "center"; c.textBaseline = "alphabetic";
        c.font = `700 ${row ? 27 : 32}px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
        c.fillStyle = "#b9cbf5"; c.fillText(label, wide / 2, high / 2 - (row ? 22 : big * .42), wide - 20);
        // A number that grows jumps up and shines while it counts.
        c.font = `800 ${big * (1 + pop * .16)}px Consolas, Menlo, monospace`;
        c.shadowColor = color; c.shadowBlur = 20 + pop * 30; c.fillStyle = color;
        c.fillText(value, wide / 2, high / 2 + (row ? 36 : big * .6), wide - 24);
        c.shadowBlur = 0;
        if (share !== undefined) {
          const y = high / 2 + (row ? 47 : big * .6 + 14), left = 28, long = wide - 56;
          c.fillStyle = "#ffffff1f"; c.fillRect(left, y, long, row ? 6 : 9);
          c.fillStyle = color; c.fillRect(left, y, long * Math.min(1, share), row ? 6 : 9);
        }
        c.restore();
      });
      texture.needsUpdate = true;
  }
  return {
    texture,
    draw(all: Reading[]) {
      const next = JSON.stringify(all);
      if (next === shown) return;
      shown = next;
      goal = row ? all.slice(0, 3) : all;
      for (const { label, value } of goal) {
        const to = count(value), old = steps.get(label);
        if (to === null) steps.delete(label);
        else if (!old) steps.set(label, { from: to, to, age: COUNT });
        else if (old.to !== to) steps.set(label, { from: to > old.to ? old.to : to, to, age: to > old.to ? 0 : COUNT });
      }
      draw();
    },
    /** Counts on. The numbers are drawn thirty times in a second at the most. */
    step(passed: number) {
      const counting = [...steps.values()].filter(step => step.age < COUNT);
      if (!counting.length) return false;
      for (const step of counting) step.age += passed;
      waited += passed;
      if (waited > 32 || counting.some(step => step.age >= COUNT)) { waited = 0; draw(); }
      return true;
    },
  };
}
export function caption(text: string, color: string) {
  return picture(256, 64, c => {
    c.font = '800 46px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = color; c.shadowBlur = 5; c.fillStyle = color;
    c.fillText(text, 128, 34, 240);
  });
}
