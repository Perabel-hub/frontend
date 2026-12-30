import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { DeskButton, DeskState } from "@/features/perabel/games/table/desk";
import { deskPlaces, type Spot } from "@/features/perabel/games/table/stage/desk-places";
import { paintButton, paintCard } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Pointer } from "@/features/perabel/games/table/stage/input";
import { leaf, put } from "@/features/perabel/games/table/stage/shapes";
import { grain, sheet } from "@/features/perabel/games/table/stage/textures";

const CAP = 0.36, PRESS_MS = 170;
type Key = { button: DeskButton; look: string; spot: Spot; cap: THREE.Group; paint: () => void; pressed: number; y: number };
type Options = { scene: THREE.Scene; ground: number; across: number; deep: number; anisotropy: number; reducedMotion: boolean; invalidate: () => void };

/** The card with the players and the buttons that lie on the table beside the game. */
export function createDeskScene({ scene, ground, across, deep, anisotropy, reducedMotion, invalidate }: Options) {
  const all = new THREE.Group();
  all.position.y = ground;
  scene.add(all);
  const walnut = madeOf(new THREE.MeshStandardMaterial({ map: grain("#5a341d", "#241006", 1, 17, 120), roughness: 0.5 }), "wood", { fine: 1.5 });
  const ivory = madeOf(new THREE.MeshStandardMaterial({ color: 0xf2e6cd, roughness: 0.4 }), "shell", { scatter: 0xffa070 });
  const amber = madeOf(new THREE.MeshStandardMaterial({ color: 0x9c4f27, roughness: 0.4 }), "wood");
  const pictures = new Map<string, HTMLImageElement | null>();
  // Everything the page wrote, and the part of it that this screen has room for
  let given: DeskState | null = null, state: DeskState | null = null, aspect = 1.6, plan = "", hover: string | null = null, gone = false;
  let keys: Key[] = [], card: { paint: () => void; look: string } | null = null;

  /** A picture that keeps itself readable in a dim place. */
  function face(w: number, d: number, scale: number, draw: (c: CanvasRenderingContext2D) => void) {
    const { context, texture } = sheet(Math.round(w * scale), Math.round(d * scale));
    texture.anisotropy = anisotropy;
    const material = madeOf(new THREE.MeshStandardMaterial({ map: texture, color: 0xd2cec6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.1, roughness: 0.95 }), "paper", { depth: 0.4 });
    return { material, paint() { context.clearRect(0, 0, context.canvas.width, context.canvas.height); draw(context); texture.needsUpdate = true; } };
  }
  function photo(url: string) {
    if (!pictures.has(url)) {
      pictures.set(url, null);
      const image = new Image();
      // Without permission to read it the picture cannot be painted, and the stone is shown instead.
      image.crossOrigin = "anonymous";
      image.onload = () => { if (gone) return; pictures.set(url, image); card?.paint(); invalidate(); };
      image.src = url;
    }
    return pictures.get(url)!;
  }
  function clear() {
    const shared = new Set<THREE.Material>([walnut, ivory, amber]);
    all.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      if (shared.has(object.material)) return;
      object.material.map?.dispose();
      object.material.dispose();
    });
    all.clear();
    keys = [];
  }
  const level = ({ button, pressed }: Key, now: number) =>
    now < pressed ? -0.2 : button.disabled ? -0.13 : hover === button.id ? 0.05 : 0;

  function build(next: DeskState) {
    clear();
    const places = deskPlaces(across, deep, aspect, next.buttons, next.main), { x, z, w, d, lean, tall } = places.card;
    const foot = Math.cos(lean) * d, high = 0.24 + Math.tan(lean) * (foot + 0.24);
    // A wooden stand that is higher at the back
    const side = new THREE.Shape([[0, 0], [foot + 0.24, 0], [foot + 0.24, high], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)));
    const stand = new THREE.ExtrudeGeometry(side, { depth: w + 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    stand.translate(-(foot + 0.24) / 2, 0, -(w + 0.24) / 2).rotateY(Math.PI / 2);
    put(all, stand, walnut, [x, 0, z]);
    const { material, paint } = face(w, d, tall ? 200 : 130, c => { if (state) paintCard(c, state, tall, photo); });
    const paper = put(all, leaf(w, d, 0.16), material, [x, (0.24 + high) / 2 + 0.09 / Math.cos(lean), z], { x: lean });
    paper.castShadow = false;
    card = { paint, look: "" };

    for (const button of [...next.buttons, next.main]) {
      const spot = button && places.buttons.get(button.id);
      if (!spot) continue;
      const socket = put(all, new RoundedBoxGeometry(spot.w + 0.16, 0.5, spot.d + 0.16, 3, 0.12), walnut, [spot.x, 0, spot.z]);
      socket.name = button.id;
      const cap = new THREE.Group();
      put(cap, new RoundedBoxGeometry(spot.w, CAP, spot.d, 4, 0.13), button.tone === "main" ? amber : ivory).name = button.id;
      const key: Key = { button, look: "", spot, cap, pressed: 0, y: 0, paint() {} };
      const front = face(spot.w - 0.14, spot.d - 0.14, 130, c => paintButton(c, key.button));
      const top = put(cap, leaf(spot.w - 0.14, spot.d - 0.14, 0.12), front.material, [0, CAP / 2 + 0.004, 0]);
      top.castShadow = false;
      top.name = button.id;
      key.paint = front.paint;
      key.y = level(key, 0);
      cap.position.set(spot.x, 0.36 + key.y, spot.z);
      all.add(cap);
      keys.push(key);
    }
  }
  const pocket = matchMedia("(max-width: 900px)");
  return {
    update(wanted: DeskState) {
      given = wanted;
      const next = state = pocket.matches ? { ...wanted, buttons: wanted.buttons.filter(button => !button.minor) } : wanted;
      const shape = JSON.stringify([aspect > 1.2, [...next.buttons, next.main].map(each => each && [each.id, each.half, each.tone === "main"])]);
      if (shape !== plan) { plan = shape; build(next); }
      const look = JSON.stringify([next.title, next.players, next.facts]);
      if (card && card.look !== look) { card.look = look; card.paint(); }
      for (const key of keys) {
        const button = [...next.buttons, next.main].find(each => each?.id === key.button.id);
        if (!button) continue;
        key.button = button;
        const seen = JSON.stringify(button);
        if (key.look !== seen) { key.look = seen; key.paint(); }
      }
      if (hover && keys.find(key => key.button.id === hover)?.button.disabled) hover = null;
      invalidate();
    },
    /** Lays everything out for a picture of these proportions and returns the points that have to stay in sight. */
    arrange(next: number) {
      aspect = next;
      if (!given) return [];
      // The screen may have become wide enough for more buttons, so this starts from everything again.
      this.update(given);
      if (!state) return [];
      const { card, buttons } = deskPlaces(across, deep, aspect, state.buttons, state.main);
      const spots = [...buttons.values(), { ...card, d: Math.cos(card.lean) * card.d }];
      const points = spots.flatMap(({ x, z, w, d }) => [-1, 1].flatMap(a => [-1, 1].map(b => new THREE.Vector3(x + a * (w / 2 + 0.2), ground, z + b * (d / 2 + 0.2)))));
      const top = Math.sin(card.lean) * card.d + 0.4;
      return [...points, ...[-1, 1].map(a => new THREE.Vector3(card.x + a * (card.w / 2 + 0.2), ground + top, card.z - Math.cos(card.lean) * card.d / 2 - 0.2))];
    },
    /** The button under the pointer that can be pressed. */
    find({ ray }: Pointer) {
      const [hit] = ray.intersectObjects(all.children, true), id = hit?.object.name;
      return id && !keys.find(key => key.button.id === id)?.button.disabled ? id : null;
    },
    /** Whether the pointer is on anything that lies here, so that nothing behind it is meant. */
    covers: ({ ray }: Pointer) => ray.intersectObjects(all.children, true).length > 0,
    point(id: string | null) { if (hover !== id) { hover = id; invalidate(); } },
    press(id: string) {
      const key = keys.find(each => each.button.id === id);
      if (key) key.pressed = performance.now() + PRESS_MS;
      invalidate();
    },
    /** Moves the caps, and returns whether one of them is still moving. */
    step(now: number) {
      let moving = false;
      for (const key of keys) {
        const goal = level(key, now), gap = goal - key.y;
        if (Math.abs(gap) < 0.003 || reducedMotion) key.y = goal;
        else { key.y += gap * 0.35; moving = true; }
        if (now < key.pressed) moving = true;
        key.cap.position.y = 0.36 + key.y;
      }
      return moving;
    },
    dispose() {
      gone = true;
      clear();
      walnut.map?.dispose();
      for (const each of [walnut, ivory, amber]) each.dispose();
    },
  };
}
export type DeskScene = ReturnType<typeof createDeskScene>;
