import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { DeskState } from "@/features/perabel/games/table/desk";
import type { Spot } from "@/features/perabel/games/table/stage/desk-places";
import { paintDial, paintDigit, paintNote, paintPlate } from "@/features/perabel/games/table/stage/desk-paint";
import { group, leaf, put, rod } from "@/features/perabel/games/table/stage/shapes";

/** A surface that can be painted again. `scale` is how many pixels one unit gets. */
export type Face = { material: THREE.Material; paint: () => void };
export type MakeFace = (w: number, d: number, scale: number, draw: (c: CanvasRenderingContext2D) => void) => Face;
type Kit = { face: MakeFace; wood: THREE.Material; brass: THREE.Material; dark: THREE.Material };

const FLIP_MS = 420, DIGITS = 3;

/** An alarm clock lying back on its foot. The hands count the minutes and seconds of the match. */
export function createClock(root: THREE.Object3D, { x, z, w }: Spot, { face, wood, brass, dark }: Kit) {
  const r = w / 2 - 0.12, all = group(root, [x, 0.3, z]);
  all.rotation.x = 0.2;
  put(all, rod(r, 0.44, r, 48), wood);
  put(all, new THREE.TorusGeometry(r - 0.02, 0.09, 12, 56), brass, [0, 0.24, 0], { x: Math.PI / 2 });
  // Two bells with the hammer between them, on the far edge
  for (const side of [-1, 1]) put(all, new THREE.SphereGeometry(r * 0.3, 24, 12, 0, 7, 0, Math.PI / 2), brass, [side * r * 0.52, 0, -r * 0.92], { x: -Math.PI / 2, z: -side * 0.5 });
  put(all, rod(0.05, r * 0.36), brass, [0, 0, -r * 1.08], { x: Math.PI / 2 });
  let now: DeskState["clock"] = { label: "", text: "", seconds: null }, look = "";
  const dial = face(r * 2, r * 2, 180, c => paintDial(c, now));
  put(all, new THREE.CircleGeometry(r - 0.04, 56).rotateX(-Math.PI / 2), dial.material, [0, 0.226, 0]).castShadow = false;
  const hand = (long: number, wide: number, high: number, material: THREE.Material) => {
    const turn = group(all, [0, high, 0]);
    put(turn, new RoundedBoxGeometry(wide, 0.03, long, 2, 0.012), material, [0, 0, -long / 2 + 0.12]);
    return turn;
  };
  const minutes = hand(r * 0.68, 0.085, 0.27, dark), seconds = hand(r * 0.86, 0.035, 0.31, brass);
  put(all, rod(0.075, 0.1), brass, [0, 0.3, 0]);
  return {
    show(next: DeskState["clock"]) {
      now = next;
      const seen = JSON.stringify(next);
      if (seen === look) return;
      look = seen;
      dial.paint();
      const passed = next.seconds ?? 0;
      minutes.rotation.y = -passed / 3600 * 2 * Math.PI;
      seconds.rotation.y = -passed / 60 * 2 * Math.PI;
    },
  };
}

/** A counter with three cards that can fall over when the number changes. */
export function createCounter(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood, brass, dark }: Kit, reducedMotion: boolean) {
  const all = group(root, [x, 0.34, z]);
  all.rotation.x = 0.16;
  put(all, new RoundedBoxGeometry(w, 0.44, d, 4, 0.14), wood);
  const sign = d * 0.2, high = d - sign - 0.42, wide = Math.min((w - 0.3) / DIGITS - 0.08, high * 0.72), middle = -d / 2 + 0.18 + high / 2;
  put(all, new RoundedBoxGeometry((wide + 0.08) * DIGITS + 0.1, 0.1, high + 0.14, 3, 0.04), dark, [0, 0.2, middle]);
  let label = "", shown = "", from = "", start = -Infinity, urgent = false;
  const plate = face(w * 0.76, sign, 200, c => paintPlate(c, label));
  put(all, leaf(w * 0.76, sign, 0.05), plate.material, [0, 0.226, d / 2 - 0.12 - sign / 2]).castShadow = false;
  /** Half of a card with its own half of the picture. */
  const half = (upper: boolean) => {
    const made = new THREE.PlaneGeometry(wide, high / 2 - 0.012).rotateX(-Math.PI / 2).translate(0, 0, (upper ? -1 : 1) * high / 4), uv = made.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + (upper ? 0.5 : 0));
    return made;
  };
  const cards = Array.from({ length: DIGITS }, (_, i) => {
    const card = group(all, [(i - (DIGITS - 1) / 2) * (wide + 0.08), 0.262, middle]);
    const next = face(wide, high, 170, c => paintDigit(c, shown[i] ?? "", urgent)), old = face(wide, high, 170, c => paintDigit(c, from[i] ?? "", urgent));
    const lay = (upper: boolean, material: THREE.Material, parent: THREE.Object3D, y = 0) => { const mesh = put(parent, half(upper), material, [0, y, 0]); mesh.castShadow = false; return mesh; };
    lay(true, next.material, card);
    const below = lay(false, next.material, card), beforeBelow = lay(false, old.material, card, 0.004);
    const flap = group(card, [0, 0.01, 0]);
    lay(true, old.material, flap);
    lay(false, next.material, group(flap, [0, 0, 0])).parent!.rotation.x = -Math.PI;
    put(card, rod(0.025, wide + 0.05), brass, [0, 0.012, 0], { z: Math.PI / 2 });
    return { next, old, flap, below, beforeBelow };
  });
  function pose(t: number) {
    cards.forEach(({ flap, beforeBelow }, i) => {
      const falling = t < 1 && from[i] !== shown[i];
      flap.visible = beforeBelow.visible = falling;
      flap.rotation.x = Math.PI * t * t;
    });
  }
  return {
    show(next: DeskState["counter"], now = performance.now()) {
      if (label !== next.label) { label = next.label; plate.paint(); }
      const text = next.text.padStart(DIGITS, " ");
      if (text === shown && urgent === !!next.urgent) return;
      from = next.flips && shown ? shown : text;
      shown = text;
      urgent = !!next.urgent;
      for (const { next, old } of cards) { next.paint(); old.paint(); }
      start = reducedMotion || from === shown ? -Infinity : now;
      pose(start === -Infinity ? 1 : 0);
    },
    step(now: number) {
      if (start === -Infinity) return false;
      const t = Math.min(1, Math.max(0, (now - start) / FLIP_MS));
      pose(t);
      if (t === 1) start = -Infinity;
      return true;
    },
  };
}

/** A ring notebook with the last move on its open page. */
export function createNote(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood, brass }: Kit) {
  const all = group(root, [x, 0.1, z], -0.05);
  put(all, new RoundedBoxGeometry(w, 0.18, d, 3, 0.05), wood);
  let now: DeskState["note"] = { label: "", text: "", board: null, lines: [] }, look = "";
  const page = face(w - 0.12, d - 0.2, 190, c => paintNote(c, now));
  put(all, leaf(w - 0.12, d - 0.2, 0.05), page.material, [0, 0.105, 0.05]).castShadow = false;
  const rings = Math.round(w / 0.26);
  for (let i = 0; i < rings; i++) put(all, new THREE.TorusGeometry(0.085, 0.018, 8, 18), brass, [(i - (rings - 1) / 2) * (w - 0.3) / (rings - 1), 0.1, -d / 2 + 0.05], { y: Math.PI / 2 });
  return {
    show(next: DeskState["note"]) {
      now = next;
      const seen = JSON.stringify(next);
      if (seen !== look) { look = seen; page.paint(); }
    },
  };
}
