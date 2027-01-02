import * as THREE from "three";
import type { ActionKind, DeskState } from "@/features/perabel/games/table/desk";
import { createButton, createClock, createCounter, createNote, createSign, createTimer, createWhose, type MakeFace } from "@/features/perabel/games/table/stage/desk-objects";
import { deskButtons, deskPlaces, type Aside, type DeskPlaces } from "@/features/perabel/games/table/stage/desk-places";
import { cardSpots, paintCard } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { photoAt, photoStore } from "@/features/perabel/games/table/photos";
import type { Pointer } from "@/features/perabel/games/table/stage/input";
import { finish, leaf, put } from "@/features/perabel/games/table/stage/shapes";
import { grain, sheet } from "@/features/perabel/games/table/stage/textures";

const CARD_LEAN = 0.1, SHINE_MS = 620;
/** Gold that runs once round a frame: `went` is how far its head has come, from 0 to 1. */
const runner = /* glsl */ `
varying vec2 at; uniform vec2 half_; uniform float went;
float frame(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  float d = abs(frame(at, half_ - 0.06, 0.12)), way = fract(atan(at.x / half_.x, at.y / half_.y) / 6.28318 + 1.0), behind = went * 1.35 - way;
  float lit = smoothstep(-0.015, 0.02, behind) * smoothstep(0.42, 0.0, behind), a = (exp(-d * d * 900.0) + 0.4 * exp(-d * 20.0)) * lit * (1.0 - smoothstep(0.86, 1.0, went));
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.95, 0.55, 0.12), vec3(1.0, 0.9, 0.62), lit * exp(-d * 60.0)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
type Options = { scene: THREE.Scene; ground: number; across: number; deep: number; aside: Aside; anisotropy: number; reducedMotion: boolean; invalidate: () => void };
/** A saucer may reach this far over the edge of a sign, where nothing is written. */
const TOUCH = 0.45;

/** What lies on the table beside the game: the players, the clock, the counter and the notebook. */
export function createDeskScene({ scene, ground, across, deep, aside, anisotropy, reducedMotion, invalidate }: Options) {
  const all = new THREE.Group();
  all.position.y = ground;
  scene.add(all);
  const walnut = madeOf(new THREE.MeshStandardMaterial({ map: grain("#5a341d", "#241006", 1, 17, 120), roughness: 0.5 }), "wood", { fine: 1.5 });
  const brass = finish(0xc99a4a, 0.35, { metalness: 0.75 }), dark = finish(0x1d1713, 0.55);
  const shared = [walnut, brass, dark];
  let state: DeskState | null = null, aspect = 1.6, laid = "";
  let card: { paint: () => void; look: string; paper: THREE.Mesh; w: number; d: number; scale: number; tall: boolean } | null = null;
  const shining = new Map<number, { mesh: THREE.Mesh; went: { value: number }; since: number }>();
  let things: {
    sign: ReturnType<typeof createSign>; timer: ReturnType<typeof createTimer> | null; clock: ReturnType<typeof createClock>;
    counter: ReturnType<typeof createCounter> | null; note: ReturnType<typeof createNote> | null; whose: ReturnType<typeof createWhose> | null;
    buttons: ReturnType<typeof createButton>[];
  } | null = null;

  /** A picture that keeps itself readable in a dim place. */
  const face: MakeFace = (w, d, scale, draw, glow = 0.1) => {
    const { context, texture } = sheet(Math.round(w * scale), Math.round(d * scale));
    texture.anisotropy = anisotropy;
    const material = madeOf(new THREE.MeshStandardMaterial({ map: texture, color: 0xd2cec6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: glow, roughness: 0.95 }), "paper", { depth: 0.4 });
    return { material, paint() { context.clearRect(0, 0, context.canvas.width, context.canvas.height); draw(context); texture.needsUpdate = true; } };
  };
  const arrived = photoStore.subscribe(() => { card?.paint(); invalidate(); });
  function clear() {
    shining.clear();
    all.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      if (shared.includes(object.material)) return;
      object.material.map?.dispose();
      object.material.dispose();
    });
    all.clear();
  }
  const where = () => deskPlaces(across, deep, aspect, aside, !!state?.counter, !!state?.note || !!state?.whose?.tone, !!state?.whose, state?.timed);
  const reachable = () => {
    const buttons = state?.buttons ?? [];
    return deskButtons(across, deep, aspect, aside, buttons.length, buttons[0]?.kind === "place");
  };
  /** The card with the players on a wooden stand that is a little higher at the back. */
  function stand({ x, z, w, d, tall }: NonNullable<DeskPlaces["card"]>) {
    const foot = Math.cos(CARD_LEAN) * d, high = 0.24 + Math.tan(CARD_LEAN) * (foot + 0.24);
    const side = new THREE.Shape([[0, 0], [foot + 0.24, 0], [foot + 0.24, high], [0, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)));
    const block = new THREE.ExtrudeGeometry(side, { depth: w + 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    block.translate(-(foot + 0.24) / 2, 0, -(w + 0.24) / 2).rotateY(Math.PI / 2);
    put(all, block, walnut, [x, 0, z]);
    const { material, paint } = face(w, d, tall ? 190 : 150, c => { if (state) paintCard(c, state.players, tall, photoAt); });
    const paper = put(all, leaf(w, d, 0.16), material, [x, (0.24 + high) / 2 + 0.09 / Math.cos(CARD_LEAN), z], { x: CARD_LEAN });
    paper.castShadow = false;
    card = { paint, look: "", paper, w, d, scale: tall ? 190 : 150, tall };
  }
  function build() {
    clear();
    const places = where();
    card = null;
    if (places.card) stand(places.card);
    const kit = { face, wood: walnut, brass, dark };
    things = {
      sign: createSign(all, places.sign, kit), timer: places.timer && createTimer(all, places.timer, kit, reducedMotion), clock: createClock(all, places.clock, kit),
      counter: places.counter && createCounter(all, places.counter, kit, reducedMotion), note: places.note && createNote(all, places.note, kit),
      whose: places.whose && createWhose(all, places.whose, kit),
      buttons: reachable().map((spot, i) => createButton(all, spot, kit, state!.buttons[i], reducedMotion)),
    };
  }
  return {
    /** Returns whether the things have found new places, so that the view has to be fitted again. */
    update(next: DeskState) {
      state = next;
      const plan = [aspect > 1.2, !!next.note, !!next.whose, !!next.whose?.tone, next.timed, ...next.buttons.map(({ kind }) => kind)].join(), moved = laid !== plan;
      if (moved) { laid = plan; build(); }
      const look = JSON.stringify(next.players);
      if (card && card.look !== look) { card.look = look; card.paint(); }
      things?.sign.show(next.title);
      things?.timer?.show(next.turn);
      things?.clock.show(next.clock);
      if (next.counter) things?.counter?.show(next.counter);
      if (next.note) things?.note?.show(next.note);
      if (next.whose) things?.whose?.show(next.whose);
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
      if (aspect <= 1.2) for (const side of [-1, 1]) points.push(new THREE.Vector3(side * across / 2, high, deep / 2 + aside.reach));
      return points;
    },
    /** Where the signs and the buttons lie, so that nothing of the place covers them. */
    taken: () => (state ? [...Object.values(where()).filter(spot => spot !== null).map(({ x, z, w, d }) => ({ x, z, w: w - TOUCH * 2, d: d - TOUCH * 2 })), ...reachable()] : []),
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
    /** A light runs once round this player. */
    shine(seat: number) {
      if (!card || !state || reducedMotion) return;
      const { paper, w, d, scale, tall } = card, spot = cardSpots(Math.round(w * scale), Math.round(d * scale), state.players.length, tall)[seat];
      if (!spot) return;
      let found = shining.get(seat);
      if (!found) {
        const a = spot.wide / scale / 2, b = spot.high / scale / 2, went = { value: 0 };
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(a * 2 + 0.3, b * 2 + 0.3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
          vertexShader: "varying vec2 at; void main() { at = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: runner,
          uniforms: { half_: { value: new THREE.Vector2(a, b) }, went }, transparent: true, depthWrite: false, toneMapped: false,
        }));
        mesh.userData.unlit = mesh.userData.moves = true;
        mesh.renderOrder = 3;
        mesh.position.set(spot.x / scale + a - w / 2, 0.02, spot.y / scale + b - d / 2);
        paper.add(mesh);
        shining.set(seat, found = { mesh, went, since: 0 });
      }
      found.since = performance.now();
      found.mesh.visible = true;
      invalidate();
    },
    /** Moves the counter and the buttons, and returns whether anything is still moving. */
    step: (now: number) => [...[...shining.values()].map(({ mesh, went, since }) => { went.value = Math.min(1, Math.max(0, (now - since) / SHINE_MS)); const on = mesh.visible; mesh.visible = went.value < 1; return on; }), things?.timer?.step(now), things?.counter?.step(now), ...things?.buttons.map(button => button.step(now)) ?? []].some(Boolean),
    dispose() {
      arrived();
      clear();
      walnut.map?.dispose();
      for (const each of shared) each.dispose();
    },
  };
}
export type DeskScene = ReturnType<typeof createDeskScene>;
