import { seeded, sheet } from "@/features/perabel/games/table/stage/textures";
import { NEON } from "@/features/perabel/solo/blocks/arcade/pictures";

const STAR = ["...#...", "...#...", ".#####.", "#######", ".#####.", "..#.#..", ".#...#."], HERO = [".####.", ".#..#.", "######", ".####.", "######", ".####.", ".#..#."], COIN = [".####.", "##..##", "#.##.#", "#.##.#", "##..##", ".####."], CROWN = ["#..#..#", "##.#.##", "#######", "#######", ".#####."];

/** What the other machines show when there is something to celebrate, in the same four quarters as their games. A hidden game takes all of it for a while. */
export function createFeast() {
  const { context: c, texture } = sheet(512), random = seeded(41), bits = Array.from({ length: 40 }, () => [random() * 256, random() * 256, .4 + random(), Math.floor(random() * 5)]);
  const sprite = (rows: string[], x: number, y: number, size: number, color: string) => { c.fillStyle = color; rows.forEach((row, j) => [...row].forEach((dot, i) => { if (dot === "#") c.fillRect(Math.round(x) + i * size, Math.round(y) + j * size, size, size); })); };
  const word = (text: string, y: number, size: number, color: string) => { c.font = `900 ${size}px Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 8; c.lineJoin = "round"; c.strokeStyle = "#180a3a"; c.strokeText(text, 128, y, 236); c.fillStyle = color; c.fillText(text, 128, y, 236); };
  const scenes: ((t: number) => void)[] = [
    t => {
      // Stars burst out of the middle.
      c.fillStyle = "#150b46"; c.fillRect(0, 0, 256, 256);
      for (const [x, , pace, tone] of bits) { const far = (x + t * 110 * pace) % 190, turn = x * 1.7; sprite(STAR, 120 + Math.cos(turn) * far, 120 + Math.sin(turn) * far, far > 90 ? 3 : 2, NEON[tone]); }
      word("JACKPOT", 128 + Math.sin(t * 4) * 6, 50, "#ffd23f");
    },
    t => {
      // The hero dances under a rain of tokens.
      c.fillStyle = "#0c2a5e"; c.fillRect(0, 0, 256, 256);
      for (const [x, y, pace] of bits.slice(0, 18)) sprite(COIN, x, (y + t * 90 * pace) % 280 - 20, 3, "#ffd23f");
      c.fillStyle = "#5b35d8"; c.fillRect(0, 216, 256, 40); for (let i = 0; i < 8; i++) { c.fillStyle = NEON[(i + Math.floor(t * 4)) % 5]; c.fillRect(i * 32 + 4, 222, 24, 8); }
      for (const [i, x] of [40, 104, 168].entries()) sprite(HERO, x + Math.sin(t * 6 + i) * 6, 158 - Math.abs(Math.sin(t * 5 + i * .8)) * 30, 8, NEON[(i * 2) % 5]);
    },
    t => {
      // Fireworks of dots
      c.fillStyle = "#08061f"; c.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 5; k++) { const own = (t * .8 + k * .37) % 1, lap = Math.floor(t * .8 + k * .37), x = 40 + ((lap * 73 + k * 51) % 176), y = 50 + ((lap * 41 + k * 29) % 90); c.fillStyle = NEON[(lap + k) % 5]; c.globalAlpha = 1 - own; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, far = own * (i % 2 ? 62 : 42); c.fillRect(Math.round((x + Math.cos(a) * far) / 4) * 4, Math.round((y + Math.sin(a) * far + own * own * 26) / 4) * 4, 6, 6); } c.globalAlpha = 1; }
      word("YEAH!", 206, 54, "#35e6ff");
    },
    t => {
      // A cup grows out of rays.
      c.save(); c.translate(128, 128); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = i % 2 ? "#ff4fb4" : "#8d2ec0"; c.beginPath(); c.moveTo(0, 0); const a = t * .8; c.lineTo(Math.cos(a) * 220, Math.sin(a) * 220); c.lineTo(Math.cos(a + .53) * 220, Math.sin(a + .53) * 220); c.fill(); } c.restore();
      sprite(CROWN, 72, 76 + Math.sin(t * 3) * 8, 16, "#ffe27a"); word("1UP", 208, 48, "#ffffff");
    },
  ];
  const secret = (t: number, at: number) => {
    // A game nobody knew of: a small traveller climbs towards the moon.
    c.fillStyle = "#0b1030"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#fff0b8"; c.beginPath(); c.arc(190, 54, 26, 0, 7); c.fill();
    for (const [x, y, pace] of bits) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * pace + x)); c.fillStyle = "#cfe4ff"; c.fillRect(x, y * .7, 3, 3); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const y = (i * 40 + t * 26) % 330 - 50, x = 60 + 70 * Math.sin(i * 2.1 + at); c.fillStyle = "#3a7d6b"; c.fillRect(x, y, 66, 10); c.fillStyle = "#8ff0c0"; c.fillRect(x, y, 66, 3); }
    sprite(HERO, 108 + Math.sin(t * 1.4) * 46, 150 - Math.abs(Math.sin(t * 2.6)) * 40, 6, "#ffd23f"); word("SECRET", 236, 30, "#8df3ff");
  };
  return {
    texture,
    draw(t: number, hidden: boolean) {
      for (let at = 0; at < 4; at++) { c.save(); c.translate(at % 2 * 256, Math.floor(at / 2) * 256); c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); if (hidden) secret(t, at); else scenes[at](t); c.restore(); }
      texture.needsUpdate = true;
    },
  };
}
