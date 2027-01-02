import { picture, seeded } from "@/features/perabel/games/table/stage/textures";

/** Cells that gather the sun: dark blue crystal with cut corners, silver lines, and a slightly different gleam in each. */
export const solar = (across: number, down: number) => picture(across * 96, down * 96, c => {
  const random = seeded(across * 31 + down);
  c.fillStyle = "#aeb9c8"; c.fillRect(0, 0, across * 96, down * 96);
  for (let x = 0; x < across; x++) for (let y = 0; y < down; y++) {
    const [l, t] = [x * 96, y * 96], shine = c.createLinearGradient(l, t, l + 96, t + 96), hue = 216 + random() * 14, light = 15 + random() * 9;
    shine.addColorStop(0, `hsl(${hue} 72% ${light + 14}%)`); shine.addColorStop(.45, `hsl(${hue + 6} 78% ${light}%)`); shine.addColorStop(1, `hsl(${hue + 14} 70% ${light * .6}%)`);
    c.fillStyle = shine;
    c.beginPath(); c.moveTo(l + 13, t + 3); c.lineTo(l + 83, t + 3); c.lineTo(l + 93, t + 13); c.lineTo(l + 93, t + 83); c.lineTo(l + 83, t + 93); c.lineTo(l + 13, t + 93); c.lineTo(l + 3, t + 83); c.lineTo(l + 3, t + 13); c.fill();
    c.fillStyle = "#b9cdf52e"; for (let k = 9; k < 92; k += 6) c.fillRect(l + 3, t + k, 90, 1);
    c.fillStyle = "#dbe6f7b0"; for (const k of [30, 64]) c.fillRect(l + k, t + 3, 2.4, 90);
  }
});
/** Plates of a ship: seams, rivets, hatches, and streaks of soot that run back from them. */
export const plates = (seed: number) => picture(1024, 512, c => {
  const random = seeded(seed);
  c.fillStyle = "#f3f5f7"; c.fillRect(0, 0, 1024, 512);
  const split = (x: number, y: number, w: number, h: number, deep: number) => {
    if (deep && (w > 90 || h > 90) && random() < .93) { const k = .3 + random() * .4; if (w > h) { split(x, y, w * k, h, deep - 1); split(x + w * k, y, w * (1 - k), h, deep - 1); } else { split(x, y, w, h * k, deep - 1); split(x, y + h * k, w, h * (1 - k), deep - 1); } return; }
    const tone = 205 + random() * 45;
    c.fillStyle = random() < .07 ? "#5b6676" : `rgb(${tone},${tone + 2},${tone + 6})`; c.fillRect(x, y, w, h);
    c.strokeStyle = "#39424f"; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.strokeStyle = "#ffffff90"; c.lineWidth = 1; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    c.fillStyle = "#5c6673"; for (let k = 8; k < w - 4; k += 13) { c.fillRect(x + k, y + 5, 2, 2); c.fillRect(x + k, y + h - 7, 2, 2); }
    if (random() < .22 && w > 44 && h > 30) { c.fillStyle = "#46505e"; for (let k = 0; k < 4; k++) c.fillRect(x + w * .25, y + h * .3 + k * 5, w * .5, 2.4); }
    if (random() < .4) { const soot = c.createLinearGradient(x, 0, x + 130, 0); soot.addColorStop(0, "#3a302855"); soot.addColorStop(1, "#3a302800"); c.fillStyle = soot; c.fillRect(x, y + h * random() * .6, 130, 5 + random() * 12); }
  };
  split(0, 0, 1024, 512, 7);
});
