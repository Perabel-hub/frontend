import { felt, rounded, SERIF, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";

export const kindOf = (tile: number) => tile >> 2;
const RED = [16, 52, 88];
const NUMBERS = "一二三四五六七八九", HONORS = ["東", "南", "西", "北", "", "發", "中"];
const HONOR_NAMES = ["동", "남", "서", "북", "백", "발", "중"], SUIT_NAMES = ["만", "통", "삭"];
export const kindName = (kind: number) => kind >= 27 ? HONOR_NAMES[kind - 27] : `${kind % 9 + 1}${SUIT_NAMES[Math.floor(kind / 9)]}`;
export const tileName = (tile: number) => `${RED.includes(tile) ? "적" : ""}${kindName(kindOf(tile))}`;

/** Places of circles and sticks on a grid of 3 x 4, given as column and row. */
const SPREAD: [number, number][][] = [
  [[1, 1.5]], [[1, 0.4], [1, 2.6]], [[0.1, 0.2], [1, 1.5], [1.9, 2.8]], [[0.3, 0.4], [1.7, 0.4], [0.3, 2.6], [1.7, 2.6]],
  [[0.1, 0.3], [1.9, 0.3], [1, 1.5], [0.1, 2.7], [1.9, 2.7]], [[0.4, 0.1], [1.6, 0.1], [0.4, 1.6], [1.6, 1.6], [0.4, 2.8], [1.6, 2.8]],
  [[0, 0], [1, 0.4], [2, 0.8], [0.4, 1.9], [1.6, 1.9], [0.4, 3], [1.6, 3]], [[0.4, 0], [1.6, 0], [0.4, 1], [1.6, 1], [0.4, 2], [1.6, 2], [0.4, 3], [1.6, 3]],
  [[0, 0.1], [1, 0.1], [2, 0.1], [0, 1.5], [1, 1.5], [2, 1.5], [0, 2.9], [1, 2.9], [2, 2.9]],
];
const INK = "#1b222c", CRIMSON = "#b3211a", JADE = "#12693f", AZURE = "#22508c", FIVE = "#c81f16";
/**
 * Cuts a sign into the tile and fills it with lacquer: the upper edge throws its shadow into the cut, and the lower one catches the light.
 * The sign is painted on a sheet of its own first, in the sharpness of the picture.
 */
function cut(c: Ctx, height: number, paint: (c: Ctx) => void, gold = false) {
  const sharp = c.getTransform().a || 1, sheets = [0, 1].map(() => { const made = document.createElement("canvas"); made.width = Math.ceil(100 * sharp); made.height = Math.ceil(height * sharp); return made; }), [sign, rest] = sheets.map((sheet) => sheet.getContext("2d")!);
  sign.scale(sharp, sharp); paint(sign); sign.setTransform(1, 0, 0, 1, 0, 0);
  rest.fillRect(0, 0, sheets[1].width, sheets[1].height); rest.globalCompositeOperation = "destination-out"; rest.drawImage(sheets[0], 0, 0);
  sign.globalCompositeOperation = "source-atop";
  if (gold) { const shine = sign.createLinearGradient(0, 0, sheets[0].width, sheets[0].height); for (const [at, tone] of [[0, "#ffd98a00"], [0.36, "#ffd98a00"], [0.5, "#ffe2a0b0"], [0.62, "#ffd98a00"], [1, "#ffd98a30"]] as const) shine.addColorStop(at, tone); sign.fillStyle = shine; sign.fillRect(0, 0, sheets[0].width, sheets[0].height); }
  sign.shadowColor = "#000000c0"; sign.shadowBlur = 2.2 * sharp; sign.shadowOffsetX = 0.8 * sharp; sign.shadowOffsetY = 1.5 * sharp; sign.drawImage(sheets[1], 0, 0);
  c.save(); c.shadowColor = "#fffffff0"; c.shadowBlur = 0.5 * sharp; c.shadowOffsetX = 0.7 * sharp; c.shadowOffsetY = 1.1 * sharp; c.drawImage(sheets[0], 0, 0, 100, height); c.restore();
}
/** A coin of flowers: a ring, a wreath of petals, and a heart. */
function coin(c: Ctx, x: number, y: number, r: number, color: string, heart: string) {
  const ring = (radius: number, width: number, tone = color) => { c.beginPath(); c.arc(x, y, radius, 0, 7); c.strokeStyle = tone; c.lineWidth = width; c.stroke(); };
  ring(r * 0.9, r * 0.2);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.21, r * 0.11, a, 0, 7); c.fillStyle = color; c.fill(); }
  c.beginPath(); c.arc(x, y, r * 0.24, 0, 7); c.fillStyle = heart; c.fill();
}
/** The single great coin, with beads, two wreaths and a red heart. */
function greatCoin(c: Ctx, x: number, y: number, r: number) {
  const ring = (radius: number, width: number, tone: string) => { c.beginPath(); c.arc(x, y, radius, 0, 7); c.strokeStyle = tone; c.lineWidth = width; c.stroke(); };
  ring(r * 0.95, r * 0.09, JADE); ring(r * 0.56, r * 0.05, JADE);
  for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.81, y + Math.sin(a) * r * 0.81, r * 0.055, 0, 7); c.fillStyle = CRIMSON; c.fill(); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.67, y + Math.sin(a) * r * 0.67, r * 0.085, r * 0.05, a + Math.PI / 2, 0, 7); c.fillStyle = JADE; c.fill(); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35, r * 0.17, r * 0.085, a, 0, 7); c.fillStyle = CRIMSON; c.fill(); }
  c.beginPath(); c.arc(x, y, r * 0.15, 0, 7); c.fillStyle = CRIMSON; c.fill();
}
/** One stalk of bamboo: two joints that are thinner in their middle, and a knot between them. */
function stalk(c: Ctx, x: number, y: number, long: number, wide: number, color: string) {
  const joint = (from: number, to: number) => { const middle = (from + to) / 2; c.beginPath(); c.moveTo(x - wide / 2, from); c.quadraticCurveTo(x - wide * 0.2, middle, x - wide / 2, to); c.lineTo(x + wide / 2, to); c.quadraticCurveTo(x + wide * 0.2, middle, x + wide / 2, from); c.closePath(); c.fill(); };
  c.fillStyle = color; joint(y - long / 2 + 1.6, y - 1.4); joint(y + 1.4, y + long / 2 - 1.6);
  for (const at of [y - long / 2, y, y + long / 2]) { rounded(c, x - wide * 0.62, at - 1.7, wide * 1.24, 3.4, 1.7); c.fill(); }
}
/** The bird of the first bamboo: a peacock that looks back over its train. */
function peacock(c: Ctx, middle: number) {
  const feather = (a: number, long: number, tone: string) => {
    c.save(); c.translate(48, middle + 17); c.rotate(a); c.beginPath(); c.moveTo(-1.6, 0); c.quadraticCurveTo(-3, -long * 0.6, -1, -long * 0.82); c.lineTo(1, -long * 0.82); c.quadraticCurveTo(3, -long * 0.6, 1.6, 0); c.fillStyle = JADE; c.fill();
    c.beginPath(); c.ellipse(0, -long * 0.9, 5.6, 8, 0, 0, 7); c.fillStyle = JADE; c.fill(); c.beginPath(); c.ellipse(0, -long * 0.9, 3.2, 4.8, 0, 0, 7); c.fillStyle = tone; c.fill(); c.beginPath(); c.arc(0, -long * 0.87, 1.5, 0, 7); c.fillStyle = "#f7efdb"; c.fill(); c.restore();
  };
  [[-1.12, 42], [-0.82, 49], [-0.5, 54], [-0.18, 56], [0.14, 52]].forEach(([a, long], i) => feather(a, long, i % 2 ? AZURE : CRIMSON));
  c.fillStyle = JADE; c.beginPath(); c.moveTo(42, middle + 13); c.bezierCurveTo(50, middle + 2, 64, middle + 4, 66, middle - 8); c.bezierCurveTo(67, middle - 18, 60, middle - 24, 66, middle - 32); c.bezierCurveTo(73, middle - 38, 81, middle - 32, 79, middle - 25); c.bezierCurveTo(75, middle - 17, 80, middle - 8, 77, middle + 5); c.bezierCurveTo(73, middle + 24, 54, middle + 32, 42, middle + 25); c.closePath(); c.fill();
  c.fillStyle = CRIMSON; c.beginPath(); c.moveTo(79, middle - 31); c.lineTo(89, middle - 27); c.lineTo(79, middle - 25); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(50, middle + 15); c.bezierCurveTo(58, middle + 8, 68, middle + 9, 72, middle + 2); c.bezierCurveTo(73, middle + 17, 62, middle + 25, 50, middle + 22); c.closePath(); c.fill();
  c.strokeStyle = CRIMSON; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); for (const [x, up] of [[68, -45], [73, -48], [79, -46]]) { c.moveTo(72, middle - 35); c.lineTo(x, middle + up); } c.stroke();
  c.beginPath(); for (const x of [55, 63]) { c.moveTo(x, middle + 27); c.lineTo(x + 2, middle + 42); c.moveTo(x + 2, middle + 42); c.lineTo(x - 4, middle + 45); c.moveTo(x + 2, middle + 42); c.lineTo(x + 7, middle + 45); } c.stroke();
  c.fillStyle = "#f7efdb"; c.beginPath(); c.arc(73, middle - 30, 1.9, 0, 7); c.fill();
}
/** Only the sign of a tile, without the tile, on a field that is 100 wide. */
export function paintSign(c: Ctx, tile: number, height: number) {
  const kind = kindOf(tile), n = kind % 9, red = RED.includes(tile), middle = height / 2;
  const at = ([column, row]: [number, number]): [number, number] => [23 + column * 27, height * 0.2 + row * height * 0.205];
  if (kind >= 27) {
    const honor = kind - 27;
    if (honor === 4) {
      // The white dragon is a frame with turned corners.
      const x = 20, y = height * 0.15, w = 60, h = height * 0.7;
      c.strokeStyle = AZURE; c.lineWidth = 5.4; rounded(c, x, y, w, h, 5); c.stroke(); c.lineWidth = 1.8; rounded(c, x + 8, y + 8, w - 16, h - 16, 3); c.stroke();
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const px = 50 - a * (w / 2 - 8), py = y + h / 2 - b * (h / 2 - 8); c.lineWidth = 2; c.beginPath(); c.moveTo(px + a * 13, py); c.lineTo(px + a * 13, py + b * 7); c.lineTo(px + a * 6, py + b * 7); c.lineTo(px + a * 6, py + b * 13); c.lineTo(px, py + b * 13); c.stroke(); }
    } else write(c, HONORS[honor], 50, middle + 4, 80, { color: honor === 5 ? JADE : honor === 6 ? CRIMSON : INK, font: SERIF, weight: 900 });
    return;
  }
  const suit = Math.floor(kind / 9);
  if (suit === 0) {
    write(c, NUMBERS[n], 49, height * 0.3, 52, { color: red ? FIVE : INK, font: SERIF, weight: 900 });
    write(c, "萬", 50, height * 0.7, 54, { color: red ? FIVE : CRIMSON, font: SERIF, weight: 900 });
  } else if (suit === 1) {
    if (!n) greatCoin(c, 50, middle, 36);
    else for (const place of SPREAD[n]) { const [x, y] = at(place), low = place[1] > 1.4, color = red ? FIVE : n === 4 && place[1] === 1.5 ? CRIMSON : low ? JADE : AZURE; coin(c, x, y, n < 5 ? 14.5 : 12, color, red ? FIVE : low ? CRIMSON : color); }
  } else if (n === 0) peacock(c, middle);
  else for (const place of SPREAD[n]) { const [x, y] = at(place); stalk(c, x, y, n < 3 ? 40 : 26, n < 3 ? 12 : 10.5, red ? FIVE : place[0] === 1 ? CRIMSON : JADE); }
}
/** The kind that an indicator makes a dora: the next one in its row. */
export const doraOf = (kind: number) => kind < 27 ? Math.floor(kind / 9) * 9 + (kind % 9 + 1) % 9 : kind < 31 ? 27 + (kind - 26) % 4 : 31 + (kind - 30) % 3;
/** A tile that is a dora has a corner of gold, so that nobody takes the indicator for it. */
export function goldCorner(c: Ctx, height: number) {
  const shine = c.createLinearGradient(0, 0, 34, 34); for (const [at, tone] of [[0, "#b47a22"], [0.4, "#ffe9a8"], [0.62, "#e3a63c"], [1, "#9a631a"]] as const) shine.addColorStop(at, tone);
  c.save(); rounded(c, 2, 2, 96, height - 4, 11); c.clip(); c.fillStyle = shine; c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.quadraticCurveTo(13, 13, 0, 30); c.closePath(); c.fill(); c.strokeStyle = "#7d4f14"; c.lineWidth = 1; c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(13, 13, 0, 30); c.stroke(); c.restore();
  rounded(c, 2.5, 2.5, 95, height - 5, 11); c.strokeStyle = "#dca23cc0"; c.lineWidth = 2.6; c.stroke();
}
function paintTile(c: Ctx, tile: number, height: number) {
  const red = RED.includes(tile);
  cut(c, height, (sign) => paintSign(sign, tile, height), red);
  paintNumber(c, tile);
}
/** A small number in the corner helps on a phone, where nine circles are hard to count. */
export function paintNumber(c: Ctx, tile: number) {
  const red = RED.includes(tile), kind = kindOf(tile);
  if (kind < 27) write(c, String(kind % 9 + 1), 88, 14.5, 19, { color: red ? FIVE : "#7d7664", weight: 800 });
}
/** Bone with its quiet grain, a little darker to its edges. */
function bone(c: Ctx, height: number) {
  const light = c.createLinearGradient(0, 0, 60, height); light.addColorStop(0, "#fffaf0"); light.addColorStop(0.55, "#f8f0dd"); light.addColorStop(1, "#efe3c8"); c.fillStyle = light; c.fill(); c.save(); c.clip();
  let seed = 23; const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = next() * 100, sway = next() * 5 - 2.5; c.strokeStyle = i % 3 ? "#c9ab7414" : "#ffffff40"; c.lineWidth = 0.4 + next() * 1.3; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + sway, height / 2, x + sway * 0.3, height); c.stroke(); }
  c.restore();
}
/** The back: jade lacquer with the hemp leaves of old lattice windows in gold. */
function jadeBack(c: Ctx, height: number) {
  const light = c.createLinearGradient(0, 0, 50, height); light.addColorStop(0, "#35866a"); light.addColorStop(1, "#1d5d48"); c.fillStyle = light; c.fill(); c.save(); rounded(c, 10, 10, 80, height - 20, 7); c.clip(); c.strokeStyle = "#e6c67a5c"; c.lineWidth = 0.9;
  const s = 20, h = s * Math.sqrt(3) / 2; c.beginPath();
  for (let row = -1; row < height / h + 1; row++) for (let i = -1; i < 7; i++) { const x = i * s + (row % 2 ? s / 2 : 0), y = row * h + 4, top: [number, number][] = [[x, y], [x + s, y], [x + s / 2, y + h]], low: [number, number][] = [[x + s, y], [x + s / 2, y + h], [x + s * 1.5, y + h]]; for (const one of [top, low]) { const mx = (one[0][0] + one[1][0] + one[2][0]) / 3, my = (one[0][1] + one[1][1] + one[2][1]) / 3; for (const [px, py] of one) { c.moveTo(px, py); c.lineTo(mx, my); } c.moveTo(...one[0]); c.lineTo(...one[1]); c.lineTo(...one[2]); } }
  c.stroke(); c.restore(); c.strokeStyle = "#e6c67a9a"; c.lineWidth = 1.5; rounded(c, 9, 9, 82, height - 18, 8); c.stroke();
}
const GOLD = "#d8b268";
/** Clouds curled up in a corner of the table, drawn towards the middle. */
function clouds(c: Ctx, x: number, y: number, a: number, b: number) {
  c.save(); c.translate(x, y); c.scale(a, b); c.lineWidth = 2.2; c.strokeStyle = `${GOLD}88`; c.lineCap = "round";
  const curl = (px: number, py: number, r: number, turn: number) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, w = turn + u * 8.4, far = r * (1 - u * 0.86); c.lineTo(px + Math.cos(w) * far, py + Math.sin(w) * far); } c.stroke(); };
  curl(30, 30, 21, 2.4); curl(66, 24, 14, 2.9); curl(24, 66, 14, 1.8); curl(92, 20, 8, 3); curl(20, 92, 8, 1.7);
  c.beginPath(); c.moveTo(100, 12); c.quadraticCurveTo(140, 10, 176, 12); c.moveTo(12, 100); c.quadraticCurveTo(10, 140, 12, 176); c.stroke(); c.restore();
}
/** Waves of the sea, the old pattern of scales. */
function waves(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.lineWidth = 1.1; c.strokeStyle = `${GOLD}30`;
  for (let row = Math.ceil(h / r * 2); row >= -1; row--) for (let i = -1; i <= w / r / 2 + 1; i++) { const px = x + i * r * 2 + (row % 2 ? r : 0), py = y + row * r / 2; for (const part of [1, 0.66, 0.33]) { c.beginPath(); c.arc(px, py, r * part, Math.PI, 0); c.stroke(); } }
}
export const mahjongArt: Art = {
  glow: 0xf0bd5a, wood: ["#2b1b14", "#060303"],
  ground(c, _, height) {
    felt(c, "#175a5c", "#07282c", "#00000000", height);
    // Short threads, pressed in every direction.
    let seed = 91; const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { const x = next() * 1000, y = next() * height, a = next() * 3.14, long = 3 + next() * 6; c.strokeStyle = next() > 0.5 ? "#bff0e40d" : "#00100f1c"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke(); }
    const middle = height / 2, edge = 20;
    c.strokeStyle = `${GOLD}b0`; c.lineWidth = 3.4; rounded(c, edge, edge, 1000 - edge * 2, height - edge * 2, 14); c.stroke(); c.strokeStyle = `${GOLD}60`; c.lineWidth = 1.4; rounded(c, edge + 9, edge + 9, 982 - edge * 2, height - edge * 2 - 18, 9); c.stroke();
    for (const a of [1, -1]) for (const b of [1, -1]) clouds(c, a > 0 ? edge + 6 : 994 - edge, b > 0 ? edge + 6 : height - edge - 6, a, b);
    // The middle: dark lacquer with waves under a frame of gold.
    c.save(); c.shadowColor = "#000c"; c.shadowBlur = 26; rounded(c, 358, middle - 142, 284, 284, 20); c.fillStyle = "#0a1a1c"; c.fill(); c.restore();
    c.save(); rounded(c, 358, middle - 142, 284, 284, 20); c.clip(); waves(c, 358, middle - 142, 284, 290, 20); const deep = c.createRadialGradient(500, middle, 20, 500, middle, 170); deep.addColorStop(0, "#071214f0"); deep.addColorStop(0.6, "#07121490"); deep.addColorStop(1, "#07121400"); c.fillStyle = deep; c.fillRect(358, middle - 142, 284, 284); c.restore();
    const gold = c.createLinearGradient(358, middle - 142, 642, middle + 142); for (const [at, tone] of [[0, "#f6dc9c"], [0.3, "#a87a34"], [0.55, "#f2d08a"], [0.8, "#8c6228"], [1, "#e8c67e"]] as const) gold.addColorStop(at, tone);
    c.strokeStyle = gold; c.lineWidth = 5; rounded(c, 358, middle - 142, 284, 284, 20); c.stroke(); c.lineWidth = 1.4; rounded(c, 367, middle - 133, 266, 266, 14); c.stroke();
  },
  face(c, face, height) {
    rounded(c, 1, 1, 98, height - 2, 12);
    if (face === "back") jadeBack(c, height); else bone(c, height);
    rounded(c, 1, 1, 98, height - 2, 12); c.strokeStyle = face === "back" ? "#123f30" : "#c4b48e"; c.lineWidth = 2; c.stroke();
    if (face === "back") return;
    paintTile(c, parseInt(face), height);
    if (face.endsWith("*")) goldCorner(c, height);
  },
};
