import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { faceKey, paintFace, type Art } from "@/features/perabel/games/table-game/paint";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { madeOf, type Kind, type Surface } from "@/features/perabel/games/table/stage/effects/materials";
import type { Part } from "@/features/perabel/games/table/stage/models";
import { leaf } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";

const { PI } = Math;
const x = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(0, 0, 1);
const turned = (axis: THREE.Vector3, angle: number) => new THREE.Quaternion().setFromAxisAngle(axis, angle);
/** Brings each number of a die to the top. */
const dieTurns = [turned(x, 0), turned(x, -PI / 2), turned(z, PI / 2), turned(z, -PI / 2), turned(x, PI / 2), turned(x, PI)];
const over = turned(z, PI);
/** How thick a board is that lies on the table. */
export const SLAB = 0.16;
/** How thick a board is that lies beside the table, and a medal against its width. */
export const BOARD = 0.36, MEDAL = 0.14;

/** How thick a button is, and how far it stands out of the table while it can be pressed and while it cannot. */
export const KEY = { tall: 0.66, up: 0.68, down: 0.3 };

/** How far the middle of a thing is above what it lies on. */
export function height({ kind, w, down }: Thing) {
  switch (kind) {
    case "tile": return w * 0.32;
    case "die": return w / 2;
    case "stick": return down ? 0.01 : w / 2;
    case "wall": return 0.28;
    case "slab": return SLAB / 2;
    case "board": return BOARD / 2;
    case "medal": return w * MEDAL / 2;
    case "key": return (down ? KEY.down : KEY.up) - KEY.tall / 2;
    default: return 0.006;
  }
}
export function facing({ kind, turn = 0, lean = 0, tip = 0, down, face }: Thing) {
  const made = turned(y, -turn * PI / 180);
  if (lean) made.multiply(turned(x, lean * PI / 180));
  if (tip) made.multiply(turned(y, -tip * PI / 180));
  if (kind === "die") return made.multiply(dieTurns[Number(face) - 1] ?? dieTurns[0]);
  return down && kind !== "key" ? made.multiply(over) : made;
}

/** Builds the parts of things and keeps them, so that a hundred cards share a few shapes and pictures. */
export function createShapes({ scene, anisotropy, own, compact }: Stage, art: Art) {
  const geometries = new Map<string, THREE.BufferGeometry>(), materials = new Map<string, THREE.Material>();
  // Nothing here is seen. It only lets the scene throw away what it still holds when the table is put away.
  const store = new THREE.Group();
  store.visible = false;
  scene.add(store);
  const keep = (geometry: THREE.BufferGeometry, material: THREE.Material, name: string) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    store.add(mesh);
  };
  const nothing = new THREE.BufferGeometry(), plain = new THREE.MeshBasicMaterial();
  function shape(key: string, make: () => THREE.BufferGeometry) {
    let made = geometries.get(key);
    if (!made) { geometries.set(key, made = make()); keep(made, plain, "shape"); }
    return made;
  }
  function material(key: string, make: () => THREE.Material) {
    let made = materials.get(key);
    if (!made) { materials.set(key, made = make()); keep(nothing, made, key); own([made]); }
    return made;
  }
  function picture(thing: Thing, down = false, clear = false) {
    const key = `${faceKey(thing, down)}${thing.dim ? "/dim" : ""}`;
    return material(key, () => {
      const map = new THREE.CanvasTexture(paintFace(art, thing, down));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = anisotropy;
      const color = thing.dim ? 0x85837c : clear ? 0xffffff : 0xdedbd4;
      // Writing on the table keeps its own colours whatever the light of the place is.
      if (clear) return new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false });
      // Signs on tiles and sticks are cut into them.
      if (thing.kind === "tile") return madeOf(new THREE.MeshStandardMaterial({ map, color, roughness: 0.35 }), "shell", { depth: 0.6, engraved: 0.5, scatter: 0xffa070 });
      // No light may be thrown back from the eyes of a die, or they could not be read from some sides.
      if (thing.kind === "die") return new THREE.MeshStandardMaterial({ map, color, roughness: 1, envMapIntensity: 0.4 });
      return madeOf(new THREE.MeshStandardMaterial({ map, color, roughness: 0.95 }), thing.kind === "stick" || thing.kind === "disc" ? "wood" : "paper", { depth: 0.6 });
    });
  }
  const solid = (color: string, roughness: number, kind: Kind, more?: Omit<Surface, "kind">) =>
    material(`solid/${color}/${kind}`, () => madeOf(new THREE.MeshStandardMaterial({ color, roughness }), kind, more));

  let forge: ((thing: Thing) => Part[] | null) | null = null;
  function parts(thing: Thing): Part[] {
    const special = forge?.(thing);
    if (special) return special;
    const { kind, w, d, tone = "#b5793e" } = thing, size = `${kind}/${w}/${d}`;
    switch (kind) {
      case "card": {
        const front = shape(size, () => leaf(w, d, w * 0.07));
        const back = shape(`${size}/back`, () => leaf(w, d, w * 0.07).rotateZ(PI).translate(0, -0.004, 0));
        // A hidden card gives nothing away, from whichever side one looks at it.
        return [{ geometry: back, material: picture(thing, true) }, { geometry: front, material: picture(thing, thing.face === "back") }];
      }
      case "tile": {
        const thick = w * 0.64;
        const body = shape(size, () => {
          const made = new RoundedBoxGeometry(w, thick, d, compact ? 2 : 3, w * 0.09), at = made.getAttribute("position");
          const color = new Float32Array(at.count * 3), ivory = new THREE.Color("#f6efdd"), back = new THREE.Color("#2f7a57");
          for (let i = 0; i < at.count; i++) (at.getY(i) < -thick * 0.1 ? back : ivory).toArray(color, i * 3);
          made.setAttribute("color", new THREE.BufferAttribute(color, 3));
          return made;
        });
        const finish = material(`tile${thing.dim ? "/dim" : ""}`, () => madeOf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, color: thing.dim ? 0x85837c : 0xffffff }), "shell", { scatter: 0xffa070 }));
        if (thing.face === "back") return [{ geometry: body, material: finish }];
        return [{ geometry: body, material: finish }, { geometry: shape(`${size}/face`, () => leaf(w * 0.92, d * 0.94, w * 0.06).translate(0, thick / 2 + 0.003, 0)), material: picture(thing) }];
      }
      case "die": {
        const sides = [1, 2, 3, 4, 5, 6].map((n) => ({
          geometry: shape(`${size}/${n}`, () => leaf(w * 0.8, w * 0.8, w * 0.12).translate(0, w / 2 + 0.003, 0).applyQuaternion(dieTurns[n - 1].clone().invert())),
          material: picture({ ...thing, face: String(n) }),
        }));
        return [{ geometry: shape(size, () => new RoundedBoxGeometry(w, w, w, 4, w * 0.14)), material: material("die/body", () => new THREE.MeshStandardMaterial({ color: "#d9d3c4", roughness: 0.85, envMapIntensity: 0.4 })) }, ...sides];
      }
      case "stick": return [
        { geometry: shape(size, () => new THREE.CylinderGeometry(w / 2, w / 2, d, 20, 1, false, 0, PI).rotateZ(-PI / 2).rotateY(PI / 2)), material: picture({ ...thing, face: "round" }) },
        { geometry: shape(`${size}/flat`, () => leaf(w, d, 0.02).translate(0, 0.002, 0)), material: picture({ ...thing, face: thing.face === "round" ? "flat" : thing.face }) },
      ];
      case "disc": return [
        { geometry: shape(size, () => new THREE.LatheGeometry(([[0, 0], [0.5, 0], [0.5, 0.09], [0.44, 0.13], [0.44, 0.19], [0.47, 0.22], [0.47, 0.26], [0.45, 0.28], [0, 0.28]]).map(([r, h]) => new THREE.Vector2(r * w, h)), 40)), material: solid(tone, 0.45, "wood") },
        { geometry: shape(`${size}/face`, () => leaf(w * 0.9, w * 0.9, w * 0.449).translate(0, 0.284, 0)), material: picture(thing) },
      ];
      case "pawn": return [{
        geometry: shape(size, () => new THREE.LatheGeometry(([[0, 0], [0.5, 0], [0.5, 0.1], [0.42, 0.2], [0.24, 0.42], [0.18, 0.85], [0.3, 0.92], [0.18, 1], [0.27, 1.14], [0.29, 1.28], [0.22, 1.44], [0, 1.52]])
          .map(([r, h]) => new THREE.Vector2(r * w, h * w)), 36)),
        material: solid(tone, 0.35, "wood", { upright: true, fine: 2 }),
      }];
      case "wall": return [{ geometry: shape(size, () => new RoundedBoxGeometry(w, 0.56, d, 3, Math.min(w, d) * 0.25)), material: solid(thing.dim ? "#d9b37a" : thing.tone ?? "#8a5425", 0.6, "wood", { fine: 1.5 }) }];
      // Its two sides show whether it has been won yet.
      case "medal": {
        const side = (face: string, y: number, turn: number) => ({ geometry: shape(`${size}/${y}`, () => leaf(w * 0.86, w * 0.86, w * 0.429).translate(0, w * MEDAL / 2 + 0.004, 0).rotateZ(turn)), material: picture({ ...thing, face }) });
        const rim = shape(size, () => new THREE.LatheGeometry(([[0, -0.5], [0.46, -0.5], [0.5, -0.3], [0.5, 0.3], [0.46, 0.5], [0, 0.5]]).map(([r, h]) => new THREE.Vector2(r * w, h * MEDAL * w)), 48));
        return [{ geometry: rim, material: material("medal/brass", () => madeOf(new THREE.MeshStandardMaterial({ color: "#d9a84e", roughness: 0.35, metalness: 0.7 }), "metal")) }, side(`won-${thing.face}`, 1, 0), side(`open-${thing.face}`, -1, PI)];
      }
      // A dark frame with a thin line of brass, which stands out from every table.
      case "board": {
        const brass = material("board/brass", () => madeOf(new THREE.MeshStandardMaterial({ color: "#d3a04a", roughness: 0.4, metalness: 0.6 }), "metal"));
        return [
          { geometry: shape(size, () => new RoundedBoxGeometry(w, BOARD, d, 4, 0.1)), material: solid(tone, 0.55, "wood") },
          { geometry: shape(`${size}/line`, () => leaf(w - 0.2, d - 0.2, 0.08).translate(0, BOARD / 2 + 0.004, 0)), material: brass },
          { geometry: shape(`${size}/bed`, () => leaf(w - 0.28, d - 0.28, 0.06).translate(0, BOARD / 2 + 0.01, 0)), material: solid(tone, 0.55, "wood") },
        ];
      }
      // A button: a thick cap with its picture a little smaller than its top, so that the edge around it catches the light.
      case "key": return [
        { geometry: shape(size, () => new RoundedBoxGeometry(w, KEY.tall, d, 5, 0.17)), material: material(`key/${tone}`, () => new THREE.MeshStandardMaterial({ color: tone, roughness: 0.38 })) },
        { geometry: shape(`${size}/face`, () => leaf(w - 0.26, d - 0.26, 0.15).translate(0, KEY.tall / 2 + 0.004, 0)), material: picture({ ...thing, w: w - 0.26, d: d - 0.26 }, false, true) },
      ];
      case "slab": return [{ geometry: shape(size, () => new RoundedBoxGeometry(w, SLAB, d, 3, SLAB * 0.4)), material: solid(tone, 0.5, "wood") }];
      default: return [{ geometry: shape(size, () => leaf(w, d, Math.min(w, d) * 0.12)), material: picture(thing, false, true) }];
    }
  }
  /** Lights up what can be chosen, a little wider than the thing itself. */
  function halo({ kind, w, d }: Thing) {
    const flat = kind === "card" || kind === "plate" || kind === "spot";
    const round = kind === "disc" || kind === "pawn" || kind === "spot" || kind === "medal", extra = kind === "plate" ? 0.06 : 0.14;
    const lift = flat ? -0.006 : kind === "tile" ? w * 0.32 - 0.004 : kind === "disc" || kind === "pawn" ? 0.004 : kind === "key" ? 0.2 - KEY.up + KEY.tall / 2 : 0;
    // The light under a die is soft and round, so that it looks the same whichever way the die has fallen.
    if (kind === "die") return shape(`halo/die/${w}`, () => new THREE.CircleGeometry(w * 0.95, 40).rotateX(-PI / 2));
    return shape(`halo/${kind}/${w}/${d}`, () => leaf(w + extra, d + extra, round ? (w + extra) / 2 - 0.001 : kind === "key" ? 0.22 : w * 0.1).translate(0, lift, 0));
  }
  /** Scores change all the time; pictures of old ones are not kept. */
  function tidy(used: Thing[]) {
    if (materials.size < 260) return;
    const needed = new Set(used.flatMap((thing) => [thing, { ...thing, dim: !thing.dim }]).flatMap((thing) => [faceKey(thing), faceKey(thing, true)].map((key) => `${key}${thing.dim ? "/dim" : ""}`)));
    for (const mesh of [...store.children] as THREE.Mesh[]) {
      if (!mesh.name.startsWith("plate/") || needed.has(mesh.name)) continue;
      const old = mesh.material as THREE.MeshBasicMaterial;
      old.map?.dispose();
      old.dispose();
      materials.delete(mesh.name);
      store.remove(mesh);
    }
  }
  return { parts, halo, tidy, material, /** From now on a game makes some of its things itself. */ use(made: NonNullable<typeof forge>) { forge = made; } };
}
