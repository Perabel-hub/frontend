import * as THREE from "three";
import { bench } from "@/features/perabel/games/mahjong/cinematic/core/bench";
import { clamp } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";

type Spot = [x: number, y: number, z: number];
/** Where the camera is at a moment. `cut` begins a new picture there without a way from the one before, and `tall` is how a screen that stands on its end sees it. */
export type Key = { t: number; at: Spot; look: Spot; fov: number; roll?: number; cut?: boolean; tall?: { at?: Spot; look?: Spot; fov?: number } };
export type Blow = { t: number; much: number; long?: number };
const WIDE = 16 / 9;
/** The camera walks through these moments without ever standing still in one of them. Every place depends only on the time, so somebody who comes late sees the same picture. */
export function createShots(keys: Key[], blows: Blow[] = [], drift = 0.018) {
  const look = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
  const rows = (tall: boolean) => keys.map((key) => { const { at, look, fov } = { ...key, ...(tall && key.tall) }; return [...at, ...look, fov, key.roll ?? 0]; }), wide = rows(false), high = rows(true);
  function seen(t: number, list: number[][]) {
    let i = keys.findLastIndex((key) => key.t <= t); i = Math.max(0, i);
    const next = keys[i + 1]; if (!next || next.cut) { const before = i && !keys[i].cut ? i - 1 : i, since = Math.max(0, t - keys[i].t), pace = before < i ? 0.35 * (1 - Math.exp(-since * 2)) / 2 / (keys[i].t - keys[before].t) * 2 : 0; return list[i].map((value, k) => value + (value - list[before][k]) * pace); }
    const gap = next.t - keys[i].t, u = clamp((t - keys[i].t) / gap), u2 = u * u, u3 = u2 * u, first = i === 0 || keys[i].cut, last = i + 2 >= keys.length || keys[i + 2].cut;
    return list[i].map((a, k) => {
      const b = list[i + 1][k], from = first ? (b - a) / gap * 0.6 : (b - list[i - 1][k]) / (next.t - keys[i - 1].t), to = last ? (b - a) / gap * 0.35 : (list[i + 2][k] - a) / (keys[i + 2].t - keys[i].t);
      return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * gap * from + (3 * u2 - 2 * u3) * b + (u3 - u2) * gap * to;
    });
  }
  return (t: number, camera: THREE.PerspectiveCamera, aspect: number) => {
    // Between a picture that lies and one that stands both ways are mixed, so that nothing jumps when the screen is turned.
    const stand = clamp((1.15 - aspect) / 0.45), a = seen(t, wide), b = stand ? seen(t, high) : a, v = a.map((value, k) => value + (b[k] - value) * stand);
    camera.position.set(v[0], v[1], v[2]); look.set(v[3], v[4], v[5]); const far = camera.position.distanceTo(look);
    camera.position.x += simplex(t * 0.33, 1.5, 0) * drift * far; camera.position.y += simplex(3.1, t * 0.29, 5) * drift * far * 0.7;
    let shake = 0; for (const { t: at, much, long = 0.5 } of blows) if (t >= at) shake += much * Math.exp(-(t - at) / long * 3.2);
    up.set(0, 1, 0); camera.up.copy(up); camera.lookAt(look); camera.rotateZ(v[7] + simplex(t * 13, 3, 2) * shake * 0.03);
    camera.rotateX(simplex(t * 15, 0.5, 1) * shake * 0.035); camera.rotateY(simplex(1.7, t * 15, 7) * shake * 0.035);
    if (bench.turn || bench.rise || bench.near !== 1) { camera.position.sub(look).applyAxisAngle(up, bench.turn).applyAxisAngle(side.set(1, 0, 0).applyQuaternion(camera.quaternion), -bench.rise).multiplyScalar(bench.near).add(look); camera.lookAt(look); }
    // What is seen from side to side stays nearly the same on a narrow screen.
    const half = Math.tan(v[6] * Math.PI / 360), narrow = aspect < WIDE ? (WIDE / aspect) ** (0.55 * (1 - stand)) : 1;
    camera.fov = Math.atan(half * narrow) * 360 / Math.PI; camera.aspect = aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
}
