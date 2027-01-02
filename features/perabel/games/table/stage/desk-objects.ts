import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { DeskButton, DeskState } from "@/features/perabel/games/table/desk";
import type { Spot } from "@/features/perabel/games/table/stage/desk-places";
import { buttonColors, paintBoard, paintButton, paintDigit, paintDigits, paintNote, paintPlate, paintTimer, paintTurn, paintWhose } from "@/features/perabel/games/table/stage/desk-paint";
import { finish, group, leaf, put, rod } from "@/features/perabel/games/table/stage/shapes";

/** A surface that can be painted again. `scale` is how many pixels one unit gets, and `glow` how much it shines by itself. */
export type Face = { material: THREE.Material; paint: () => void };
export type MakeFace = (w: number, d: number, scale: number, draw: (c: CanvasRenderingContext2D) => void, glow?: number) => Face;
type Kit = { face: MakeFace; wood: THREE.Material; brass: THREE.Material; dark: THREE.Material };

const FLIP_MS = 420, DIGITS = 3, SPENT_MS = 700;
/** A button goes down quickly, and rises or sinks slowly when it can be used or not. */
const PRESS_MS = 90, WAKE_MS = 260;
/** The buttons are out of use for a moment while each move is sent, which nobody should see. */
const PATIENCE_MS = 220;

/** Remembers what was painted, so that a thing is only painted again when it looks different. */
function painted<T>(paint: () => void) {
  let look = "", now = undefined as T;
  return {
    get now() { return now; },
    show(next: T) {
      now = next;
      const seen = JSON.stringify(next);
      if (seen === look) return;
      look = seen;
      paint();
    },
  };
}

/** A block of wood with lit digits behind its dark front, leaning back a little. */
export function createClock(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood, brass, dark }: Kit) {
  // A small one is low, so that it hides nothing that lies behind it.
  const tall = Math.min(0.6, d * 0.36), all = group(root, [x, tall / 2 + 0.06, z]);
  all.rotation.x = 0.12;
  put(all, new RoundedBoxGeometry(w, tall, d, 5, 0.14), wood);
  const wide = w - 0.26, high = d - 0.24;
  put(all, new RoundedBoxGeometry(wide + 0.06, 0.06, high + 0.06, 3, 0.03), dark, [0, tall / 2 - 0.01, 0]);
  const front = face(wide, high, 190, c => paintDigits(c, shown.now), 0.85);
  put(all, leaf(wide, high, 0.09), front.material, [0, tall / 2 + 0.025, 0]).castShadow = false;
  // Two buttons for setting it, on the far edge
  for (const side of [-1, 1]) put(all, rod(0.09, 0.08), brass, [side * w * 0.3, tall * 0.2, -d / 2 - 0.02], { x: Math.PI / 2 });
  const shown = painted<DeskState["clock"]>(() => front.paint());
  return { show: shown.show };
}

/** A small framed blackboard with the name of the room, and a piece of chalk on its ledge. */
export function createSign(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood }: Kit) {
  const all = group(root, [x, 0.2, z], 0.012);
  put(all, new RoundedBoxGeometry(w * 0.8, 0.12, d * 0.6, 2, 0.03), wood, [0, -0.14, 0]);
  put(all, new RoundedBoxGeometry(w, 0.24, d, 3, 0.06), wood);
  const front = face(w - 0.2, d - 0.2, 180, c => paintBoard(c, shown.now));
  put(all, leaf(w - 0.2, d - 0.2, 0.03), front.material, [0, 0.126, 0]).castShadow = false;
  const chalk = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 1 });
  put(all, rod(0.045, 0.42, 0.04, 12), chalk, [w * 0.3, 0.16, d / 2 - 0.06], { z: Math.PI / 2, y: 0.12 });
  const shown = painted<string>(() => front.paint());
  return { show: shown.show };
}

/** The turn timer: a coloured ring that runs out, and a plate that says whose turn it is. */
export function createTimer(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood, brass, dark }: Kit, reducedMotion: boolean) {
  const all = group(root, [x, 0.24, z]);
  all.rotation.x = 0.08;
  put(all, new RoundedBoxGeometry(w, 0.4, d, 4, 0.14), wood);
  const r = d / 2 - 0.16, middle = -w / 2 + 0.16 + r;
  put(all, rod(r, 0.16, r, 56), dark, [middle, 0.22, 0]);
  put(all, new THREE.TorusGeometry(r, 0.055, 12, 64), brass, [middle, 0.3, 0], { x: Math.PI / 2 });
  const dial = face(r * 2, r * 2, 170, c => paintTimer(c, ring.now, dying));
  put(all, new THREE.CircleGeometry(r - 0.02, 64).rotateX(-Math.PI / 2), dial.material, [middle, 0.306, 0]).castShadow = false;
  const hand = group(all, [middle, 0.34, 0]);
  put(hand, new RoundedBoxGeometry(0.05, 0.03, r * 0.84, 2, 0.012), dark, [0, 0, -r * 0.42]);
  put(all, rod(r * 0.17, 0.1, r * 0.14), brass, [middle, 0.35, 0]);
  const start = middle + r + 0.16, wide = w / 2 - 0.16 - start, high = d - 0.36;
  const plate = face(wide, high, 170, c => paintTurn(c, words.now), 0.22);
  put(all, leaf(wide, high, 0.12), plate.material, [start + wide / 2, 0.206, 0]).castShadow = false;
  let dying = 0, spent: boolean | undefined, since = -Infinity;
  const ring = painted<Pick<DeskState["turn"], "left" | "urgent" | "tone">>(() => dial.paint()), words = painted<Omit<DeskState["turn"], "left" | "tone" | "spent">>(() => plate.paint());
  return {
    show({ left, tone, spent: over = false, ...rest }: DeskState["turn"]) {
      if (spent === false && over && !reducedMotion) since = performance.now();
      spent = over;
      ring.show({ left, urgent: rest.urgent, tone });
      words.show(rest);
      hand.rotation.y = -left * 2 * Math.PI;
    },
    /** What is left of the ring goes out. Returns whether it still does. */
    step(now: number) {
      if (since === -Infinity) return false;
      const t = Math.min(1, Math.max(0, (now - since) / SPENT_MS));
      dying = 1 - t;
      if (t === 1) since = -Infinity;
      dial.paint();
      return true;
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
  let label = "", shown = "", from = "", start = -Infinity;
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
    const next = face(wide, high, 170, c => paintDigit(c, shown[i] ?? "")), old = face(wide, high, 170, c => paintDigit(c, from[i] ?? ""));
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
    show(next: NonNullable<DeskState["counter"]>, now = performance.now()) {
      if (label !== next.label) { label = next.label; plate.paint(); }
      const text = next.text.padStart(DIGITS, " ");
      if (text === shown) return;
      from = shown || text;
      shown = text;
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
  let now: NonNullable<DeskState["note"]> = { label: "", text: "", board: null, lines: [] }, look = "";
  const page = face(w - 0.12, d - 0.2, 190, c => paintNote(c, now));
  put(all, leaf(w - 0.12, d - 0.2, 0.05), page.material, [0, 0.105, 0.05]).castShadow = false;
  const rings = Math.round(w / 0.26);
  for (let i = 0; i < rings; i++) put(all, new THREE.TorusGeometry(0.085, 0.018, 8, 18), brass, [(i - (rings - 1) / 2) * (w - 0.3) / (rings - 1), 0.1, -d / 2 + 0.05], { y: Math.PI / 2 });
  return {
    show(next: NonNullable<DeskState["note"]>) {
      now = next;
      const seen = JSON.stringify(next);
      if (seen !== look) { look = seen; page.paint(); }
    },
  };
}

/** A wooden name plate that says whose turn it is. */
export function createWhose(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood }: Kit) {
  const all = group(root, [x, 0.16, z]);
  all.rotation.x = 0.08;
  put(all, new RoundedBoxGeometry(w, 0.3, d, 4, 0.1), wood);
  const front = face(w - 0.2, d - 0.2, 190, c => paintWhose(c, shown.now), 0.2);
  put(all, leaf(w - 0.2, d - 0.2, 0.08), front.material, [0, 0.156, 0]).castShadow = false;
  const shown = painted<NonNullable<DeskState["whose"]>>(() => front.paint());
  return { show: shown.show };
}

/** A button in its own wooden frame. It stands up while it can be used, lies low while it cannot, and goes down under the finger. */
export function createButton(root: THREE.Object3D, { x, z, w, d }: Spot, { face, wood, brass, dark }: Kit, first: DeskButton, reducedMotion: boolean) {
  const all = group(root, [x, 0, z]), tall = 0.4;
  put(all, new RoundedBoxGeometry(w, 0.3, d, 4, 0.1), wood, [0, 0.15, 0]);
  put(all, new RoundedBoxGeometry(w - 0.12, 0.06, d - 0.12, 3, 0.03), first.kind === "place" ? brass : dark, [0, 0.29, 0]);
  const cap = group(all, [0, 0, 0]), [color] = buttonColors(first.kind);
  const body = finish(new THREE.Color(color).getHex(), 0.42, { clearcoat: 0.4, clearcoatRoughness: 0.35 });
  put(cap, new RoundedBoxGeometry(w - 0.2, tall, d - 0.2, 5, 0.12), body);
  const wide = w - 0.34, high = d - 0.34, front = face(wide, high, 170, c => paintButton(c, shown.now), 0.16);
  put(cap, leaf(wide, high, 0.08), front.material, [0, tall / 2 + 0.006, 0]).castShadow = false;
  all.traverse(object => { object.userData.button = first.kind; });
  const shown = painted<Pick<DeskButton, "kind" | "label">>(() => front.paint());
  const tops = [body, front.material as THREE.MeshStandardMaterial].map(material => ({ material, color: material.color.clone(), glow: material.emissiveIntensity }));
  let usable = !first.disabled, held = false, awake = Number(usable), down = 0, since = -Infinity, clock = 0;
  function pose() {
    cap.position.y = 0.2 + awake * 0.17 - down * 0.15;
    for (const { material, color, glow } of tops) {
      material.color.copy(color).multiplyScalar(0.42 + awake * 0.58);
      material.emissiveIntensity = glow * awake;
    }
  }
  pose();
  return {
    kind: first.kind,
    get usable() { return usable; },
    show({ kind, label, disabled }: DeskButton, now = performance.now()) {
      if (usable === disabled) { usable = !disabled; since = now; }
      shown.show({ kind, label });
    },
    hold(next: boolean) { held = next; },
    /** Returns whether it is still moving. */
    step(now: number) {
      const passed = clock ? Math.min(40, now - clock) : 16, up = Number(usable), under = Number(held && usable);
      if (awake === up && down === under) { clock = 0; return false; }
      clock = now;
      const near = (from: number, to: number, ms: number) => reducedMotion ? to : from < to ? Math.min(to, from + passed / ms) : Math.max(to, from - passed / ms);
      if (usable || now - since > PATIENCE_MS) awake = near(awake, up, WAKE_MS);
      down = near(down, under, PRESS_MS);
      pose();
      return true;
    },
  };
}
