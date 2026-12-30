import type { Icon } from "@/features/perabel/games/table-game/icons";
import { cardBack, felt, icon, rounded, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";
import { ICONS } from "@/features/perabel/games/table-game/icons";

/** Original pictures drawn from the number of a card: a sky, a land, and things that do not belong together. */
const SKIES = [
  ["#1b2350", "#5b4a8f", "#e59a86"], ["#0f2f45", "#2f7c86", "#f0d9a0"], ["#3b1d3f", "#9b3f63", "#f5b06b"], ["#22301f", "#5f7f4a", "#e7dca0"],
  ["#13213a", "#345b8c", "#b9d3df"], ["#4a1f1c", "#b0573a", "#f3cf8a"], ["#2a2140", "#6d5aa5", "#d9b9e0"], ["#0e3238", "#3f8f7b", "#f3e6b8"],
  ["#30313d", "#7b7f92", "#e9d9cf"], ["#5a2742", "#d2708a", "#fbe0c0"], ["#122a22", "#2f6b58", "#c9dba0"], ["#1f1a2e", "#4a3b6b", "#c98a9a"],
];
const SUBJECTS: Icon[] = ([
  "key-round", "hourglass", "umbrella", "sailboat", "hot-air-balloon", "lighthouse", "castle", "door-open", "tree-pine", "feather", "snail", "turtle", "ghost", "rose",
  "lamp", "armchair", "book-open", "drama", "telescope", "guitar", "bell", "egg", "eye", "footprints", "cake-slice", "candy", "train-front", "rocket", "squirrel", "origami",
  "music", "mailbox", "balloon", "house", "heart", "crown", "cat", "rabbit", "fish", "bird", "anchor", "gem", "shell", "compass", "birdhouse", "clover",
] as string[]).filter((name): name is Icon => name in ICONS);

function scene(c: Ctx, card: number, h: number) {
  let seed = card * 7919 + 104729;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) random();
  const any = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const [deep, mid, pale] = SKIES[card % SKIES.length], ground = h * (0.62 + random() * 0.16);
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, deep); sky.addColorStop(0.55, mid); sky.addColorStop(1, pale);
  c.fillStyle = sky;
  c.fillRect(0, 0, 100, h);
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.25 + random() * 0.6; c.fillStyle = pale; c.beginPath(); c.arc(random() * 100, random() * h * 0.6, 0.3 + random() * 0.8, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // Something hangs in the sky.
  const light = Math.floor(card / 12) % 5, lx = 22 + random() * 56, ly = h * (0.14 + random() * 0.14), r = 9 + random() * 9;
  c.fillStyle = pale;
  c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill();
  if (light === 1) { c.fillStyle = deep; c.beginPath(); c.arc(lx + r * 0.42, ly - r * 0.15, r * 0.86, 0, 7); c.fill(); }
  else if (light === 2) { c.strokeStyle = pale; c.lineWidth = 1.4; c.beginPath(); c.ellipse(lx, ly, r * 1.8, r * 0.45, -0.35, 0, 7); c.stroke(); }
  else if (light === 3) { c.fillStyle = mid; c.beginPath(); c.arc(lx, ly, r * 0.55, 0, 7); c.fill(); c.fillStyle = deep; c.beginPath(); c.arc(lx, ly, r * 0.28, 0, 7); c.fill(); }
  else if (light === 4) { c.strokeStyle = pale; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(lx + Math.cos(a) * r * 1.2, ly + Math.sin(a) * r * 1.2); c.lineTo(lx + Math.cos(a) * r * 1.6, ly + Math.sin(a) * r * 1.6); c.stroke(); } }

  const land = Math.floor(card / 5) % 6, layer = (base: number, high: number, color: string, wave: number) => {
    const phase = random() * 7;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= 100; x += 2) c.lineTo(x, base - Math.abs(Math.sin(x * wave + phase)) * high);
    c.lineTo(100, h);
    c.fill();
  };
  if (land === 0) { layer(ground, 16, mid, 0.05); layer(ground + 8, 10, deep, 0.08); }
  else if (land === 1) {
    c.fillStyle = mid; c.fillRect(0, ground, 100, h);
    c.strokeStyle = pale; c.lineWidth = 0.7;
    for (let i = 0; i < 16; i++) { const y = ground + 3 + random() * (h - ground), x = random() * 90; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - 2.5, x + 10 + random() * 8, y); c.stroke(); }
    c.globalAlpha = 1;
  } else if (land === 2) for (let i = 0; i < 9; i++) { const w = 9 + random() * 9, x = i * 12 - 5, top = ground - random() * 26; c.fillStyle = i % 2 ? deep : mid; c.fillRect(x, top, w, h); c.fillStyle = pale; for (let k = 0; k < 4; k++) if (random() > 0.4) c.fillRect(x + 2 + k % 2 * 4, top + 4 + Math.floor(k / 2) * 6, 2, 3); }
  else if (land === 3) for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? mid : deep; const high = (h - ground) / 8 * (i + 1); c.fillRect(i * 13, h - high * 1.3, 14, high * 1.3); }
  else if (land === 4) for (let i = 0; i < 12; i++) { c.fillStyle = i % 3 ? pale : mid; c.globalAlpha = 0.75; c.beginPath(); c.arc(random() * 100, ground + 14 + random() * 20, 9 + random() * 9, 0, 7); c.fill(); c.globalAlpha = 1; }
  else { c.fillStyle = deep; c.fillRect(0, ground, 100, h); c.strokeStyle = pale; c.lineWidth = 0.6; c.globalAlpha = 0.5; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(50 + i * 4, ground); c.lineTo(50 + i * 26, h); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, ground + i * i * 1.6); c.lineTo(100, ground + i * i * 1.6); c.stroke(); } c.globalAlpha = 1; }

  // The number decides the main subject and its companion, so that no two cards share both.
  const first = SUBJECTS[card % SUBJECTS.length], second = SUBJECTS[(card * 17 + 5 + Math.floor(card / SUBJECTS.length) * 11) % SUBJECTS.length], third = any(SUBJECTS);
  const draw = (name: Icon, x: number, y: number, size: number, fill: string, edge: string, turn = 0) => {
    c.save();
    c.translate(x, y); c.rotate(turn);
    c.globalAlpha = 0.28; c.fillStyle = "#000"; c.beginPath(); c.ellipse(0, size * 0.48, size * 0.36, size * 0.06, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    icon(c, name, 0, 0, size, { fill, stroke: edge, width: 1.15 });
    c.restore();
  };
  const warm = any(["#f2c14e", "#e4684f", "#f7e3b5", "#7fc6b5", "#e78fa7", "#a9c86a"]), cool = any(["#fdf3dc", "#8fb8de", "#d9a5c7", "#f0a35e", "#c7d7a1"]);
  const big = 44 + random() * 14, left = random() > 0.5;
  draw(first, left ? 38 : 62, ground - big * 0.3, big, warm, "#1c1826", (random() - 0.5) * 0.25);
  const small = 15 + random() * 9;
  if (random() > 0.45) { for (let i = 0; i < 3; i++) draw(second, 18 + i * 32, h * 0.36 + (i % 2) * 11, small * 0.85, cool, "#1c1826", (random() - 0.5) * 0.8); }
  else draw(second, left ? 78 : 22, ground + (h - ground) * 0.35, small * 1.35, cool, "#1c1826");
  if (random() > 0.6) draw(third, 14 + random() * 72, h - 13, 13, pale, "#1c1826");
}
export const dixitArt: Art = {
  ground: (c) => { felt(c, "#54457d", "#231a3d", "#f0d9a040"); icon(c, "sparkles", 500, 360, 240, { stroke: "#ffffff10", width: 1.2 }); },
  face(c, face, height) {
    if (face === "back") return cardBack(c, height, "#3f3268", "#e6c98a", "sparkles");
    c.save();
    rounded(c, 1, 1, 98, height - 2, 7);
    c.fillStyle = "#fbf5e6";
    c.fill();
    rounded(c, 5, 5, 90, height - 10, 4);
    c.clip();
    c.translate(5, 5);
    c.scale(0.9, 0.9);
    scene(c, Number(face), (height - 10) / 0.9);
    c.restore();
  },
};
