import * as THREE from "three";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { bends, foam } from "@/features/perabel/solo/blocks/arcade/dolphin";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { body, dye, fin, join } from "@/features/perabel/solo/blocks/arcade/models";
import { createPuffs } from "@/features/perabel/solo/blocks/arcade/puffs";

const { smoothstep, lerp } = THREE.MathUtils;
const BACK = new THREE.Color(0x26323d), FLANK = new THREE.Color(0x41525f), BELLY = new THREE.Color(0xe9ecea), GROOVE = new THREE.Color(0x77838a);

/** A humpback about fourteen long, swimming towards x: pleats from the chin to the navel, knobs on its head, and long white arms. */
export function whaleShape(fine: number) {
  const skin = body([
    [7, 0, 0, 0, 0], [6.94, 0, .2, .26, .32], [6.5, .02, .44, .68, .78], [5.5, .05, .72, 1.18, 1.14], [4, .1, .98, 1.56, 1.42], [2.4, .12, 1.24, 1.72, 1.6], [.6, .12, 1.36, 1.56, 1.6],
    [-1.4, .1, 1.22, 1.16, 1.3], [-3.4, .08, .88, .72, .8], [-5, .06, .52, .44, .36], [-6.2, .04, .27, .25, .16], [-6.9, .02, .12, .12, .1], [-7.1, 0, 0, 0, 0],
  ], Math.round(120 * fine), Math.round(110 * fine));
  const place = skin.getAttribute("position");
  /** How deep a pleat is at a point, from 0 to 1. */
  const pleat = (x: number, y: number, z: number) => smoothstep(x, .2, 1.6) * (1 - smoothstep(x, 6, 6.9)) * smoothstep(-y, .18, .5) * (.5 + .5 * Math.cos(Math.atan2(z, -y + .4) * 26));
  for (let i = 0; i < place.count; i++) { const x = place.getX(i), y = place.getY(i), z = place.getZ(i), k = 1 - pleat(x, y, z) * .05; place.setXYZ(i, x, y * k, z * k); }
  skin.computeVertexNormals();
  dye(skin, (at, { y: up }, out) => {
    const edge = -.34 + .12 * Math.sin(at.x * 1.3) + .07 * Math.sin(at.x * 4.1 + at.z);
    out.copy(BELLY).lerp(GROOVE, pleat(at.x, at.y, at.z) * .9).lerp(FLANK, smoothstep(up, edge - .1, edge + .22)).lerp(BACK, smoothstep(up, .1, .7));
    // The long mouth, and scars of barnacles round the chin
    if (at.x > 3) { const mouth = .1 - smoothstep(-at.x, -5.4, -3.1) * .55; out.lerp(BACK, .9 * (1 - smoothstep(Math.abs(at.y - mouth), .02, .08))); }
    if (at.x > 5.4 && Math.sin(at.y * 17 + at.x * 9) * Math.sin(at.z * 19 + at.x * 5) > .72) out.lerp(BELLY, .7);
  });
  const parts = [skin], plain = (made: THREE.BufferGeometry, color: THREE.Color, under = color) => dye(made, (at, n, out) => out.copy(under).lerp(color, smoothstep(n.y, -.25, .25)));
  parts.push(plain(fin([[-2, .95, 0, -3.5, .7, 0, .3], [-2.5, 1.3, 0, -3.6, .95, 0, .18], [-3.1, 1.55, 0, -3.75, 1.4, 0, .05], [-3.5, 1.6, 0, -3.8, 1.55, 0, .01]], 12, 14), BACK));
  for (const s of [-1, 1]) {
    // Arms a third as long as the whale, with a wavy front edge
    const arm = Array.from({ length: 11 }, (_, i): [number, number, number, number, number, number, number] => {
      const t = i / 10, front = 3.5 - t * 2.1 + (i % 2 ? .1 : -.04) * (1 - t), wide = (1.35 - t * .5) * Math.sqrt(Math.max(.02, 1 - t ** 3.4));
      return [front, -.75 - t * .9, s * (1.15 + t * 4.3), front - wide, -.85 - t * .95, s * (1.1 + t * 4.3), .34 * (1 - t) + .03];
    });
    parts.push(plain(fin(arm, 44, 18), new THREE.Color(0xdfe4e4), BELLY));
    parts.push(plain(fin([[-5.9, .04, s * .02, -7.3, .02, s * .02, .28], [-6.2, .05, s * .7, -7.6, .02, s * .6, .24], [-6.8, .07, s * 1.6, -7.95, .04, s * 1.5, .15], [-7.5, .1, s * 2.4, -8.3, .07, s * 2.3, .08], [-8.3, .12, s * 2.95, -8.5, .1, s * 2.92, .02]], 24, 18), BACK, BELLY));
    parts.push(plain(new THREE.SphereGeometry(.11, 14, 10).translate(3.55, -.42, s * 1.47), new THREE.Color(0x080b0e)));
    for (let i = 0; i < 7; i++) parts.push(plain(new THREE.SphereGeometry(.09, 8, 6).translate(6.45 - i * .42, .42 + i * .05, s * (.3 + i * .07)), FLANK));
  }
  for (let i = 0; i < 6; i++) parts.push(plain(new THREE.SphereGeometry(.1, 8, 6).translate(6.7 - i * .5, .4 + i * .1, 0), FLANK));
  return join(parts);
}

/** When the water begins to boil, when the whale comes out of it, when it falls back, and when all is calm, in seconds. */
const OUT = .9, CRASH = OUT + 2.5, CALM = CRASH + 5;
/** A whale that leaps out of the sea far away when it is called, rolls over in the air and falls on its back. The water lies at `level`. */
export function createWhale(parent: THREE.Object3D, level: number, detailed: boolean, tell: Tell) {
  const root = group(parent, [0, 0, 0]), narrow = innerWidth < innerHeight, size = narrow ? 3.1 : 5.2, long = 14 * size;
  root.userData.moves = true;
  const skin = madeOf(new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .34, clearcoat: detailed ? .8 : 0, clearcoatRoughness: .2 }), "skin", { scatter: 0x4a6a7c });
  const { bend, beat } = bends(skin, "whale"), mesh = new THREE.Mesh(whaleShape(detailed ? 1 : .6), skin), lean = new THREE.Group();
  mesh.scale.setScalar(size);
  mesh.frustumCulled = false;
  lean.rotation.order = "YZX";
  lean.add(mesh);
  const foams = [foam(), foam(), foam()];
  root.add(lean, ...foams);
  const spray = createPuffs(root, detailed ? 190 : 90, { rise: -23, drag: .35, swirl: 1.5, firm: .15, light: 0xffffff, shadow: 0xa9cfdf });
  const DROPS = detailed ? 420 : 200, drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: .1, transparent: true, opacity: .9 }), DROPS);
  drops.frustumCulled = false;
  root.add(drops);
  root.visible = false;
  const any = (from: number, to: number) => from + Math.random() * (to - from), tone = new THREE.Color(1.08, 1.12, 1.15);
  const flying = Array.from({ length: DROPS }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), from: 0, size: 0 })), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), scale = new THREE.Vector3();
  let t = Infinity, way = 1, x = 0, z = 0, shed = 0;
  /** Water thrown up: a wall all round, higher in the middle. */
  function burst(px: number, much: number, wide: number, high: number, drop0: number) {
    for (let i = 0; i < (detailed ? 64 : 30) * much; i++) {
      const a = any(0, 6.283), out = any(.2, 1), up = high * any(.35, 1) * (1.25 - out * .6);
      spray.add({ x: px + Math.cos(a) * wide * .3, y: level + 1, z: z + Math.sin(a) * wide * .2, vx: Math.cos(a) * out * wide, vy: up, vz: Math.sin(a) * out * wide * .6, size: any(.04, .1) * long, grown: 2, wait: any(0, .22), life: any(1.3, 2.6), thick: any(.35, .8), tone });
    }
    for (let i = drop0; i < drop0 + DROPS / 2; i++) {
      const each = flying[i], a = any(0, 6.283), out = any(.3, 1.5);
      each.at.set(px + Math.cos(a) * wide * .3, level, z + Math.sin(a) * wide * .2);
      each.way.set(Math.cos(a) * out * wide, high * any(.5, 1.45), Math.sin(a) * out * wide * .6);
      each.from = t + any(0, .16); each.size = any(.06, 1) ** 3 * long * .016 + .08;
    }
  }
  return {
    call() {
      if (t < CALM) return;
      t = 0; shed = 0;
      way = Math.random() < .5 ? -1 : 1;
      z = any(-250, -215);
      // Beside the board, mostly at the right, where nothing stands before it; on an upright screen behind its glass
      x = narrow ? any(-14, 14) : Math.random() < .8 ? any(92, 104) : -any(84, 96);
      for (const each of flying) each.from = Infinity;
      tell("breach", Math.sign(x) * .5);
    },
    step(passed: number) {
      if (t >= CALM && !spray.count) { root.visible = false; return false; }
      const before = t;
      t += passed;
      root.visible = true;
      const air = t - OUT, px = x + way * long * (.3 * Math.min(1.1, Math.max(0, air) / 2.5) - .15);
      lean.visible = air > -.5 && air < 3.4;
      if (lean.visible) {
        // Thrown up like any stone, only so large that it seems slow
        const y = -.5 * long + .824 * long * air - .242 * long * air * air, over = smoothstep(air, .7, 2.5);
        lean.position.set(px, level + y, z);
        lean.rotation.set(0, way > 0 ? .38 : Math.PI - .38, lerp(1.27, .16, over) - Math.max(0, air - 2.5) * .25);
        mesh.rotation.x = way * smoothstep(air, .25, 2.7) * 2.5;
        bend.value = lerp(-.045, .05, smoothstep(air, .2, 1.8));
        beat.value = Math.sin(air * 4.2) * .35 * (1 - over * .5);
        // Water runs off its body
        shed += passed * (air > 0 && air < 2.2 ? detailed ? 34 : 15 : 0);
        for (; shed >= 1; shed--) { const on = any(-.45, .4) * long, tilt = lean.rotation.z; spray.add({ x: px + Math.cos(tilt) * on * way, y: level + y + Math.sin(tilt) * on, z: z + 6, vx: way * any(-2, 6), vy: any(-4, 6), vz: any(0, 5), size: any(.02, .05) * long, grown: 1.8, wait: 0, life: any(.7, 1.4), thick: any(.25, .5), tone }); }
      }
      const out = x - way * long * .15, down = x + way * long * .2;
      if (before < OUT && t >= OUT) burst(out, .7, long * .2, long * .52, 0);
      if (before < CRASH && t >= CRASH) { burst(down, 1.9, long * .42, long * .86, DROPS / 2); tell("crash", Math.sign(x) * .5); }
      for (const [i, px2, from, wide, lasts] of [[0, out, .1, .1, 3.4], [1, down, CRASH, .24, 4.8], [2, down, CRASH + .35, .16, 4.4]]) {
        const since = t - from, each = foams[i];
        each.visible = since > 0 && since < lasts;
        if (!each.visible) continue;
        each.position.set(px2, level + .6 + i * .05, z);
        each.scale.setScalar(long * (wide + since * .13));
        each.material.uniforms.age.value = since / lasts;
      }
      flying.forEach((each, i) => {
        const since = t - each.from, y = each.at.y + each.way.y * since - 11.5 * since * since, seen = since > 0 && y > level - 1;
        drops.setMatrixAt(i, matrix.compose(at.set(each.at.x + each.way.x * since, y, each.at.z + each.way.z * since), turn, scale.setScalar(seen ? each.size : 0)));
      });
      drops.instanceMatrix.needsUpdate = true;
      spray.step(passed);
      return true;
    },
  };
}
