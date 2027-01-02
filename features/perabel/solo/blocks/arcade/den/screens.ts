import { seeded, sheet } from "@/features/perabel/games/table/stage/textures";
import { COIN, GEM, HEART, NOBI, STAR, stamp, type Sprite } from "@/features/perabel/solo/blocks/arcade/den/sprites";

const S = 256, GIFTS: readonly Sprite[] = [COIN, STAR, GEM, HEART], SPARKS = ["#ffe45c", "#ff7fc0", "#5ad8ff", "#8dff8a", "#ffffff", "#ff9a4a"];
type Burst = { x: number; y: number; at: number; tone: number; many: number; own: number };

/** What runs on the four screens of the room, in the four quarters of one picture: Nobi on the way through the hills, Nobi's room with a shelf of finds, the machine with a turning block, and a night drive with the sound of the radio. */
export function createScreens() {
  const { context: c, texture } = sheet(S * 2), random = seeded(85), dots = Array.from({ length: 40 }, () => [random() * S, random() * S, .4 + random()]);
  let x = 96, goal = 96, way = 1, walked = 0, hop = 0, rain = 0, party = 0, secret = 0, grown = 0, size = 0, turn = 0, turned = 0, beat = 0, clock = 0, golden = 0;
  const bursts: Burst[] = [];
  const text = (said: string, at: number, y: number, tall: number, color: string) => { c.font = `900 ${tall}px monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#12082c"; c.fillText(said, at + 3, y + 3); c.fillStyle = color; c.fillText(said, at, y); };
  const quarter = (at: number, draw: () => void) => { c.save(); c.translate(at % 2 * S, Math.floor(at / 2) * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); draw(); c.restore(); };
  const nobi = (left: number, ground: number, dot: number, air: number, running: boolean) => { const rows = air > 2 ? NOBI.leap : running && Math.floor(clock * 9) % 2 ? NOBI.step : NOBI.stand; stamp(c, rows, left, ground - rows.length * dot - air, dot, way < 0, undefined); };

  const hills = () => {
    c.fillStyle = "#58b8e8"; c.fillRect(0, 0, S, 120); c.fillStyle = "#8fd6ee"; c.fillRect(0, 84, S, 60); c.fillStyle = "#c8eef0"; c.fillRect(0, 124, S, 40);
    const far = walked * 30 + clock * 6;
    for (let i = 0; i < 5; i++) { const left = Math.round(((i * 74 - far * .3) % 370 + 370) % 370 - 70); c.fillStyle = "#f4fbff"; c.fillRect(left, 30 + i * 13 % 40, 44, 10); c.fillRect(left + 10, 22 + i * 13 % 40, 22, 10); }
    for (const [pace, color, tall, step] of [[.45, "#5fa86a", 70, 64], [.75, "#3f8a55", 44, 48]] as const) for (let i = 0; i < 8; i++) { const left = ((i * step - far * pace) % (step * 7) + step * 7) % (step * 7) - step; c.fillStyle = color; for (let k = 0; k < 6; k++) c.fillRect(Math.round(left + k * 6), Math.round(206 - tall * (k + 1) / 6), step * 1.25 - k * 12, tall); }
    c.fillStyle = "#6ecb4a"; c.fillRect(0, 206, S, 10); c.fillStyle = "#a4643a"; c.fillRect(0, 216, S, 40);
    c.fillStyle = "#7f4727"; for (let i = 0; i < 12; i++) { const left = Math.round(((i * 32 - far) % 320 + 320) % 320 - 32); c.fillRect(left, 222, 18, 6); c.fillRect(left + 14, 238, 18, 6); }
    for (let i = 0; i < 3; i++) { const left = ((i * 110 + 60 - far) % 330 + 330) % 330 - 30, up = 120 + 10 * Math.sin(clock * 3 + i); stamp(c, COIN, left, up, 4); }
    if (rain > 0) for (const [a, b, pace] of dots.slice(0, 22)) stamp(c, GIFTS[Math.floor(a) % 4], a, (b + (1.6 - rain) * 260 * pace) % 290 - 40, 3);
    nobi(x - 20, 206, 4 + Math.round(size * .6), Math.sin(Math.min(1, hop) * Math.PI) * 54, Math.abs(goal - x) > 3);
  };
  const home = () => {
    c.fillStyle = "#3a2a5c"; c.fillRect(0, 0, S, S); c.fillStyle = "#4a3773"; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 16, 200);
    c.fillStyle = "#10143a"; c.fillRect(22, 26, 70, 62); c.fillStyle = "#ffe9a8"; c.fillRect(62, 38, 16, 16); for (const [a, b] of dots.slice(0, 7)) c.fillRect(26 + a % 62, 30 + b % 54, 2, 2); c.fillStyle = "#c98d52"; c.fillRect(16, 20, 82, 6); c.fillRect(16, 88, 82, 6);
    // Every clear in a row puts another find on the shelves.
    for (let j = 0; j < 3; j++) { c.fillStyle = "#c98d52"; c.fillRect(126, 64 + j * 48, 112, 8); c.fillStyle = "#8a5a34"; c.fillRect(126, 72 + j * 48, 112, 3); }
    for (let i = 0; i < Math.min(12, grown); i++) { const fresh = i === grown - 1 ? Math.abs(Math.sin(clock * 6)) * 6 : 0, rows = GIFTS[i % 4]; stamp(c, rows, 130 + i % 4 * 27, 64 + Math.floor(i / 4) * 48 - rows.length * 3 - fresh, 3); }
    c.fillStyle = "#8a5a3c"; c.fillRect(0, 206, S, 50); c.fillStyle = "#6f452c"; for (let i = 0; i < 4; i++) c.fillRect(0, 216 + i * 12, S, 3);
    c.fillStyle = "#e0506a"; c.fillRect(20, 214, 90, 14);
    nobi(36 + Math.sin(clock * .7) * 10, 216, 5 + Math.round(size * .6), rain > 0 ? Math.abs(Math.sin(clock * 9)) * 24 : 0, false);
  };
  const machine = () => {
    c.fillStyle = "#06180f"; c.fillRect(0, 0, S, S); c.strokeStyle = "#0f4a2c"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, S); c.moveTo(0, i * 32); c.lineTo(S, i * 32); c.stroke(); }
    // A block of four turns with the one on the board; each dot is set for itself, as on an old machine.
    const cos = Math.cos(turned), sin = Math.sin(turned), dot = 6, big = 24 + size * 2;
    for (let j = -14; j < 14; j++) for (let i = -14; i < 14; i++) { const a = (i + .5) * dot, b = (j + .5) * dot, u = (a * cos + b * sin) / big + 1.5, v = (-a * sin + b * cos) / big + 1, on = v >= 0 && v < 1 ? u >= 0 && u < 3 : v >= 1 && v < 2 && u >= 1 && u < 2; if (!on) continue; const e = u % 1, f = v % 1; c.fillStyle = e < .2 || f < .2 ? "#d6ffd0" : e > .8 || f > .8 ? "#2c9a52" : "#62e884"; c.fillRect(128 + i * dot, 112 + j * dot, dot - 1, dot - 1); }
    for (let i = 0; i < Math.min(12, grown); i++) { c.fillStyle = i % 3 ? "#62e884" : "#ffe45c"; c.fillRect(22 + i * 18, 222, 12, 12); }
    c.fillStyle = "#2c9a52"; c.fillRect(18, 240, 220, 3); c.font = "700 20px monospace"; c.textAlign = "left"; c.fillStyle = "#62e884"; c.fillText(rain > 0 ? "> NICE!" : Math.floor(clock * 2) % 2 ? "> READY_" : "> READY", 16, 24);
  };
  const drive = () => {
    c.fillStyle = "#1a1048"; c.fillRect(0, 0, S, 120); c.fillStyle = "#58207a"; c.fillRect(0, 70, S, 60); for (const [a, b] of dots) { c.fillStyle = "#cfe4ff"; c.fillRect(a, b * .4, 2, 2); }
    for (let i = 0; i < 16; i++) { const tall = 20 + dots[i][0] % 46; c.fillStyle = "#120a30"; c.fillRect(i * 16, 126 - tall, 16, tall); c.fillStyle = "#ffd36a"; for (let k = 0; k < tall / 10 - 1; k++) if (dots[(i * 3 + k) % 40][0] % 3 > 1.4) c.fillRect(i * 16 + 4 + k % 2 * 5, 130 - tall + k * 10, 3, 4); }
    for (let y = 126; y < 190; y += 4) { const near = (y - 122) / 68, dark = Math.floor(4 / near + clock * 7) % 2 === 0; c.fillStyle = dark ? "#2b2450" : "#332b5e"; c.fillRect(0, y, S, 4); if (dark) { c.fillStyle = "#ffe45c"; c.fillRect(126 - near * 5, y, 4 + near * 8, 4); } }
    c.fillStyle = "#0a0820"; c.fillRect(0, 190, S, 66);
    // The music of the room as bars of dots
    for (let i = 0; i < 16; i++) { const tall = Math.round(1 + (1.6 + 4 * beat) * Math.abs(Math.sin(clock * (2.2 + i % 5 * .6) + i * 1.7))); for (let k = 0; k < tall; k++) { c.fillStyle = k > 4 ? "#ff5a7f" : k > 2 ? "#ffe45c" : "#4dffc0"; c.fillRect(i * 16 + 2, 246 - k * 9, 12, 7); } }
  };
  const hidden = (at: number) => {
    // A place in the game that nobody has told of: a garden on the moon
    c.fillStyle = "#090d2c"; c.fillRect(0, 0, S, S); for (const [a, b, pace] of dots) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(clock * pace * 2 + a)); c.fillStyle = "#cfe4ff"; c.fillRect(a, b * .7, 3, 3); } c.globalAlpha = 1;
    c.fillStyle = "#4aa8e0"; c.fillRect(180, 30, 40, 40); c.fillStyle = "#6ecb4a"; c.fillRect(190, 38, 16, 12); c.fillRect(200, 54, 14, 8);
    c.fillStyle = "#c9cde0"; c.fillRect(0, 196, S, 60); c.fillStyle = "#9aa0bc"; for (let i = 0; i < 6; i++) c.fillRect(i * 47, 208 + i * 17 % 34, 22, 6);
    for (let i = 0; i < 4; i++) { const tall = 26 + 10 * Math.sin(clock * 1.5 + i); c.fillStyle = "#3f8a55"; c.fillRect(36 + i * 58, 196 - tall, 5, tall); stamp(c, GIFTS[(i + at) % 4], 26 + i * 58, 176 - tall, 3); }
    nobi(100 + Math.sin(clock * .8) * 60, 200, 5, Math.abs(Math.sin(clock * 1.5)) * 60, true); text("SECRET", 128, 236, 30, "#8df3ff");
  };
  const sparks = (at: number) => {
    if (party <= 0) return;
    c.fillStyle = "#070320"; c.globalAlpha = Math.min(.72, party * 1.4); c.fillRect(0, 0, S, S); c.globalAlpha = 1;
    for (const each of bursts) {
      const age = (clock - each.at) / 1.15;
      if (each.own % 4 !== at || age < 0 || age > 1) continue;
      for (let i = 0; i < each.many; i++) { const a = i / each.many * 6.283 + each.tone, far = (i % 2 ? 74 : 48) * (1 - (1 - age) ** 2.4), fall = 46 * age * age; if (age > .6 && (i + Math.floor(clock * 14)) % 2) continue; c.fillStyle = SPARKS[(each.tone + i % 2) % 6]; const d = age < .5 ? 7 : 5; c.fillRect(Math.round((each.x + Math.cos(a) * far) / 5) * 5, Math.round((each.y + Math.sin(a) * far + fall) / 5) * 5, d, d); }
      if (age < .16) { c.fillStyle = "#ffffff"; c.fillRect(each.x - 10, each.y - 10, 20, 20); }
    }
  };
  return {
    texture,
    walk(side: number) { way = side || way; goal = Math.max(50, Math.min(206, goal + side * 17)); },
    spin(side: number) { turn += (side || 1) * Math.PI / 2; },
    jump() { if (hop <= 0) hop = .001; },
    /** Gifts rain for a moment. */
    cheer() { rain = 1.6; if (hop <= 0) hop = .001; },
    /** Fireworks of dots on every screen; each shell goes up at its own time and place. */
    fireworks(seconds: number) { party = Math.max(party, seconds); for (let i = 0; i < Math.round(seconds * 9); i++) bursts.push({ x: 50 + Math.random() * 156, y: 50 + Math.random() * 100, at: clock + i / 9 + Math.random() * .2, tone: Math.floor(Math.random() * 6), many: 14 + Math.floor(Math.random() * 4) * 2, own: i }); while (bursts.length > 60) bursts.shift(); },
    grow(combo: number) { grown = combo; },
    hide(seconds: number) { secret = seconds; },
    gold(seconds: number) { golden = seconds; },
    get busy() { return party > 0; },
    step(seconds: number, heat: number) {
      clock += seconds;
      const before = x;
      x += (goal - x) * (1 - Math.exp(-seconds * 7)); walked += (x - before) / 40;
      // Without a word from the player Nobi goes back to the middle by and by.
      goal += (110 - goal) * Math.min(1, seconds * .22);
      if (hop > 0) { hop += seconds * 1.9; if (hop >= 1) hop = 0; }
      rain = Math.max(0, rain - seconds); party = Math.max(0, party - seconds); secret = Math.max(0, secret - seconds); golden = Math.max(0, golden - seconds);
      size += (Math.min(5, grown * .8) - size) * (1 - Math.exp(-seconds * 3)); turned += (turn - turned) * (1 - Math.exp(-seconds * 11)); beat += (heat - beat) * Math.min(1, seconds * 3);
    },
    draw() {
      [hills, home, machine, drive].forEach((scene, at) => quarter(at, () => { if (secret > 0) hidden(at); else scene(); if (golden > 0 && !at) { c.globalAlpha = .5 + .5 * Math.sin(clock * 9); stamp(c, STAR, x - 22, 92, 5); c.globalAlpha = 1; } sparks(at); }));
      texture.needsUpdate = true;
    },
  };
}
export type Screens = ReturnType<typeof createScreens>;
