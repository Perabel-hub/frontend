import type * as THREE from "three";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";

/** What the light of the lamp passes on its way to the table. */
export type Cookie = "window" | "lattice" | "lantern" | "reading" | "palm" | "maple" | "blinds";
type Draw = (c: CanvasRenderingContext2D, random: () => number) => void;
const SIZE = 512;

/** Leaves on a branch, as shadows without a sharp edge. */
function branch(c: CanvasRenderingContext2D, random: () => number, x: number, y: number, turn: number, long: number, leaf: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillRect(0, -2, long, 4);
  for (let i = 0; i < long / leaf * 1.6; i++) {
    c.save();
    c.translate((i + 1) * leaf / 1.6, 0);
    c.rotate((i % 2 ? 1 : -1) * (.7 + random() * .5));
    c.beginPath(); c.ellipse(leaf * .8, 0, leaf * .8, leaf * .3, 0, 0, 7); c.fill();
    c.restore();
  }
  c.restore();
}
const draws: Record<Cookie, Draw> = {
  window(c, random) {
    // Panes with bars between them, and a twig before the glass
    c.fillStyle = "#0008";
    for (const x of [92, 420]) c.fillRect(x - 9, 0, 18, SIZE);
    for (const y of [60, 452]) c.fillRect(0, y - 9, SIZE, 18);
    c.fillStyle = "#0009";
    for (const [x, y, turn, long] of [[-10, 130, .35, 220], [-10, 330, -.2, 170], [530, 90, 2.7, 200], [520, 400, 3.5, 230], [250, -20, 1.9, 140]]) branch(c, random, x, y, turn, long, 26);
  },
  lattice(c, random) {
    c.fillStyle = "#0007";
    for (let i = 0; i <= 8; i++) { c.fillRect(i * 64 - 5, 0, 10, SIZE); if (i % 2) c.fillRect(0, i * 64 - 4, SIZE, 8); }
    c.fillStyle = "#0008";
    for (const [x, y, turn, long] of [[-10, 60, .5, 260], [520, 470, 3.6, 220]]) branch(c, random, x, y, turn, long, 20);
  },
  lantern(c) {
    // Ribs of a paper lantern, seen from inside
    c.strokeStyle = "#0005"; c.lineWidth = 7;
    for (let r = 60; r < 400; r += 44) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    c.strokeStyle = "#0004"; c.lineWidth = 9;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .1; c.beginPath(); c.moveTo(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60); c.lineTo(256 + Math.cos(a) * 380, 256 + Math.sin(a) * 380); c.stroke(); }
  },
  reading(c) {
    // A shade with a bright middle and rings from its glass
    const fade = c.createRadialGradient(256, 256, 60, 256, 256, 256);
    fade.addColorStop(0, "#0000"); fade.addColorStop(.62, "#0002"); fade.addColorStop(.8, "#0000"); fade.addColorStop(1, "#000a");
    c.fillStyle = fade; c.fillRect(0, 0, SIZE, SIZE);
  },
  palm(c) {
    c.fillStyle = "#0009";
    for (const [x, y, turn] of [[-20, 40, .5], [540, -10, 2.4], [-30, 480, -.4]]) {
      c.save(); c.translate(x, y); c.rotate(turn);
      for (let i = 0; i < 22; i++) for (const side of [-1, 1]) {
        c.save(); c.translate(i * 11, 0); c.rotate(side * (.95 - i * .02));
        c.beginPath(); c.ellipse(55 - i, 0, 55 - i, 4, 0, 0, 7); c.fill(); c.restore();
      }
      c.restore();
    }
  },
  maple(c, random) {
    c.fillStyle = "#0008";
    for (const [x, y, turn, long] of [[-10, 90, .4, 260], [530, 60, 2.6, 240], [-20, 440, -.3, 230], [520, 430, 3.5, 240]]) branch(c, random, x, y, turn, long, 22);
  },
  blinds(c) {
    c.fillStyle = "#0006";
    for (let y = 0; y < SIZE; y += 46) c.fillRect(0, y, SIZE, 15);
  },
};
/** A soft picture for the lamp to shine through. It is never quite dark, so the game stays easy to read. */
export function cookie(name: Cookie): THREE.CanvasTexture {
  return picture(SIZE, SIZE, c => {
    const sharp = document.createElement("canvas");
    sharp.width = sharp.height = SIZE;
    const draw = sharp.getContext("2d")!;
    draws[name](draw, seeded(23));
    c.fillStyle = "#fff"; c.fillRect(0, 0, SIZE, SIZE);
    c.filter = "blur(7px)";
    c.drawImage(sharp, 0, 0);
    c.filter = "none";
    // The game in the middle gets nearly all of the light.
    const calm = c.createRadialGradient(256, 256, 40, 256, 256, 250);
    calm.addColorStop(0, "#fffc"); calm.addColorStop(.55, "#fff9"); calm.addColorStop(1, "#fff1");
    c.fillStyle = calm; c.fillRect(0, 0, SIZE, SIZE);
  });
}
