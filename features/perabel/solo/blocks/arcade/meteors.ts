import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { dye, lump } from "@/features/perabel/solo/blocks/arcade/models";

/** A rock that was torn out of something larger: lumpy and full of old craters, with a few flat faces where pieces broke off not long ago. Those are rough, paler, and show what the rock is made of. */
export function meteor(fine: number, seed: number) {
  const random = seeded(seed), way = new THREE.Vector3(), to = () => new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize();
  const cuts = Array.from({ length: 3 + Math.floor(random() * 4) }, () => ({ to: to(), deep: .56 + random() * .3 })), holes = Array.from({ length: 10 }, () => ({ at: to(), wide: .12 + random() ** 2 * .42 })), long = new THREE.Vector3(1 + random() * .7, .7 + random() * .25, .8 + random() * .4);
  const broken: number[] = [], made = lump(1, fine), place = made.getAttribute("position"), veins = to().multiplyScalar(5 + random() * 4);
  for (let i = 0; i < place.count; i++) {
    way.fromBufferAttribute(place, i).normalize();
    const { x, y, z } = way;
    let r = 1 + .2 * Math.sin(x * 2.9 + seed) * Math.sin(y * 3.4 + seed * 2) + .13 * Math.sin(z * 5.1 + seed) * Math.sin(x * 4.3 + y * 3) + .05 * Math.sin(x * 11 + seed) * Math.sin(y * 9 + z * 8);
    for (const { at, wide } of holes) { const far = way.distanceTo(at) / wide; if (far < 1.5) r += wide * (far < 1 ? -.27 * (1 - far ** 3) + .075 : .075 * (1 - (far - 1) * 2)); }
    // A break is a plane, a little wavy and with steps in it.
    let fresh = 0;
    for (const cut of cuts) {
      const along = way.dot(cut.to);
      if (along < .15) continue;
      const rough = .018 * Math.sin(x * 23 + seed) * Math.sin(y * 19 + z * 21) + .022 * Math.round(Math.sin(x * 6 + z * 5 + seed) * 1.5) / 1.5, limit = (cut.deep + rough) / along;
      if (limit < r) { r = limit; fresh = 1; }
    }
    broken[i] = fresh;
    place.setXYZ(i, x * r * long.x, y * r * long.y, z * r * long.z);
  }
  made.computeVertexNormals();
  let i = 0;
  return dye(made, ({ x, y, z }, facing, out) => {
    const fresh = broken[i++], grain = .5 + .5 * Math.sin(x * 17 + seed) * Math.sin(y * 21) * Math.sin(z * 19), vein = Math.abs(Math.sin(x * veins.x + y * veins.y + z * veins.z + Math.sin(y * 9) * .6)) < .09 ? 1 : 0;
    // Burnt and dusty outside; inside grey with rust, and bright threads of metal
    const shade = fresh ? 1.25 + grain * .35 : .62 + grain * .3 + Math.max(0, facing.y) * .12;
    out.setRGB(shade * (1 + (fresh ? .1 : .03)), shade * (.97 - (fresh ? 0 : .03)), shade * (.93 - fresh * .05));
    if (vein) out.lerp(new THREE.Color(fresh ? 2.1 : 1.1, fresh ? 1.75 : .8, fresh ? 1.2 : .55), fresh ? .75 : .4);
  });
}

type Rock = { at: THREE.Vector3; size: number; axis: THREE.Vector3; pace: number; start: number; drift: number };
/** Rocks around the machine, of several forms: each turns round an axis of its own, large ones slowly and splinters fast. */
export function createMeteors(space: THREE.Object3D, stone: THREE.Material, detailed: boolean) {
  const random = seeded(1913), sorts = detailed ? 9 : 5, near: Rock[][] = Array.from({ length: sorts }, () => []), way = () => new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize();
  const add = (at: THREE.Vector3, size: number) => near[Math.floor(random() * sorts)].push({ at, size, axis: way(), pace: (random() < .5 ? -1 : 1) * (.05 + random() * .3) / Math.sqrt(size), start: random() * 6.283, drift: .3 + random() * .9 });
  // A few stand close to the machine, some beside it, and crowds of them on both sides
  for (let i = 0; i < 4; i++) add(new THREE.Vector3((i % 2 ? 1 : -1) * (28 + i * 5), [-9, 17, -13, 6][i], -14 - i * 4), 1.5 + random() * 1.5);
  for (let i = 0; i < 16; i++) add(new THREE.Vector3((i % 2 ? 1 : -1) * (32 + random() * 90), (random() - .3) * 80, -50 - random() * 120), .5 + random() ** 2 * 3.8);
  for (let i = 0; i < (detailed ? 96 : 54); i++) add(new THREE.Vector3((i % 2 ? 1 : -1) * (72 + random() * 130), (random() - .45) * 110, -110 + random() * 130), .4 + random() ** 3.2 * 8.5);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3();
  const meshes = near.map((rocks, n) => {
    const mesh = new THREE.InstancedMesh(meteor(detailed ? 20 : 9, n * 7 + 3), stone, rocks.length);
    mesh.frustumCulled = false;
    mesh.userData.moves = true;
    space.add(mesh);
    return { mesh, rocks };
  });
  // A belt that crosses the sky and turns slowly
  const ring = new THREE.Group(), many = detailed ? 560 : 240, tilt = new THREE.Euler();
  for (let n = 0; n < 4; n++) {
    const belt = new THREE.InstancedMesh(meteor(detailed ? 5 : 3, n * 11 + 90), stone, many / 4);
    for (let i = 0; i < belt.count; i++) { const a = random() * 6.283, r = 250 + random() ** 1.4 * 110, big = .5 + random() ** 4 * 6.5; belt.setMatrixAt(i, matrix.compose(at.set(Math.cos(a) * r, (random() - .5) * (10 + random() * 26), Math.sin(a) * r), turn.setFromEuler(tilt.set(random() * 6, random() * 6, random() * 6)), size.setScalar(big))); }
    belt.frustumCulled = false;
    ring.add(belt);
  }
  ring.position.set(0, 24, -60);
  ring.rotation.set(.13, 0, -.2);
  ring.userData.moves = true;
  space.add(ring);
  const step = (seconds: number) => {
    ring.children.forEach((belt, i) => { belt.rotation.y = seconds * (.005 + i * .0012); });
    for (const { mesh, rocks } of meshes) {
      rocks.forEach((rock, i) => mesh.setMatrixAt(i, matrix.compose(at.copy(rock.at).setY(rock.at.y + Math.sin(seconds * .11 * rock.drift + rock.start) * rock.drift * 1.5), turn.setFromAxisAngle(rock.axis, rock.start + seconds * rock.pace), size.setScalar(rock.size))));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  step(0);
  return { step };
}
