import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { seatTone } from "@/features/perabel/games/quoridor/quoridor-config";
import type { Rail } from "@/features/perabel/games/quoridor/scene/quoridor-layout";
import { planksOf, rounded, write, type Ctx } from "@/features/perabel/games/table-game/paint";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { leaf } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

/** What is engraved on the plate of a player. `turn` is the viewer's own one, `next` that of anybody else who has to move. */
export type Name = { seat: number; name: string; photo: string; left: number; /** The number that rolls away, and how far it has. */ before: number; roll: number; turn: boolean; next: boolean };
const INK = "#3a1c08", GILT = "#f3d596";

function brassOf(c: Ctx, w: number, h: number) {
  const made = c.createLinearGradient(0, 0, w * 0.25, h);
  for (const [at, color] of [[0, "#f6dc97"], [0.35, "#e4b85e"], [0.62, "#d2a047"], [1, "#b9822f"]] as const) made.addColorStop(at, color);
  return made;
}
/** The signs on the heads of the pawns, so that a plate and its pawn are found together without their colour. */
function emblem(c: Ctx, seat: number, x: number, y: number, r: number, color: string) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.lineWidth = r * 0.34; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
  if (seat % 4 === 0) c.arc(0, 0, r * 0.72, 0, 7);
  else if (seat % 4 === 1) { c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.8, 0); c.moveTo(0, -r * 0.8); c.lineTo(0, r * 0.8); }
  else if (seat % 4 === 2) { c.moveTo(0, -r * 0.9); c.lineTo(r * 0.9, 0); c.lineTo(0, r * 0.9); c.lineTo(-r * 0.9, 0); c.closePath(); }
  else { c.moveTo(-r * 0.4, -r * 0.75); c.lineTo(-r * 0.4, r * 0.75); c.moveTo(r * 0.4, -r * 0.75); c.lineTo(r * 0.4, r * 0.75); }
  c.stroke(); c.restore();
}
function paintName(c: Ctx, w: number, h: number, { seat, name, photo, left, before, roll, turn, next }: Name) {
  c.clearRect(0, 0, w, h); c.save(); rounded(c, 0, 0, w, h, h * 0.16); c.clip();
  if (turn) { c.fillStyle = brassOf(c, w, h); c.fillRect(0, 0, w, h); c.globalAlpha = 0.06; c.strokeStyle = "#5a3000"; for (let y = 1; y < h; y += 3) { c.beginPath(); c.moveTo(0, y + Math.sin(y) * 1.5); c.lineTo(w, y + Math.cos(y * 1.7) * 1.5); c.stroke(); } c.globalAlpha = 1; }
  else planksOf(c, 0, 0, w, h, next ? "#6d4022" : "#4f2b17", "#22100a");
  c.restore();
  // A fine line all round, which is brighter for whoever has to move
  const edge = h * 0.07; rounded(c, edge, edge, w - edge * 2, h - edge * 2, h * 0.11); c.strokeStyle = turn ? "#7a4714" : next ? "#f1c565" : "#b08a4c"; c.lineWidth = h * (next ? 0.035 : 0.02); c.stroke();
  const tight = w < h * 4, r = h * (tight ? 0.28 : 0.31), x = h * (tight ? 0.45 : 0.53), y = h / 2, ink = turn ? INK : GILT;
  portrait(c, { photo, active: false }, seat, x, y, r, photoOf);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = turn ? "#fff0c4" : "#e9c987"; c.lineWidth = h * 0.085; c.stroke(); c.strokeStyle = seatTone(seat); c.lineWidth = h * 0.055; c.stroke();
  // The walls that are left, in a well of their own
  const well = h * (tight ? 0.7 : 0.92), from = w - well - h * 0.14; rounded(c, from, h * 0.16, well, h * 0.68, h * 0.11); c.fillStyle = turn ? "#532a0d" : "#1d0c06"; c.fill(); c.strokeStyle = "#c79a4b"; c.lineWidth = h * 0.018; c.stroke();
  c.save(); rounded(c, from, h * 0.18, well, h * 0.64, h * 0.09); c.clip();
  const number = (value: number, off: number) => write(c, String(value), from + well * 0.5, y + h * 0.02 + off * h * 0.62, h * 0.46, { color: value ? "#ffe2a4" : "#a58558", weight: 800, max: well * 0.8 });
  if (roll < 1) { number(before, -roll); number(left, 1 - roll); } else number(left, 0);
  c.restore();
  const mark = h * (tight ? 0.085 : 0.13), text = x + r + h * (tight ? 0.13 : 0.2 + 0.13 * 2.7), badge = tight ? x + r * 0.8 : x + r + h * 0.2 + mark, low = tight ? y + r * 0.8 : y;
  // Where there is little room the sign sits on the edge of the picture, so that the name keeps its letters.
  if (tight) { c.beginPath(); c.arc(badge, low, mark * 1.75, 0, 7); c.fillStyle = turn ? "#f0cd83" : "#3a1d0f"; c.fill(); }
  emblem(c, seat, badge, low, mark, turn ? "#6d3f12" : "#d3a85b");
  c.shadowColor = turn ? "#fff3cf88" : "#0009"; c.shadowOffsetY = turn ? 1.5 : -1.5;
  write(c, name, text, y + h * 0.02, h * (tight ? 0.34 : 0.37), { color: ink, weight: 800, align: "left", max: from - text - h * 0.1 });
  c.shadowColor = "transparent"; c.shadowOffsetY = 0;
}
export type Winner = { seat: number; name: string; photo: string; won: string; reason: string };
function paintWinner(c: Ctx, w: number, h: number, { seat, name, photo, won, reason }: Winner, shown: number) {
  c.clearRect(0, 0, w, h); c.save(); rounded(c, 0, 0, w, h, h * 0.12); c.clip(); planksOf(c, 0, 0, w, h, "#5a3219", "#22100a"); c.restore();
  const edge = h * 0.06; rounded(c, edge, edge, w - edge * 2, h - edge * 2, h * 0.08); c.strokeStyle = "#e2b45c"; c.lineWidth = h * 0.016; c.stroke();
  const r = h * 0.29, x = h * 0.53, y = h / 2; portrait(c, { photo, active: false }, seat, x, y, r, photoOf);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = "#f6dc97"; c.lineWidth = h * 0.06; c.stroke(); c.strokeStyle = seatTone(seat); c.lineWidth = h * 0.034; c.stroke();
  const from = x + r + h * 0.2, max = w - from - h * 0.28, mid = from + max / 2; c.globalAlpha = shown;
  write(c, name, mid, h * (reason ? 0.32 : 0.39), h * 0.33, { color: "#ffe9bd", weight: 800, align: "center", max }); write(c, won, mid, h * (reason ? 0.59 : 0.69), h * 0.2, { color: "#e9bd68", weight: 750, align: "center", max });
  if (reason) write(c, reason, mid, h * 0.79, h * 0.13, { color: "#d8c3a0", weight: 600, align: "center", max });
  c.globalAlpha = 1;
}

/** The names before the players, and the large plate at the end. */
export function createPlates(stage: Stage, parent: THREE.Object3D, rails: readonly Rail[]) {
  const sharp = stage.compact ? 190 : 230, used: { dispose: () => void }[] = [];
  function sheet(w: number, d: number) {
    const canvas = document.createElement("canvas"); canvas.width = Math.round(w * sharp); canvas.height = Math.round(d * sharp);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = stage.anisotropy; used.push(texture);
    return { c: canvas.getContext("2d")!, texture, w: canvas.width, h: canvas.height };
  }
  const plates = rails.map(({ plate, z, top }) => {
    const paper = sheet(plate.w, plate.d), material = madeOf(new THREE.MeshStandardMaterial({ map: paper.texture, emissiveMap: paper.texture, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.55, envMapIntensity: 0.5, transparent: true }), "plain", { depth: 0 });
    const mesh = new THREE.Mesh(leaf(plate.w, plate.d, plate.d * 0.16), material); mesh.position.set(plate.x, top + 0.012, z); mesh.receiveShadow = true; mesh.userData.moves = true; parent.add(mesh); stage.own([material]);
    return { ...paper, material, told: "" };
  });
  const W = 5.6, H = 1.5, paper = sheet(W - 0.14, H - 0.14), rim = madeOf(new THREE.MeshStandardMaterial({ color: 0xc79a4b, roughness: 0.28, metalness: 0.85, transparent: true }), "plain", { depth: 0 }), front = new THREE.MeshBasicMaterial({ map: paper.texture, transparent: true, toneMapped: false });
  const last = new THREE.Group(), frame = new THREE.Mesh(new RoundedBoxGeometry(W, 0.1, H, 4, 0.045), rim), face = new THREE.Mesh(leaf(W - 0.14, H - 0.14, 0.13).translate(0, 0.054, 0), front);
  frame.castShadow = true; frame.renderOrder = 10; face.renderOrder = 11; last.add(frame, face); last.visible = false; last.userData.moves = true; parent.add(last); stage.own([rim, front]);
  let told = "";
  return {
    /** Paints a plate again if something on it has changed. */
    name(next: Name) { const plate = plates[next.seat], key = JSON.stringify(next); if (plate.told === key) return; plate.told = key; paintName(plate.c, plate.w, plate.h, next); plate.texture.needsUpdate = true; },
    /** How brightly the plate of a player shines. */
    shine(seat: number, power: number) { plates[seat].material.emissiveIntensity = 0.16 + 0.34 * power; },
    winner(who: Winner | null, seen: number, text: number, high = 1.25, lean = 0.42) {
      last.visible = !!who && seen > 0.01;
      if (!who || !last.visible) return;
      const shown = Math.round(text * 8) / 8, key = JSON.stringify([who, shown]); if (told !== key) { told = key; paintWinner(paper.c, paper.w, paper.h, who, shown); paper.texture.needsUpdate = true; }
      // Its shadow would be there before the plate itself.
      frame.castShadow = seen > 0.6;
      last.position.set(0, high - 0.16 * (1 - seen), 0.15); last.rotation.x = lean; last.scale.setScalar(0.965 + 0.035 * seen); rim.opacity = front.opacity = seen;
    },
    dispose() { for (const one of used) one.dispose(); last.traverse((thing) => { if (thing instanceof THREE.Mesh) thing.geometry.dispose(); }); },
  };
}
export type Plates = ReturnType<typeof createPlates>;
