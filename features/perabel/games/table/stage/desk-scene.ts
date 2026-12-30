import * as THREE from "three";
import type { ActionKind, DeskState } from "@/features/perabel/games/table/desk";
import { createButton, createClock, createCounter, createNote, createSign, createTimer, type MakeFace } from "@/features/perabel/games/table/stage/desk-objects";
import { deskButtons, deskPlaces, type Aside } from "@/features/perabel/games/table/stage/desk-places";
import { paintCard } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import type { Pointer } from "@/features/perabel/games/table/stage/input";
import { finish, leaf, put } from "@/features/perabel/games/table/stage/shapes";
import { grain, sheet } from "@/features/perabel/games/table/stage/textures";

const CARD_LEAN = 0.1;
type Options = { scene: THREE.Scene; ground: number; across: number; deep: number; aside: Aside; anisotropy: number; reducedMotion: boolean; invalidate: () => void };

/** What lies on the table beside the game: the players, the clock, the counter and the notebook. */
export function createDeskScene({ scene, ground, across, deep, aside, anisotropy, reducedMotion, invalidate }: Options) {
  const all = new THREE.Group();
  all.position.y = ground;
  scene.add(all);
  const walnut = madeOf(new THREE.MeshStandardMaterial({ map: grain("#5a341d", "#241006", 1, 17, 120), roughness: 0.5 }), "wood", { fine: 1.5 });
  const brass = finish(0xc99a4a, 0.35, { metalness: 0.75 }), dark = finish(0x1d1713, 0.55);
  const shared = [walnut, brass, dark];
  const pictures = new Map<string, HTMLImageElement | null>();
  let state: DeskState | null = null, aspect = 1.6, laid = "", gone = false;
  let card: { paint: () => void; look: string } | null = null;
  let things: {
    sign: ReturnType<typeof createSign>; timer: ReturnType<typeof createTimer>; clock: ReturnType<typeof createClock>;
    counter: ReturnType<typeof createCounter> | null; note: ReturnType<typeof createNote>;
    buttons: ReturnType<typeof createButton>[];
  } | null = null;

  /** A picture that keeps itself readable in a dim place. */
  const face: MakeFace = (w, d, scale, draw, glow = 0.1) => {
    const { context, texture } = sheet(Math.round(w * scale), Math.round(d * scale));
    texture.anisotropy = anisotropy;
    const material = madeOf(new THREE.MeshStandardMaterial({ map: texture, color: 0xd2cec6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: glow, roughness: 0.95 }), "paper", { depth: 0.4 });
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
  }
  const where = () => deskPlaces(across, deep, aspect, aside, !!state?.counter);
  const reachable = () => {
    const buttons = state?.buttons ?? [];
    return deskButtons(across, deep, aspect, aside, buttons.length, buttons[0]?.kind === "place");
  };
  function build() {
    clear();
    const places = where(), { x, z, w, d, tall } = places.card;
    // A wooden stand that is a little higher at the back
    const foot = Math.cos(CARD_LEAN) * d, high = 0.24 + Math.tan(CARD_LEAN) * (foot + 0.24);
    const side = new THREE.Shape([[0, 0], [foot + 0.24, 0], [foot + 0.24, high], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)));
    const stand = new THREE.ExtrudeGeometry(side, { depth: w + 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    stand.translate(-(foot + 0.24) / 2, 0, -(w + 0.24) / 2).rotateY(Math.PI / 2);
    put(all, stand, walnut, [x, 0, z]);
    const { material, paint } = face(w, d, tall ? 190 : 150, c => { if (state) paintCard(c, state.players, tall, photo); });
    const paper = put(all, leaf(w, d, 0.16), material, [x, (0.24 + high) / 2 + 0.09 / Math.cos(CARD_LEAN), z], { x: CARD_LEAN });
    paper.castShadow = false;
    card = { paint, look: "" };
    const kit = { face, wood: walnut, brass, dark };
    things = {
      sign: createSign(all, places.sign, kit), timer: createTimer(all, places.timer, kit), clock: createClock(all, places.clock, kit),
      counter: places.counter && createCounter(all, places.counter, kit, reducedMotion), note: createNote(all, places.note, kit),
      buttons: reachable().map((spot, i) => createButton(all, spot, kit, state!.buttons[i], reducedMotion)),
    };
  }
  return {
    /** Returns whether the things have found new places, so that the view has to be fitted again. */
    update(next: DeskState) {
      state = next;
      const plan = [aspect > 1.2, ...next.buttons.map(({ kind }) => kind)].join(), moved = laid !== plan;
      if (moved) { laid = plan; build(); }
      const look = JSON.stringify(next.players);
      if (card && card.look !== look) { card.look = look; card.paint(); }
      things?.sign.show(next.title);
      things?.timer.show(next.turn);
      things?.clock.show(next.clock);
      if (next.counter) things?.counter?.show(next.counter);
      things?.note.show(next.note);
      things?.buttons.forEach((button, i) => button.show(next.buttons[i]));
      invalidate();
      return moved;
    },
    /** Lays everything out for a picture of these proportions and returns the points that have to stay in sight. */
    arrange(next: number) {
      aspect = next;
      if (!state) return [];
      this.update(state);
      const places = where(), high = ground + 0.5;
      const points = [...Object.values(places).filter(spot => spot !== null), ...reachable()].flatMap(({ x, z, w, d }) =>
        [-1, 1].flatMap(a => [-1, 1].map(b => new THREE.Vector3(x + a * (w / 2 + 0.2), high, z + b * (d / 2 + 0.2)))));
      // A narrow picture has room for what the game keeps in front of itself.
      if (!places.card.tall) for (const side of [-1, 1]) points.push(new THREE.Vector3(side * across / 2, high, deep / 2 + aside.reach));
      return points;
    },
    /** Where the buttons lie. */
    buttons: () => reachable(),
    /** What the pointer is on, or null for nothing that lies here. Anything else hides what is behind it, and a button can be pressed. */
    at({ ray }: Pointer): { button: ActionKind | null } | null {
      const [hit] = ray.intersectObjects(all.children, true);
      if (!hit) return null;
      const button = things?.buttons.find(({ kind }) => kind === hit.object.userData.button);
      return { button: button?.usable ? button.kind : null };
    },
    /** Pushes this button down, or lets go of all of them. */
    hold(kind: ActionKind | null) {
      for (const button of things?.buttons ?? []) button.hold(button.kind === kind);
      invalidate();
    },
    /** Moves the counter and the buttons, and returns whether anything is still moving. */
    step: (now: number) => [things?.counter?.step(now), ...things?.buttons.map(button => button.step(now)) ?? []].some(Boolean),
    dispose() {
      gone = true;
      clear();
      walnut.map?.dispose();
      for (const each of shared) each.dispose();
    },
  };
}
export type DeskScene = ReturnType<typeof createDeskScene>;
