import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { DeskButton, DeskState } from "@/features/perabel/games/table/desk";
import { createClock, createCounter, createNote, type MakeFace } from "@/features/perabel/games/table/stage/desk-objects";
import { deskPlaces, type Spot } from "@/features/perabel/games/table/stage/desk-places";
import { paintButton, paintCard } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Pointer } from "@/features/perabel/games/table/stage/input";
import { finish, leaf, put } from "@/features/perabel/games/table/stage/shapes";
import { grain, sheet } from "@/features/perabel/games/table/stage/textures";

const CAP = 0.36, PRESS_MS = 170, CARD_LEAN = 0.1;
type Key = { button: DeskButton; look: string; spot: Spot; cap: THREE.Group; paint: () => void; pressed: number; y: number };
type Options = { scene: THREE.Scene; ground: number; across: number; deep: number; anisotropy: number; reducedMotion: boolean; invalidate: () => void };

/** What lies on the table beside the game: the players, the clock, the counter, the notebook and the buttons. */
export function createDeskScene({ scene, ground, across, deep, anisotropy, reducedMotion, invalidate }: Options) {
  const all = new THREE.Group();
  all.position.y = ground;
  scene.add(all);
  const walnut = madeOf(new THREE.MeshStandardMaterial({ map: grain("#5a341d", "#241006", 1, 17, 120), roughness: 0.5 }), "wood", { fine: 1.5 });
  const ivory = madeOf(new THREE.MeshStandardMaterial({ color: 0xf2e6cd, roughness: 0.4 }), "shell", { scatter: 0xffa070 });
  const amber = madeOf(new THREE.MeshStandardMaterial({ color: 0x9c4f27, roughness: 0.4 }), "wood");
  const brass = finish(0xc99a4a, 0.35, { metalness: 0.75 }), dark = finish(0x1d1713, 0.55);
  const shared = [walnut, ivory, amber, brass, dark];
  const pictures = new Map<string, HTMLImageElement | null>();
  let state: DeskState | null = null, aspect = 1.6, plan = "", hover: string | null = null, gone = false;
  let keys: Key[] = [], card: { paint: () => void; look: string } | null = null;
  let things: { clock: ReturnType<typeof createClock>; counter: ReturnType<typeof createCounter>; note: ReturnType<typeof createNote> } | null = null;

  /** A picture that keeps itself readable in a dim place. */
  const face: MakeFace = (w, d, scale, draw) => {
    const { context, texture } = sheet(Math.round(w * scale), Math.round(d * scale));
    texture.anisotropy = anisotropy;
    const material = madeOf(new THREE.MeshStandardMaterial({ map: texture, color: 0xd2cec6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.1, roughness: 0.95 }), "paper", { depth: 0.4 });
    return { material, paint() { context.clearRect(0, 0, context.canvas.width, context.canvas.height); draw(context); texture.needsUpdate = true; } };
  };
  function photo(url: string) {
    if (!pictures.has(url)) {
      pictures.set(url, null);
      const load = (from: string, failed?: () => void) => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.onload = () => { if (gone) return; pictures.set(url, image); card?.paint(); invalidate(); };
        if (failed) image.onerror = failed;
        image.src = from;
      };
      // The page may have kept a copy that was fetched without leave to read it, so it is asked for once more.
      load(url, () => {
        void fetch(url, { cache: "reload" }).then(async answer => {
          if (!answer.ok || gone) return;
          const copy = URL.createObjectURL(await answer.blob());
          load(copy);
          setTimeout(() => URL.revokeObjectURL(copy), 10_000);
        }).catch(() => { /* The usual face stays. */ });
      });
    }
    return pictures.get(url)!;
  }
  function clear() {
    all.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      if (shared.includes(object.material)) return;
      object.material.map?.dispose();
      object.material.dispose();
    });
    all.clear();
    keys = [];
  }
  // A button only goes down when it is pressed; one that cannot be pressed is painted pale and stays where it is.
  const level = ({ button, pressed }: Key, now: number) => now < pressed ? -0.2 : hover === button.id ? 0.05 : 0;

  function build(next: DeskState) {
    clear();
    const places = deskPlaces(across, deep, aspect, next.buttons, next.main), { x, z, w, d, tall } = places.card;
    // A wooden stand that is a little higher at the back
    const foot = Math.cos(CARD_LEAN) * d, high = 0.24 + Math.tan(CARD_LEAN) * (foot + 0.24);
    const side = new THREE.Shape([[0, 0], [foot + 0.24, 0], [foot + 0.24, high], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)));
    const stand = new THREE.ExtrudeGeometry(side, { depth: w + 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    stand.translate(-(foot + 0.24) / 2, 0, -(w + 0.24) / 2).rotateY(Math.PI / 2);
    put(all, stand, walnut, [x, 0, z]);
    const { material, paint } = face(w, d, tall ? 190 : 150, c => { if (state) paintCard(c, state, tall, photo); });
    const paper = put(all, leaf(w, d, 0.16), material, [x, (0.24 + high) / 2 + 0.09 / Math.cos(CARD_LEAN), z], { x: CARD_LEAN });
    paper.castShadow = false;
    card = { paint, look: "" };
    const kit = { face, wood: walnut, brass, dark };
    things = { clock: createClock(all, places.clock, kit), counter: createCounter(all, places.counter, kit, reducedMotion), note: createNote(all, places.note, kit) };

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
      cap.position.set(spot.x, 0.36, spot.z);
      all.add(cap);
      keys.push(key);
    }
  }
  return {
    update(next: DeskState) {
      state = next;
      const shape = JSON.stringify([aspect > 1.2, [...next.buttons, next.main].map(each => each && [each.id, each.tone === "main"])]);
      if (shape !== plan) { plan = shape; build(next); }
      const look = JSON.stringify([next.title, next.players]);
      if (card && card.look !== look) { card.look = look; card.paint(); }
      things?.clock.show(next.clock);
      things?.counter.show(next.moves);
      things?.note.show(next.last);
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
      if (!state) return [];
      this.update(state);
      const { card, clock, counter, note, buttons } = deskPlaces(across, deep, aspect, state.buttons, state.main);
      return [card, clock, counter, note, ...buttons.values()].flatMap(({ x, z, w, d }) =>
        [-1, 1].flatMap(a => [-1, 1].map(b => new THREE.Vector3(x + a * (w / 2 + 0.2), ground + 0.5, z + b * (d / 2 + 0.2)))));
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
    /** Moves the caps and the counter, and returns whether something is still moving. */
    step(now: number) {
      let moving = things?.counter.step(now) ?? false;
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
      for (const each of shared) each.dispose();
    },
  };
}
export type DeskScene = ReturnType<typeof createDeskScene>;
