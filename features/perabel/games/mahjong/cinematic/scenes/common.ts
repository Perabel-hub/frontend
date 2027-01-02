import * as THREE from "three";
import type { GreatHand } from "@/features/perabel/games/mahjong/cinematic/core/film";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { createTiles3D, type Lying } from "@/features/perabel/games/mahjong/cinematic/models/tiles";
import type { Clouds } from "@/features/perabel/games/mahjong/cinematic/particles/clouds";
import { chance, clamp, part, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

/** The table of every beginning lies far below the worlds that open after it. */
export const DOWN = -200;
/** The names of a hand in the signs of the game: the first one as its film writes it, all others as they are judged. */
export const SIGNS: Record<string, string> = { tenhou: "天和", chiihou: "地和", tsuuiisou: "字一色", kokushi: "國士無雙", chinroutou: "清老頭", suuankou: "四暗刻", suukantsu: "四槓子", daisangen: "大三元", daisuushii: "大四喜", shousuushii: "小四喜", ryuuiisou: "綠一色", chuuren: "九蓮寶燈", counted: "數え役滿" };
export const titles = (hand: GreatHand, ink: import("@/features/perabel/games/mahjong/effects/engine/brush").Ink) => hand.names.map((name, i) => ({ signs: SIGNS[name] ?? name, label: hand.labels[i], ink: i ? "gold" as const : ink }));
/** The hand on a dark table under one lamp. What happens to it is told by every film itself. */
export function createOpening(set: Stage, hand: number[], { glow, floor = "#070a0d", rough = 0.28, lamp = "#ffe3b4", power = 62, skin }: { glow?: string | string[]; floor?: string; rough?: number; lamp?: string; power?: number; skin?: THREE.Material } = {}) {
  const tiles = createTiles3D(set, hand, { glow, wide: hand.length > 8 ? 384 : 512 }), light = new THREE.SpotLight(lamp, 0, 30, 0.5, 0.8, 1.4); light.position.set(2.5, DOWN + 7, 3.5); light.target.position.set(0, DOWN, 0);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40, skin ? 64 : 1, skin ? 64 : 1).rotateX(-Math.PI / 2), skin ?? new THREE.MeshStandardMaterial({ color: floor, roughness: rough, metalness: 0.2 })); ground.position.y = DOWN; ground.receiveShadow = true; const walls = new THREE.Mesh(new THREE.SphereGeometry(19, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, uniforms: { tone: { value: new THREE.Color(lamp) } }, vertexShader: "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 p; uniform vec3 tone; void main() { float up = p.y / 19.0; gl_FragColor = vec4(tone * (0.004 + 0.022 * exp(-up * up * 14.0) * (0.6 + 0.4 * normalize(p).x)), 1.0); }" })); walls.position.y = DOWN;
  set.scene.add(ground, walls, light, light.target);
  return { tiles, light, ground, walls, draw(below: boolean, bright: number, list: Lying[]) { ground.visible = walls.visible = below; /* A lamp that is taken away would make every material be built again. */ light.intensity = below ? bright * power : 0; tiles.draw(list); } };
}
/** A tile that falls to its place, jumps a hair and lies still. */
export function dropped(real: number, lands: number, at: THREE.Vector3, high = 2.8, long = 0.45): Required<Pick<Lying, "at">> & { turn: [number, number, number] } {
  const fall = part(real, lands - long, lands), since = Math.max(0, real - lands), land = real > lands ? Math.exp(-since * 9) : 0;
  return { at: at.clone().setY(at.y + high * (1 - fall * fall) + Math.abs(Math.sin(since * 22)) * land * 0.05), turn: [0.5 * (1 - fall), -0.7 * (1 - fall), 0.16 * (1 - fall) + land * 0.03 * Math.sin(real * 50)] };
}
/** Smoke before the lens, behind which the picture changes. */
export function veil(set: Stage, clouds: Clouds, real: number, cut: number, { before = 0.5, after = 0.55, size = 7 } = {}) {
  const much = real < cut ? smooth(part(real, cut - before, cut)) : 1 - smooth(part(real, cut, cut + after)); if (much <= 0) return; const spot = v3();
  for (let i = 0; i < 14; i++) clouds.add({ at: spot.set((chance(i, 7) - 0.5) * 9, (chance(i, 8) - 0.5) * 5, -3 - chance(i, 9) * 3).applyMatrix4(set.camera.matrixWorld).clone(), size: size + (real - cut + before) * 4, kind: i, turn: i, alpha: much });
}
const m = new THREE.Matrix4(), side = v3(), top = v3();
/** Turned so that its front looks along `way` and its back is as much above as that allows. */
export function facing(way: THREE.Vector3, up: THREE.Vector3, to = new THREE.Quaternion()) { const z = way.clone().normalize(); side.crossVectors(up, z).normalize(); top.crossVectors(z, side); return to.setFromRotationMatrix(m.makeBasis(side, top, z)); }
export const shade = (real: number, length: number) => smooth(part(real, 0, 0.5)) * (1 - smooth(part(real, length - 0.45, length)));
/** A ring of the picture that runs outwards, a little of the colours apart, and a flash that stays weak. */
export function strike(cine: import("@/features/perabel/games/mahjong/effects/engine/cinema").Cine, plane: THREE.Vector3, since: number, { much = 1, tone = "#ffe2b0", light = 0.08, long = 1.3 } = {}) { if (since <= 0 || since > long) return; cine.wave(plane, (1 - (1 - since / long) ** 2) * cine.wide * 1.7, 0.07 * much * (1 - since / long)); cine.split(much * Math.exp(-since * 6)); cine.blaze(light * Math.exp(-since * 8), tone); }
export const fan = (n: number, i: number) => i - (n - 1) / 2;
export const sway = (t: number, i: number, much: number) => Math.sin(t * (0.7 + chance(i, 41) * 0.6) + i * 2.3) * much;
export const near = (z: number, set: Stage, over = 6) => clamp((set.camera.position.z - 1 - z) / over);
const gone = v3(), still = new THREE.Quaternion();
/** What is long and light follows the way its owner has come, and hangs down when there is none. Seen from the owner, who looks along z. */
export function dragged(way: (t: number, to: THREE.Vector3) => unknown, t: number, turn: THREE.Quaternion, heavy = 0.9, to = v3()) { way(t, to); way(t - 0.45, gone); gone.sub(to); gone.y -= heavy; return to.copy(gone).normalize().applyQuaternion(still.copy(turn).invert()).add(gone.set(0, 0, 1)).multiplyScalar(1.5); }
