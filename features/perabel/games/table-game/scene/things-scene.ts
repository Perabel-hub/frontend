import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { faceKey, paintFace, type Art } from "@/features/perabel/games/table-game/paint";
import { BOARD, createShapes, facing, height } from "@/features/perabel/games/table-game/scene/shapes";
import { poseAt, tumble, type Tumble } from "@/features/perabel/games/table-game/scene/tumble";
import { createCloth } from "@/features/perabel/games/table-game/scene/cloth";
import { createEntry, type Arrival } from "@/features/perabel/games/table-game/scene/entry";
import { createKraken, createSwallow, createWhale } from "@/features/perabel/games/table-game/scene/beasts";
import { createAbyss, createSiren } from "@/features/perabel/games/table-game/scene/depths";
import { createFlag } from "@/features/perabel/games/table-game/scene/flag";
import { createStrike, type Fight } from "@/features/perabel/games/table-game/scene/strike";
import { createMelt, type Melt } from "@/features/perabel/games/table-game/scene/melt";
import { createDial, type DialState } from "@/features/perabel/games/table-game/scene/dial";
import { createBursts } from "@/features/perabel/games/table-game/scene/bursts";
import { clock } from "@/features/perabel/shared/effects/clock";
import type { Play, Theatre } from "@/features/perabel/games/table-game/theatre";
import { ACROSS, DEEP, type Burst, type Cloth, type TableShape, type Thing } from "@/features/perabel/games/table-game/things";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { createTurnMark, glow } from "@/features/perabel/games/table/stage/marks";
import { createPile, model, type Pose } from "@/features/perabel/games/table/stage/models";
import { leaf, put, slab } from "@/features/perabel/games/table/stage/shapes";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { sheet as paper, woodGrain } from "@/features/perabel/games/table/stage/textures";

export type ThingsState = { things: Thing[]; bursts?: Burst[]; cue?: unknown; dial?: DialState; active: boolean; /** Nothing on the table says whose turn it is. */ quiet?: boolean; /** Another cloth that covers the table for now. */ cloth?: Cloth };
type Way = { from: THREE.Vector3; to: THREE.Vector3; turnFrom: THREE.Quaternion; turnTo: THREE.Quaternion; start: number; length: number; arc: number; spin?: THREE.Vector3; /** How large it is at the beginning, against its new size. */ size: number };
type Fall = { tumble: Tumble; one: number; start: number; from: THREE.Vector3; turnFrom: THREE.Quaternion };
type Mover = {
  thing: Thing; look: string; holder: THREE.Group; halo: THREE.Mesh; way: Way | null;
  /** The throw it takes part in, and where it came to lie. */
  fall: Fall | null;
  fell: { at: THREE.Vector3; turn: THREE.Quaternion } | null;
  /** A show has just put it there. */
  laid?: boolean;
  melt: Melt | null;
  entry: Arrival | null;
  /** When it began to cower, how far it does from 0 to 1, and the last strike of it that was seen. */
  cower: number | null;
  small: number;
  struck?: string;
  /** Dragged down by the kraken, and not seen again. */
  taken?: boolean;
  /** How far a key is pushed down, from 0 to 1. */
  push: number;
  /** How far a die is lifted because the player points at it, from 0 to 1. */
  rise: number;
  swap: Swap | null;
};
/** An old face that leaves and the new one that comes. Both have see-through finishes of their own for that time. */
type Swap = { old: THREE.Object3D; start: number; out: THREE.Material[]; in: THREE.Material[] };

const MOVE_MS = 380, TUMBLE_MS = 900, GRAB_MS = 240, THICK = 0.5, RIM = 0.42;
const LAYER = 0.014;
/** How deep a key is pushed, how long that takes, and how long even the shortest tap is seen. */
const PUSH = 0.3, PUSH_MS = 70, TAP_MS = 130;
/** How high a die is lifted under the mouse, and how quickly. */
const RISE = 0.2, RISE_MS = 75;
/** How long a sign takes to change, and how far its faces glide. */
const SWAP_MS = 620, GLIDE = 0.5;
/** The room between the table and the page beside it. */
const BETWEEN = 0.65;
/** How thick a round piece is. */
const DISC = 0.28;
/** How long a beaten card takes to make itself small, and how small it becomes. */
const COWER_MS = 520, SMALL = 0.18;
const spun = new THREE.Quaternion(), there = new THREE.Vector3();

/** Where a thing lies when nothing moves. */
export function restingPose(thing: Thing): Required<Omit<Pose, "scale">> {
  const { x, z, d, lean = 0, lift: held = 0, layer = 0, selected } = thing;
  const lift = held + Math.sin(lean * Math.PI / 180) * d / 2 + (selected ? 0.28 : 0);
  // Things that stand or are thick lie on the table itself; only flat ones are piled in thin layers.
  return { at: new THREE.Vector3(x, height(thing) + lift + layer * LAYER, z - (selected ? 0.22 : 0)), turn: facing(thing) };
}
/** The nearest thing that can be chosen in the direction of an arrow key. */
export function nextPick(things: Thing[], from: number | null, dx: number, dz: number): number | null {
  const open = things.flatMap((thing, index) => thing.pick ? [index] : []);
  if (from === null || !things[from]) return open[0] ?? null;
  let best = from, least = Infinity;
  for (const index of open) {
    const x = things[index].x - things[from].x, z = things[index].z - things[from].z, ahead = x * dx + z * dz;
    if (index === from || ahead < 0.05) continue;
    const cost = ahead + Math.abs(x * dz + z * dx) * 2.5;
    if (cost < least) { least = cost; best = index; }
  }
  return best;
}

export function buildThings(stage: Stage, art: Art, ground: string, { deep = DEEP, tilt, over = 0, tray, page, stacked, theatre }: TableShape = {}): TableScene<ThingsState> {
  const { scene, focus, reducedMotion, anisotropy, own, onLand, invalidate } = stage;
  const wood = madeOf(new THREE.MeshStandardMaterial({ map: woodGrain("#5b3018", "#241006", 11, 60), roughness: 0.55 }), "wood");
  const board = new THREE.Mesh(slab(ACROSS + 0.5, deep + 0.5, THICK, 0.3, 0.1), wood);
  // The table and the page beside it. What lies on the page has its places from the middle of the page.
  const whole = new THREE.Group(), sheet = new THREE.Group(), top = new THREE.Group();
  sheet.position.y = -THICK;
  top.position.y = BOARD + 0.02;
  sheet.add(top);
  board.castShadow = board.receiveShadow = true;
  whole.add(board);
  scene.add(whole, sheet);
  own([wood]);
  const cloth = createCloth(stage, art, ground, deep);
  whole.add(cloth.mesh);
  const sideOf = (thing: Thing) => thing.page ? thing.kind === "board" ? sheet : top : whole;
  const turnMark = createTurnMark(whole, ACROSS, deep, art.glow);
  // The tray has its own floor and rim.
  if (tray?.rim) {
    const bowl = new THREE.Group(), { w, d } = tray, floor = new THREE.CanvasTexture(paintFace(art, { id: "tray", kind: "plate", face: "tray", x: 0, z: 0, w, d }));
    floor.colorSpace = THREE.SRGBColorSpace;
    floor.anisotropy = anisotropy;
    const felt = madeOf(new THREE.MeshStandardMaterial({ map: floor, roughness: 0.95 }), "cloth", { depth: 0.8 });
    const edge = madeOf(new THREE.MeshStandardMaterial({ map: woodGrain("#7a4524", "#33180a", 23, 40), roughness: 0.45 }), "wood");
    put(bowl, leaf(w + 0.1, d + 0.1, 0.2), felt, [0, 0.012, 0]).castShadow = false;
    for (const side of [-1, 1]) {
      put(bowl, new RoundedBoxGeometry(0.2, RIM, d + 0.4, 3, 0.07), edge, [side * (w / 2 + 0.1), RIM / 2, 0]);
      put(bowl, new RoundedBoxGeometry(w + 0.4, RIM, 0.2, 3, 0.07), edge, [0, RIM / 2, side * (d / 2 + 0.1)]);
    }
    bowl.position.set(tray.x, 0, tray.z);
    whole.add(bowl);
    own([felt, edge]);
  }

  const shapes = createShapes(stage, art);
  const gold = shapes.material("halo/gold", () => glow(0xffc33d)), green = shapes.material("halo/green", () => glow(art.glow ?? 0x7fe0a8, 0.8));
  const warm = shapes.material("halo/warm", () => {
    const { context: c, texture } = paper(128), light = c.createRadialGradient(64, 64, 20, 64, 64, 64);
    light.addColorStop(0, "#ffd873");
    light.addColorStop(0.66, "#ffc94a80");
    light.addColorStop(1, "#ffc33d00");
    c.fillStyle = light;
    c.fillRect(0, 0, 128, 128);
    return new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
  });
  const bursts = createBursts(scene, stage);
  const movers = new Map<string, Mover>(), fights = new Set<Fight>();
  let dial: ReturnType<typeof createDial> | null = null;
  const piles = new Map<string, ReturnType<typeof createPile>>();
  let state: ThingsState = { things: [], active: false }, landed = 0, knocks: number[] = [];
  let pushed: { id: string; held: boolean; until: number } | null = null, before = 0;
  const besides = page ? ACROSS / 2 + 0.25 + BETWEEN + page.w / 2 : 0;
  sheet.position.x = besides;
  sheet.visible = false;

  let play: Play | null = null, closed = false;
  const poses = new Map<string, Parameters<Theatre["hold"]>[1]>();
  /** The shows come with the first picture, so that nothing has to be prepared in the middle of a game. */
  if (theatre) {
    const done = stage.wait();
    theatre().then(({ openTheatre }) => {
      if (closed) return;
      play = openTheatre({
        stage, whole,
        lies(id) { const mover = movers.get(id); return mover ? { at: mover.holder.position, turn: mover.holder.quaternion, moving: !!mover.way || !!mover.fall } : null; },
        hold(id, pose) { poses.set(id, pose); },
        page: (x, z, to) => sheet.visible ? to.set((besides + x - whole.position.x) / whole.scale.x, (top.position.y - THICK - whole.position.y) / whole.scale.y, (z - whole.position.z) / whole.scale.z) : null,
        lay(id, { at, turn }) {
          const mover = movers.get(id);
          if (!mover) return;
          const { holder, thing } = mover, flat = restingPose({ ...thing, turn: 0 });
          holder.position.copy(at);
          holder.quaternion.copy(turn);
          // Only the turn round the upright axis is kept.
          const { y, w } = turn.clone().multiply(spun.copy(flat.turn).invert());
          mover.fell = { at: new THREE.Vector3(at.x, flat.at.y, at.z), turn: new THREE.Quaternion(0, y, 0, w).normalize().multiply(flat.turn) };
          mover.laid = true;
          send(mover, thing, mover.fell.at, mover.fell.turn, 0, false);
        },
      });
      play.update(state.cue, true);
    }, () => {}).finally(done);
  }
  /** Puts things where a show wants to see them, whatever they do by themselves. */
  function pose() {
    for (const [id, held] of poses) {
      const mover = movers.get(id), body = mover?.holder.children[0];
      if (body) {
        if (held) {
          const back = spun.copy(mover.holder.quaternion).invert();
          body.position.copy(held.off).applyQuaternion(back);
          body.quaternion.copy(back).multiply(held.turn).multiply(mover.holder.quaternion);
          body.scale.setScalar(held.size);
        } else { body.position.set(0, 0, 0); body.quaternion.identity(); body.scale.setScalar(1); }
      }
      if (!held) poses.delete(id);
    }
  }

  const open = (thing: Thing) => !!thing.pick && (state.active || !!thing.free);
  const isPointed = (thing: Thing, index: number) => open(thing) && (focus.hover === index || focus.cursor === index);
  /** Lifts a die straight up, whichever way it has fallen, and lays its light on the ground below it. */
  function float({ holder, halo, thing: { w } }: Mover, by: number) {
    const eased = by * by * (3 - 2 * by), up = there.set(0, 1, 0).applyQuaternion(spun.copy(holder.quaternion).invert());
    holder.children[0].position.copy(up).multiplyScalar(RISE * eased);
    holder.children[0].scale.setScalar(1 + 0.05 * eased);
    halo.quaternion.copy(spun);
    halo.position.copy(up).multiplyScalar(0.03 - w / 2);
    halo.scale.setScalar(0.6 + 0.4 * eased);
    halo.visible = by > 0;
  }
  function see(object: THREE.Object3D) {
    const made: THREE.Material[] = [];
    object.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.material = (part.material as THREE.Material).clone();
      part.material.transparent = true;
      made.push(part.material);
    });
    return made;
  }
  function endSwap(mover: Mover) {
    if (!mover.swap) return;
    for (const material of [...mover.swap.out, ...mover.swap.in]) material.dispose();
    mover.swap = null;
  }
  function beginSwap(mover: Mover, thing: Thing) {
    // One that is still changing starts again from what it was about to show.
    if (mover.swap) { endSwap(mover); dress(mover, mover.thing); }
    const old = mover.holder.children[0];
    dress(mover, thing);
    mover.holder.add(old);
    mover.swap = { old, start: clock.now(), out: see(old), in: see(mover.holder.children[0]) };
    glide(mover, mover.swap, 0);
  }
  /** The old face goes up and away, and the new one comes from below and settles. */
  function glide({ holder: { children: [face] } }: Mover, { old, out, in: fresh }: Swap, t: number) {
    const gone = Math.min(1, t / 0.5), come = Math.max(0, (t - 0.28) / 0.72), settled = 1 - (1 - come) ** 3;
    old.position.z = -GLIDE * gone * gone;
    face.position.z = GLIDE * (1 - settled);
    for (const material of out) material.opacity = 1 - gone;
    for (const material of fresh) material.opacity = Math.min(1, come * 1.6);
  }

  function dress(mover: Mover, thing: Thing) {
    endSwap(mover);
    // The parts belong to the store, so the old ones are only taken off.
    mover.holder.clear();
    mover.holder.add(model(shapes.parts(thing), thing.kind !== "plate" && thing.kind !== "spot"), mover.halo);
    mover.halo.geometry = shapes.halo(thing);
    if (mover.melt) mover.holder.add(mover.melt.mesh);
    mover.holder.children[0].position.y = -PUSH * mover.push;
    if (mover.small) crouch(mover);
  }
  /** A beaten card shrinks back, shivers and stays a little smaller. */
  function crouch({ holder, melt, small }: Mover) {
    const way = Math.sin(Math.PI * small), size = 1 - SMALL * small * small * (3 - 2 * small) - 0.1 * way, squash = 0.08 * Math.sin(small * 19) * (1 - small);
    for (const part of melt ? [holder.children[0], melt.mesh] : [holder.children[0]]) {
      part.scale.set(size * (1 + squash), 1, size * (1 - squash));
      part.rotation.y = 0.09 * Math.sin(small * 25) * (1 - small);
    }
  }
  function send(mover: Mover, thing: Thing, at: THREE.Vector3, turn: THREE.Quaternion, delay: number, tumble: boolean) {
    const { holder } = mover, size = holder.scale.x, still = holder.position.distanceToSquared(at) < 1e-6 && holder.quaternion.angleTo(turn) < 1e-3 && Math.abs(size - 1) < 1e-3;
    if (reducedMotion || (still && !tumble)) {
      holder.scale.setScalar(1);
      holder.position.copy(at);
      holder.quaternion.copy(turn);
      mover.way = null;
      return;
    }
    const far = holder.position.distanceTo(at);
    mover.way = {
      from: holder.position.clone(), to: at, turnFrom: holder.quaternion.clone(), turnTo: turn, size, start: clock.now() + delay,
      length: tumble ? TUMBLE_MS : MOVE_MS, arc: tumble ? 2.2 : thing.kind === "medal" ? thing.w : far > 1 ? Math.min(1.1, far * 0.2) : 0,
      // Neighbours tumble differently, but always end on the face that was thrown.
      spin: tumble ? new THREE.Vector3(1, thing.x * 0.7, 0.6 - thing.z * 0.3).normalize() : undefined,
    };
  }
  /** Throws these together: they are hurled into the tray, knock against each other and come to lie on the wanted side. */
  function toss(thrown: Mover[]) {
    // Pieces on the board are in the way, and those on top of others make a higher pile.
    const bumps = state.things.filter(({ kind }) => kind === "disc").map((thing) => ({ x: thing.x, z: thing.z, r: thing.w / 2, high: restingPose(thing).at.y + DISC }));
    const made = tray && tumble(thrown.map(({ thing, holder }) => {
      const { w, d, kind } = thing, wide = kind === "stick";
      return { half: wide ? [w / 2, w / 4, d / 2] : [w / 2, w / 2, w / 2], from: holder.position, side: facing({ ...thing, turn: 0 }), wide, above: wide ? w / 4 : 0 };
    }), tray, thrown.reduce((seed, { thing }) => (seed * 7 + Number(thing.face?.length ?? 0) + (Number(thing.face) || 0)) % 9973, thrown[0].thing.roll ?? 1), bumps);
    if (!made) return false;
    const start = clock.now();
    knocks = made.knocks.map((at) => start + at);
    thrown.forEach((mover, one) => {
      mover.way = null;
      mover.fall = { tumble: made, one, start, from: mover.holder.position.clone(), turnFrom: mover.holder.quaternion.clone() };
      mover.fell = made.end[one];
    });
    return true;
  }
  /** Where a die goes back to: where it fell, or any free place when others have fallen since. */
  function looseAt(mover: Mover, pose: ReturnType<typeof restingPose>) {
    if (mover.fell) return mover.fell;
    if (!tray) return pose;
    const others = [...movers.values()].filter((other) => other !== mover && other.thing.loose && other.fell).map(({ fell }) => fell!.at), { w } = mover.thing;
    if (!others.length) return pose;
    const free = (x: number, z: number) => Math.min(9, ...others.map((at) => Math.hypot(at.x - x, at.z - z)));
    let best = pose.at, most = free(best.x, best.z);
    for (let i = 0; i < 30 && most < w * 1.5; i++) {
      const x = tray.x + (i % 5 / 4 - 0.5) * (tray.w - w * 1.3), z = tray.z + (Math.floor(i / 5) / 5 - 0.5) * (tray.d - w * 1.3), room = free(x, z);
      if (room > most) { most = room; best = new THREE.Vector3(x, pose.at.y, z); }
    }
    return mover.fell = { at: best, turn: pose.turn };
  }
  /** Where something at rest stays: where it lay or was on its way to. Only another face turns it. */
  function stay(mover: Mover, old: Thing | null, rest: ReturnType<typeof restingPose>) {
    const { holder, way, thing } = mover;
    if (!mover.fell || (!old?.rest && !mover.laid)) mover.fell = { at: (way?.to ?? holder.position).clone().setY(rest.at.y), turn: (way?.turnTo ?? holder.quaternion).clone() };
    mover.laid = false;
    if (old && old.face !== thing.face) mover.fell.turn = rest.turn;
    return mover.fell;
  }
  function lights() {
    state.things.forEach((thing, index) => {
      const mover = movers.get(thing.id);
      if (!mover) return;
      // The light under a die comes and goes with its lift.
      if (thing.kind === "die") { mover.halo.material = warm; return; }
      const pointed = isPointed(thing, index) && (!thing.plain || focus.cursor === index);
      mover.halo.visible = pointed || !!thing.glow || !!thing.selected;
      mover.halo.material = pointed || thing.selected ? gold : green;
    });
    turnMark.visible = state.active && !state.quiet;
    invalidate();
  }

  return {
    frame: { across: ACROSS, deep, tall: over ? 1.3 : 0.8, thick: THICK, tilt },
    aside: { reach: over, stacked },
    low: true,
    spread(next) {
      sheet.visible = !!page && next;
      return page && next ? [{ x: besides, z: 0, ...page }] : [];
    },
    update(next) {
      const cursor = focus.cursor === null ? null : state.things[focus.cursor]?.id, under = focus.hover === null ? null : state.things[focus.hover], first = !movers.size;
      state = next;
      bursts.update(next.bursts, first);
      cloth.lay(next.cloth, first);
      if (next.dial && !dial) dial = createDial(stage, next.dial);
      if (dial && next.dial) whole.add(dial.root);
      dial?.update(next.dial);
      play?.update(next.cue, first);
      const seen = new Set<string>();
      let fresh = 0;
      const thrown: Mover[] = [];
      // After another throw nobody lies where they fell before.
      for (const { id, roll } of next.things) { const mover = movers.get(id); if (mover && mover.thing.roll !== roll) mover.fell = null; }
      for (const thing of next.things) {
        if (thing.still) continue;
        seen.add(thing.id);
        const look = `${faceKey(thing)}/${thing.w}/${thing.tone ?? ""}/${thing.dim ?? ""}/${thing.down && thing.face === "back"}`;
        const rest = restingPose(thing);
        let mover = movers.get(thing.id), delay = 0;
        const arrived = !mover;
        const again = !!mover && thing.roll !== mover.thing.roll, rolled = again && thing.roll !== undefined && !thing.kept;
        if (!mover) {
          const halo = new THREE.Mesh(undefined, gold);
          halo.visible = false;
          mover = { thing, look, holder: new THREE.Group(), halo, way: null, fall: null, fell: null, melt: null, entry: null, cower: null, small: 0, struck: undefined, push: 0, rise: 0, swap: null };
          movers.set(thing.id, mover);
          dress(mover, thing);
          sideOf(thing).add(mover.holder);
          mover.holder.quaternion.copy(rest.turn);
          // What was already there when the table appeared is not dealt again.
          mover.holder.position.copy(rest.at);
          if (thing.from && !first) {
            mover.holder.position.set(thing.from[0], tilt ? 0.9 : 0.3, thing.from[1]);
            delay = Math.min(500, fresh++ * 30);
          }
        } else if (mover.look !== look) {
          if (thing.swap !== mover.thing.swap && !reducedMotion) beginSwap(mover, thing);
          else dress(mover, thing);
          mover.look = look;
          // A card that is put on a smaller pile shrinks on its way there.
          if (thing.kind === "card") mover.holder.scale.multiplyScalar(mover.thing.w / thing.w);
        }
        // A card that was turned into another one shows the old one first, but not to somebody who has only just come.
        if (!thing.was) { mover.melt?.dispose(); mover.melt = null; }
        else if ((arrived || !mover.thing.was) && !first && !reducedMotion) {
          mover.melt?.dispose();
          mover.melt = createMelt(art, thing, thing.was);
          mover.holder.add(mover.melt.mesh);
        }
        const staged = thing.entry && (arrived || !mover.thing.entry) && !first && !reducedMotion ? thing.entry : null;
        const old = arrived ? null : mover.thing;
        mover.thing = thing;
        if (thing.shy === undefined) mover.cower = null;
        else if (mover.cower === null) { mover.cower = clock.now() + thing.shy; if (first || reducedMotion) { mover.small = 1; crouch(mover); } }
        if (mover.taken) continue;
        if (rolled && tray && !reducedMotion) { thrown.push(mover); continue; }
        // What is still tumbling is not disturbed, only taken to its place afterwards.
        if (mover.fall) continue;
        const { at, turn } = thing.rest ? stay(mover, old, rest) : thing.loose ? looseAt(mover, rest) : rest;
        if (staged) {
          mover.entry?.dispose();
          mover.way = null;
          const now = clock.now() + delay;
          mover.entry = staged === "abyss" ? createAbyss(whole, at, turn, now, bursts.burst) : staged === "kraken" ? createKraken(whole, at, turn, now, bursts.burst) : staged === "whale" ? createWhale(whole, at, turn, now, bursts.burst) : staged === "flag" ? createFlag(whole, mover.holder.position.clone(), at, turn, now, thing.late ?? 0)
            : createEntry(staged, whole, mover.holder.position.clone(), at, turn, now, bursts.burst);
          continue;
        }
        // While its mark is still seen it may already be taken away again, but it is not stopped in the air.
        if (mover.entry && !mover.entry.lies) continue;
        // What is still on its way to the same place just goes on.
        if (mover.way && !rolled && mover.way.to.distanceToSquared(at) < 1e-6 && mover.way.turnTo.angleTo(turn) < 1e-3) continue;
        send(mover, thing, at, turn, delay + (thing.wait ?? 0), rolled);
      }
      if (thrown.length && !toss(thrown)) for (const mover of thrown) {
        const { at, turn } = restingPose(mover.thing);
        send(mover, mover.thing, at, turn, 0, true);
      }
      for (const { id, strike } of next.things) {
        const mover = movers.get(id);
        if (!strike || !mover || mover.struck === strike.id) continue;
        mover.struck = strike.id;
        const prey = strike.on.flatMap((one) => movers.get(one) ?? []), fighter = ({ holder, thing }: Mover) => ({ holder, w: thing.w });
        if (first || reducedMotion || !prey.length) continue;
        // Nobody is in two fights at once; the newer one counts.
        for (const fight of fights) if ([mover, ...prey].some(({ holder }) => fight.involves(holder))) { fight.dispose(); fights.delete(fight); }
        if (strike.look === "swallow") {
          // From here on the cards belong to the kraken, until the next trick takes them off the table.
          for (const one of [mover, ...prey]) { one.way = null; one.entry?.dispose(); one.entry = null; one.taken = true; }
          fights.add(createSwallow(whole, [mover, ...prey].map(({ holder }) => holder), strike.to ?? { x: 0, z: 0 }, clock.now() + strike.wait, bursts.burst));
        } else if (strike.look === "siren") fights.add(createSiren(whole, fighter(mover), prey.map(fighter), clock.now() + strike.wait, bursts.burst, () => onLand(false)));
        else fights.add(createStrike(strike.look, whole, fighter(mover), prey.map(fighter), clock.now() + strike.wait, bursts.burst, () => onLand(false)));
      }
      for (const [id, mover] of movers) if (!seen.has(id)) {
        for (const fight of fights) if (fight.involves(mover.holder)) { fight.dispose(); fights.delete(fight); }
        mover.melt?.dispose(); mover.entry?.dispose(); endSwap(mover); mover.holder.removeFromParent(); movers.delete(id); }

      const kinds = new Map<string, Thing[]>();
      for (const thing of next.things) if (thing.still) {
        const key = `${faceKey(thing, thing.down)}/${thing.w}${thing.page ? "/page" : ""}`;
        kinds.set(key, [...kinds.get(key) ?? [], thing]);
      }
      for (const [key, things] of kinds) {
        if (!piles.has(key)) piles.set(key, createPile(sideOf(things[0]), shapes.parts(things[0]), 160));
        piles.get(key)!.lay(things.map(restingPose));
      }
      for (const [key, pile] of piles) if (!kinds.has(key)) pile.lay([]);
      shapes.tidy(next.things);

      const kept = cursor === null ? -1 : next.things.findIndex((thing) => thing.id === cursor && thing.pick);
      focus.cursor = kept < 0 ? null : kept;
      // The mouse still points at the same thing, unless that has gone somewhere else. The clock alone brings news every second.
      const still = under ? next.things.findIndex(({ id, pick, x, z }) => id === under.id && pick && x === under.x && z === under.z) : -1;
      focus.hover = still < 0 ? null : still;
      lights();
    },
    step(now) {
      let busy = bursts.step(now);
      if (dial?.step(now)) busy = true;
      if (cloth.step(now)) busy = true;
      const passed = Math.min(40, now - before);
      before = now;
      if (pushed && !pushed.held && now >= pushed.until) pushed = null;
      for (const mover of movers.values()) {
        const to = Number(pushed?.id === mover.thing.id);
        if (mover.thing.kind !== "key" || (!to && !mover.push)) continue;
        mover.push = reducedMotion ? to : mover.push < to ? Math.min(to, mover.push + passed / PUSH_MS) : Math.max(to, mover.push - passed / PUSH_MS / 2);
        mover.holder.children[0].position.y = -PUSH * mover.push;
        busy = true;
      }
      let jump = 0;
      for (const mover of movers.values()) {
        const waits = mover.cower !== null && now < mover.cower, to = Number(mover.cower !== null && !waits);
        if (waits) busy = true;
        if (mover.small === to) continue;
        mover.small = reducedMotion ? to : to ? Math.min(1, mover.small + passed / COWER_MS) : Math.max(0, mover.small - passed / COWER_MS * 2);
        crouch(mover);
        busy = true;
      }
      for (const mover of movers.values()) {
        const { holder, fall } = mover;
        if (mover.entry) {
          busy = true;
          const goes = mover.entry.step(now, holder);
          jump += mover.entry.shake(now);
          if (goes === "over") { mover.entry.dispose(); mover.entry = null; }
          else if (goes === "land") {
            onLand(false);
            // It may have been sent on while it was in the air.
            const { at, turn } = restingPose(mover.thing);
            send(mover, mover.thing, at, turn, 0, false);
          } else if (goes === "way") continue;
        }
        if (mover.melt) { busy = true; if (!mover.melt.step(now, !mover.way)) { mover.melt.dispose(); mover.melt = null; } }
        if (fall) {
          const ms = now - fall.start;
          poseAt(fall.tumble, fall.one, ms, holder.position, holder.quaternion);
          // It is picked up from where it lay.
          if (ms < GRAB_MS) {
            const part = Math.max(0, ms / GRAB_MS), eased = part * part * (3 - 2 * part);
            holder.position.lerpVectors(fall.from, there.copy(holder.position), eased);
            holder.quaternion.slerpQuaternions(fall.turnFrom, spun.copy(holder.quaternion), eased);
          }
          busy = true;
          if (ms < fall.tumble.length) continue;
          mover.fall = null;
          const { at, turn } = mover.thing.loose ? looseAt(mover, restingPose(mover.thing)) : restingPose(mover.thing);
          send(mover, mover.thing, at, turn, mover.thing.loose ? 0 : 250, false);
          continue;
        }
        const { way } = mover;
        if (!way) continue;
        const t = Math.min(1, Math.max(0, (now - way.start) / way.length)), eased = t * t * (3 - 2 * t);
        holder.position.lerpVectors(way.from, way.to, eased);
        holder.position.y += Math.sin(Math.PI * eased) * way.arc;
        holder.quaternion.slerpQuaternions(way.turnFrom, way.turnTo, eased);
        holder.scale.setScalar(way.size + (1 - way.size) * eased);
        if (way.spin) holder.quaternion.premultiply(spun.setFromAxisAngle(way.spin, 14 * (1 - eased)));
        if (t < 1) { busy = true; continue; }
        mover.way = null;
        // A whole deal lands with a few taps, not with fifty.
        if (way.arc && now - landed > 70) { landed = now; onLand(mover.thing.kind === "card"); }
      }
      for (const fight of fights) {
        if (fight.step(now)) { jump += fight.shake(now); busy = true; } else { fight.dispose(); fights.delete(fight); }
      }
      whole.position.y = jump;
      state.things.forEach((thing, index) => {
        const mover = movers.get(thing.id);
        if (mover?.swap) {
          const t = Math.min(1, Math.max(0, (now - mover.swap.start) / SWAP_MS));
          glide(mover, mover.swap, t);
          if (t === 1) dress(mover, thing);
          busy = true;
        }
        if (!mover || thing.kind !== "die") return;
        const to = Number(!mover.fall && isPointed(thing, index));
        if (!to && !mover.rise) return;
        const left = to - mover.rise;
        mover.rise = reducedMotion || Math.abs(left) < 0.01 ? to : mover.rise + left * (1 - Math.exp(-passed / RISE_MS));
        float(mover, mover.rise);
        if (mover.rise !== to || mover.way || mover.fall) busy = true;
      });
      while (knocks.length && knocks[0] <= now) { knocks.shift(); onLand(false); }
      if (play) {
        if (play.step(now)) busy = true;
        pose();
        const { x, y, z, scale } = play.view;
        whole.position.set(x, y + jump, z);
        whole.scale.setScalar(scale);
      }
      return busy;
    },
    dispose() { closed = true; play?.dispose(); play = null; },
    settle() {},
    press(at) {
      const thing = at === null ? null : state.things[at];
      if (thing?.kind === "key" && (state.active || thing.free)) pushed = { id: thing.id, held: true, until: clock.now() + TAP_MS };
      else if (pushed) pushed.held = false;
      invalidate();
    },
    refocus: lights,
    active: () => state.active || state.things.some(({ free }) => free),
    pick({ ray }) {
      // A lifted die is looked for where it lies, or it would slip away from a mouse at its edge.
      const lifted = [...movers.values()].filter(({ rise }) => rise);
      for (const mover of lifted) { float(mover, 0); mover.holder.updateMatrixWorld(true); }
      const choices = state.things.flatMap((thing, index) => {
        const mover = thing.pick ? movers.get(thing.id) : undefined;
        return mover ? [{ index, holder: mover.holder }] : [];
      });
      const [hit] = ray.intersectObjects(choices.map(({ holder }) => holder), true);
      for (const mover of lifted) { float(mover, mover.rise); mover.holder.updateMatrixWorld(true); }
      if (!hit) return null;
      let at: THREE.Object3D | null = hit.object;
      while (at && !choices.some(({ holder }) => holder === at)) at = at.parent;
      return choices.find(({ holder }) => holder === at)?.index ?? null;
    },
    about({ ray }) {
      const told = state.things.flatMap(({ id, about }) => { const mover = about ? movers.get(id) : undefined; return mover ? [{ about: about!, holder: mover.holder }] : []; });
      if (!told.length) return null;
      let at: THREE.Object3D | null = ray.intersectObjects(told.map(({ holder }) => holder), true)[0]?.object ?? null;
      while (at && !told.some(({ holder }) => holder === at)) at = at.parent;
      return told.find(({ holder }) => holder === at)?.about ?? null;
    },
    walk: (from, x, z) => nextPick(state.things, from, x, z),
  };
}
