import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tileSkin } from "@/features/perabel/games/mahjong/cinematic/models/tile";
import { mahjongArt } from "@/features/perabel/games/mahjong/mahjong-art";
import { lyingTile } from "@/features/perabel/games/mahjong/table/tile-forge";
import { diceOf, WALL, wallLeft, wallOrder, wallSpot, type Stack, type WallCue } from "@/features/perabel/games/mahjong/table/wall";
import { paintGround } from "@/features/perabel/games/table-game/paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { put } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { woodGrain } from "@/features/perabel/games/table/stage/textures";

const DEEP = 10, MIDDLE = 1.36;
type Point = [x: number, z: number, nx: number, nz: number];
/** The way round a square with round corners; `reach` keeps only so much of each side next to one corner. */
function around(half: number, corner: number, round: number, reach?: number): Point[][] {
  const sides = ([[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const).map(([sx, sz, from]) => Array.from({ length: round + 1 }, (_, i): Point => { const a = (from + i / round) * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a); return [sx * (half - corner) + nx * corner, sz * (half - corner) + nz * corner, nx, nz]; }));
  if (!reach) return [[...sides.flat(), sides[0][0]]];
  return sides.map((points) => { const [x, z, nx, nz] = points[0], [u, v, mx, mz] = points.at(-1)!; return [[x + mx * -reach, z + mz * -reach, nx, nz], ...points, [u + nx * -reach, v + nz * -reach, mx, mz]]; });
}
/** A moulding: the outline of its cut, as how far out and how high, drawn along the way. Every facet gets its own soft edge. */
function moulding(ways: Point[][], cut: [out: number, high: number][]) {
  const at: number[] = [], uv: number[] = [], index: number[] = [];
  for (const way of ways) {
    const first = at.length / 3; let along = 0;
    way.forEach(([x, z, nx, nz], i) => { if (i) along += Math.hypot(x - way[i - 1][0], z - way[i - 1][1]); let across = 0; cut.forEach(([out, high], k) => { if (k) across += Math.hypot(out - cut[k - 1][0], high - cut[k - 1][1]); at.push(x + nx * out, high, z + nz * out); uv.push(along / 5, across / 5); }); });
    for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < cut.length - 1; k++) { const a = first + i * cut.length + k, b = a + cut.length; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); made.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); made.setIndex(index); made.computeVertexNormals();
  return made;
}
/** A round edge between two straight pieces of a cut. */
const bow = (out: number, high: number, r: number, from: number, to: number, steps = 4): [number, number][] => Array.from({ length: steps + 1 }, (_, i) => { const a = from + (to - from) * i / steps; return [out + Math.cos(a) * r, high + Math.sin(a) * r]; });

const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]] as [number, number][][];
/** Which way each number looks, and how the die is turned to show it. */
const LOOKS: [number, number][] = [[0, 0], [0, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2], [Math.PI / 2, 0], [Math.PI, 0]];
const side = (n: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(LOOKS[n][0], 0, LOOKS[n][1]));
/** A die with round corners, its number painted into shallow bowls. */
function dieShape(w: number, fine: boolean) {
  const body = new RoundedBoxGeometry(w, w, w, fine ? 5 : 2, w * 0.2).deleteAttribute("uv"), paint = (shape: THREE.BufferGeometry, tone: string) => { const color = new THREE.Color(tone), n = shape.getAttribute("position").count; shape.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => color.toArray()).flat(), 3)); return shape.index ? shape.toNonIndexed() : shape; };
  const parts = [paint(body, "#f2ead6")];
  for (let n = 1; n <= 6; n++) for (const [x, z] of PIPS[n]) parts.push(paint(new THREE.CircleGeometry(w * (n === 1 ? 0.15 : 0.09), fine ? 18 : 8).rotateX(-Math.PI / 2).translate(x * w * 0.24, w / 2 + 0.0015, z * w * 0.24).applyQuaternion(side(n).invert()).deleteAttribute("uv"), n === 1 || n === 4 ? "#a5160e" : "#15181c"));
  return mergeGeometries(parts)!;
}

/** What stands on the table in every hand: its wooden rim with brass corners, the device in the middle, two dice, and the wall. */
export function createFurniture(stage: Stage, whole: THREE.Object3D) {
  const { compact, graphics, own } = stage, root = new THREE.Group(), fine = !compact, round = fine ? 8 : 3; whole.add(root);
  const wood = madeOf(new THREE.MeshStandardMaterial({ map: woodGrain("#4a2a1a", "#160a05", 17, 46), roughness: 0.42 }), "wood", { fine: 1.4, depth: 0.3 }), brass = madeOf(new THREE.MeshStandardMaterial({ color: "#94713a", roughness: 0.46, metalness: 0.85 }), "metal", { fine: 2, depth: 0.35 }), dark = madeOf(new THREE.MeshStandardMaterial({ color: "#6d5330", roughness: 0.4, metalness: 0.85 }), "metal", { fine: 3 });
  wood.map!.wrapS = wood.map!.wrapT = THREE.RepeatWrapping;
  const quarter = Math.PI / 2, edge: [number, number][] = [[0, -0.01], [0, 0.05], ...bow(0.07, 0.09, 0.07, Math.PI, quarter), ...bow(0.2, 0.06, 0.1, quarter, 0), [0.3, -0.02], [0.3, -0.34]];
  put(root, moulding(around(DEEP / 2, 0.12, round), edge), wood);
  // A line of brass is let into the wood, and its corners are held by worn fittings.
  put(root, moulding(around(DEEP / 2, 0.12, round), [[0.115, 0.159], [0.118, 0.1645], [0.142, 0.1645], [0.145, 0.159]]), brass).castShadow = false;
  const over = edge.slice(1, -1).map(([out, high]): [number, number] => [out + (out - 0.15) * 0.07, high + 0.008]);
  put(root, moulding(around(DEEP / 2, 0.12, round, 0.52), over), brass);
  const nail = new THREE.SphereGeometry(0.022, 12, 6), nails: THREE.BufferGeometry[] = []; for (const sx of [1, -1]) for (const sz of [1, -1]) for (const [x, z] of [[DEEP / 2 + 0.135, DEEP / 2 - 0.44], [DEEP / 2 - 0.44, DEEP / 2 + 0.135]]) nails.push(nail.clone().scale(1, 0.5, 1).translate(sx * x, 0.169, sz * z)); nail.dispose();
  put(root, mergeGeometries(nails)!, dark).castShadow = false;
  // The device in the middle: dark glass that carries the painted waves, in a frame of dull brass.
  const ground = paintGround(mahjongArt, "table", DEEP, compact ? 1 : 2), cell = document.createElement("canvas"), part = ground.width * MIDDLE * 2 / DEEP; cell.width = cell.height = Math.round(part); cell.getContext("2d")!.drawImage(ground, (ground.width - part) / 2, (ground.height - part) / 2, part, part, 0, 0, cell.width, cell.height);
  const picture = new THREE.CanvasTexture(cell); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = stage.anisotropy;
  const glass = graphics.textures ? new THREE.MeshPhysicalMaterial({ map: picture, color: "#8d9496", roughness: 0.7, clearcoat: 0.16, clearcoatRoughness: 0.3, envMapIntensity: 0.25 }) : new THREE.MeshStandardMaterial({ map: picture, roughness: 0.3 });
  put(root, new THREE.PlaneGeometry(MIDDLE * 2, MIDDLE * 2).rotateX(-quarter), glass, [0, 0.004, 0]).castShadow = false;
  put(root, moulding(around(MIDDLE, 0.1, round), [[0, 0], [0, 0.05], ...bow(0.022, 0.066, 0.022, Math.PI, quarter, 3), ...bow(0.068, 0.062, 0.026, quarter, 0, 3), [0.094, 0]]), brass);
  const die = dieShape(0.15, fine), bone = madeOf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }), "shell", { scatter: 0xffa070 }), dice = [0, 1].map(() => put(root, die, bone));
  const shape = lyingTile(WALL.w, WALL.d, fine ? 3 : 1, fine ? 3 : 1), skin = tileSkin(-1, { lying: true, plain: !graphics.textures, wide: 64, own: 3 }).skin, wall = new THREE.InstancedMesh(shape, skin, 136); wall.castShadow = wall.receiveShadow = true; wall.frustumCulled = false; wall.count = 0; root.add(wall);
  own([wood, brass, dark, glass, bone, skin]);

  const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), upside = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
  let order: Stack[] = [], told = "", shown = "";
  const wobble = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
  return {
    /** `dealt`: how much of the deal is over. `risen`: how far the sides of the wall have come up out of the table. */
    lay(cue: WallCue, dealt = 1, risen = 1) {
      const name = `${cue.round}/${cue.dealer}`, state = `${name}/${cue.left}/${cue.indicators}/${dealt.toFixed(3)}/${risen.toFixed(3)}`; if (state === shown) return; shown = state;
      if (told !== name) {
        told = name; order = wallOrder(cue);
        // The dice lie at the right hand of the dealer.
        diceOf(cue.round).forEach((n, i) => { const [x, z] = i ? [1.05, 1.22] : [1.215, 1.04], [px, pz] = [[x, z], [z, -x], [-x, -z], [-z, x]][cue.dealer]; dice[i].position.set(px, 0.08, pz); dice[i].quaternion.setFromAxisAngle(up, 0.5 + i * 1.3 + n).multiply(side(n)); });
      }
      const { from, to, gone } = wallLeft(cue, dealt); wall.count = 0;
      for (let i = from; i < to; i++) {
        if (gone.has(i) && dealt === 1) continue;
        const stack = order[i], { x, y, z } = wallSpot(stack), u = Math.max(0, Math.min(1, risen * 1.6 - stack.seat * 0.2)), rise = u * u * (3 - 2 * u); if (!u) continue;
        const px = x + wobble(i, 1) * 0.006, pz = z + wobble(i, 2) * 0.012; at.set(...([[px, 0, pz], [pz, 0, -px], [-px, 0, -pz], [-pz, 0, px]] as [number, number, number][])[stack.seat]).setY(y + 0.004 - (1 - rise) * 0.55);
        turn.setFromAxisAngle(up, stack.seat * quarter + wobble(i, 3) * 0.02).multiply(upside); wall.setMatrixAt(wall.count++, m.compose(at, turn, one));
      }
      wall.instanceMatrix.needsUpdate = true;
    },
    dispose() { root.removeFromParent(); root.traverse((one) => { if (one instanceof THREE.Mesh) { one.geometry.dispose(); (one.material as THREE.Material).dispose(); } }); picture.dispose(); wood.map?.dispose(); wall.dispose(); },
  };
}
