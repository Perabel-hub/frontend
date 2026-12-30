import * as THREE from "three";
import { paintGround, faceKey, type Art } from "@/features/perabel/games/table-game/paint";
import { createShapes, facing, height, leaf } from "@/features/perabel/games/table-game/scene/shapes";
import { ACROSS, DEEP, type Thing } from "@/features/perabel/games/table-game/things";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { createTurnMark, glow } from "@/features/perabel/games/table/stage/marks";
import { createPile, model, type Pose } from "@/features/perabel/games/table/stage/models";
import { slab } from "@/features/perabel/games/table/stage/shapes";
import type { Stage, TableScene } from "@/features/perabel/games/table/stage/stage";
import { woodGrain } from "@/features/perabel/games/table/stage/textures";

export type ThingsState = { things: Thing[]; active: boolean };
type Way = { from: THREE.Vector3; to: THREE.Vector3; turnFrom: THREE.Quaternion; turnTo: THREE.Quaternion; start: number; length: number; arc: number; spin?: THREE.Vector3 };
type Mover = { thing: Thing; look: string; holder: THREE.Group; halo: THREE.Mesh; way: Way | null };

const MOVE_MS = 380, TUMBLE_MS = 900, THICK = 0.5;
const LAYER = 0.014;
const spun = new THREE.Quaternion();

/** Where a thing lies when nothing moves. */
export function restingPose(thing: Thing): Required<Omit<Pose, "scale">> {
  const { x, z, d, lean = 0, layer = 0, selected } = thing;
  const lift = Math.sin(lean * Math.PI / 180) * d / 2 + (selected ? 0.28 : 0);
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

export function buildThings(stage: Stage, art: Art, ground: string): TableScene<ThingsState> {
  const { scene, focus, reducedMotion, anisotropy, compact, own, onLand, invalidate } = stage;
  const wood = madeOf(new THREE.MeshStandardMaterial({ map: woodGrain("#5b3018", "#241006", 11, 60), roughness: 0.55 }), "wood");
  const board = new THREE.Mesh(slab(ACROSS + 0.5, DEEP + 0.5, THICK, 0.3, 0.1), wood);
  const cloth = new THREE.CanvasTexture(paintGround(art, ground, compact ? 1 : 1.8));
  cloth.colorSpace = THREE.SRGBColorSpace;
  cloth.anisotropy = anisotropy;
  const top = new THREE.Mesh(leaf(ACROSS, DEEP, 0.12), madeOf(new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9 }), "cloth", { depth: 0.8 }));
  top.position.y = 0.002;
  board.castShadow = board.receiveShadow = top.receiveShadow = true;
  scene.add(board, top);
  own([wood, top.material]);
  const turnMark = createTurnMark(scene, ACROSS, DEEP);

  const shapes = createShapes(stage, art);
  const gold = shapes.material("halo/gold", () => glow(0xffc33d)), green = shapes.material("halo/green", () => glow(0x7fe0a8, 0.8));
  const movers = new Map<string, Mover>();
  const piles = new Map<string, ReturnType<typeof createPile>>();
  let state: ThingsState = { things: [], active: false }, landed = 0;

  function dress(mover: Mover, thing: Thing) {
    // The parts belong to the store, so the old ones are only taken off.
    mover.holder.clear();
    mover.holder.add(model(shapes.parts(thing), thing.kind !== "plate" && thing.kind !== "spot"), mover.halo);
    mover.halo.geometry = shapes.halo(thing);
  }
  function send(mover: Mover, thing: Thing, at: THREE.Vector3, turn: THREE.Quaternion, delay: number, tumble: boolean) {
    const { holder } = mover, still = holder.position.distanceToSquared(at) < 1e-6 && holder.quaternion.angleTo(turn) < 1e-3;
    if (reducedMotion || (still && !tumble)) {
      holder.position.copy(at);
      holder.quaternion.copy(turn);
      mover.way = null;
      return;
    }
    const far = holder.position.distanceTo(at);
    mover.way = {
      from: holder.position.clone(), to: at, turnFrom: holder.quaternion.clone(), turnTo: turn, start: performance.now() + delay,
      length: tumble ? TUMBLE_MS : MOVE_MS, arc: tumble ? 2.2 : far > 1 ? Math.min(1.1, far * 0.2) : 0,
      // Neighbours tumble differently, but always end on the face that was thrown.
      spin: tumble ? new THREE.Vector3(1, thing.x * 0.7, 0.6 - thing.z * 0.3).normalize() : undefined,
    };
  }
  function lights() {
    state.things.forEach((thing, index) => {
      const mover = movers.get(thing.id);
      if (!mover) return;
      const pointed = state.active && !!thing.pick && (focus.hover === index || focus.cursor === index);
      mover.halo.visible = pointed || !!thing.glow || !!thing.selected;
      mover.halo.material = pointed || thing.selected ? gold : green;
    });
    turnMark.visible = state.active;
    invalidate();
  }

  return {
    frame: { across: ACROSS, deep: DEEP, tall: 0.8, thick: THICK, tilt: 0.58 },
    low: true,
    update(next) {
      const cursor = focus.cursor === null ? null : state.things[focus.cursor]?.id, first = !movers.size;
      state = next;
      const seen = new Set<string>();
      let fresh = 0;
      for (const thing of next.things) {
        if (thing.still) continue;
        seen.add(thing.id);
        const look = `${faceKey(thing)}/${thing.w}/${thing.tone ?? ""}/${thing.dim ?? ""}/${thing.down && thing.face === "back"}`;
        const { at, turn } = restingPose(thing);
        let mover = movers.get(thing.id), delay = 0;
        const rolled = !!mover && thing.roll !== undefined && thing.roll !== mover.thing.roll;
        if (!mover) {
          const halo = new THREE.Mesh(undefined, gold);
          halo.visible = false;
          mover = { thing, look, holder: new THREE.Group(), halo, way: null };
          movers.set(thing.id, mover);
          dress(mover, thing);
          scene.add(mover.holder);
          mover.holder.quaternion.copy(turn);
          // What was already there when the table appeared is not dealt again.
          mover.holder.position.copy(at);
          if (thing.from && !first) {
            mover.holder.position.set(thing.from[0], 0.3, thing.from[1]);
            delay = Math.min(500, fresh++ * 30);
          }
        } else if (mover.look !== look) {
          dress(mover, thing);
          mover.look = look;
        }
        mover.thing = thing;
        send(mover, thing, at, turn, delay, rolled);
      }
      for (const [id, { holder }] of movers) if (!seen.has(id)) { scene.remove(holder); movers.delete(id); }

      const kinds = new Map<string, Thing[]>();
      for (const thing of next.things) if (thing.still) {
        const key = `${faceKey(thing, thing.down)}/${thing.w}`;
        kinds.set(key, [...kinds.get(key) ?? [], thing]);
      }
      for (const [key, things] of kinds) {
        if (!piles.has(key)) piles.set(key, createPile(scene, shapes.parts(things[0]), 160));
        piles.get(key)!.lay(things.map(restingPose));
      }
      for (const [key, pile] of piles) if (!kinds.has(key)) pile.lay([]);
      shapes.tidy(next.things);

      const kept = cursor === null ? -1 : next.things.findIndex((thing) => thing.id === cursor && thing.pick);
      focus.cursor = kept < 0 ? null : kept;
      focus.hover = null;
      lights();
    },
    step(now) {
      let busy = false;
      for (const mover of movers.values()) {
        const { way, holder } = mover;
        if (!way) continue;
        const t = Math.min(1, Math.max(0, (now - way.start) / way.length)), eased = t * t * (3 - 2 * t);
        holder.position.lerpVectors(way.from, way.to, eased);
        holder.position.y += Math.sin(Math.PI * eased) * way.arc;
        holder.quaternion.slerpQuaternions(way.turnFrom, way.turnTo, eased);
        if (way.spin) holder.quaternion.premultiply(spun.setFromAxisAngle(way.spin, 14 * (1 - eased)));
        if (t < 1) { busy = true; continue; }
        mover.way = null;
        // A whole deal lands with a few taps, not with fifty.
        if (way.arc && now - landed > 70) { landed = now; onLand(mover.thing.kind === "card"); }
      }
      return busy;
    },
    settle() {},
    refocus: lights,
    active: () => state.active,
    pick({ ray }) {
      const open = state.things.flatMap((thing, index) => {
        const mover = thing.pick ? movers.get(thing.id) : undefined;
        return mover ? [{ index, holder: mover.holder }] : [];
      });
      const [hit] = ray.intersectObjects(open.map(({ holder }) => holder), true);
      if (!hit) return null;
      let at: THREE.Object3D | null = hit.object;
      while (at && !open.some(({ holder }) => holder === at)) at = at.parent;
      return open.find(({ holder }) => holder === at)?.index ?? null;
    },
    walk: (from, x, z) => nextPick(state.things, from, x, z),
  };
}
