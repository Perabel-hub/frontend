import * as THREE from "three";
import { box, group, lathe, put, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { cutting, mix, pose, rest, sweep, SHEATH, whole, type Point, type Pose } from "@/features/perabel/solo/blocks/arcade/kata";
import { windShader, type Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";
import { weld } from "@/features/perabel/games/table/stage/weld";

const HIPS = 11, SHOULDERS = 7.4, BLADE = 13.5, UPPER = 4.9, LOWER = 5, STEPS = 22;
const up = new THREE.Vector3(0, 1, 0);

/** Small plates tied row over row with cord. */
function laced(plate: string, cord: string) {
  const map = picture(256, 256, c => {
    c.fillStyle = plate; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) {
      const shine = c.createLinearGradient(0, y * 64, 0, y * 64 + 64);
      shine.addColorStop(0, "#ffffff4d"); shine.addColorStop(.25, "#ffffff00"); shine.addColorStop(.86, "#00000000"); shine.addColorStop(1, "#000000d9");
      c.fillStyle = shine; c.fillRect(0, y * 64, 256, 64);
      for (let x = 0; x < 8; x++) {
        c.fillStyle = "#0000004d"; c.fillRect(x * 32, y * 64, 2, 64);
        c.fillStyle = cord; c.fillRect(x * 32 + 9, y * 64 + 14, 5, 40); c.fillRect(x * 32 + 19, y * 64 + 14, 5, 40);
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** A samurai in red and black armour who stands behind the board, cuts through rows and sheathes his sword again. */
export function createSamurai(parent: THREE.Object3D, stuff: Stuff, at: Place3, size: number, wind: Wind) {
  const root = group(parent, at);
  root.scale.setScalar(size);
  root.userData.moves = true;
  const red = laced("#a3161c", "#f0c25a"), wide = red.clone();
  red.repeat.set(3, 1.5);
  const cloth = stuff("cloth", 0x232a4d, .92, { side: THREE.DoubleSide }, { depth: 1.3 }), black = stuff("glaze", 0x16141c, .28, { metalness: .25 }), plates = stuff("leather", 0xffffff, .38, { map: red, side: THREE.DoubleSide }, { fine: 1.4, depth: .5 });
  const plate = stuff("leather", 0xffffff, .38, { map: wide, side: THREE.DoubleSide }, { fine: 1.4, depth: .5 }), gold = stuff("metal", 0xe5b04a, .3, { metalness: .85, emissive: 0x4a2c06 }), white = stuff("cloth", 0xf1ead8, .9), skin = stuff("skin", 0xd9a27c, .55, {}, { fine: 2, scatter: 0xff7a4a });
  const steel = stuff("brushed", 0xe9f0f7, .14, { metalness: .9, emissive: 0x54606c }, { depth: .25 }), dark = stuff("leather", 0x20161a, .8), cord = stuff("cloth", 0xc22a2a, .8);

  // Wide pleated trousers down to the feet
  const legs = group(root, [0, 0, 0]), skirt = lathe([[2.5, HIPS + .4], [3, HIPS - 1.6], [4.1, 6.5], [5.1, 3], [5.6, .9], [5.2, .9], [4.4, 3]], 84), fold = skirt.getAttribute("position");
  for (let i = 0; i < fold.count; i++) {
    const [x, y, z] = [fold.getX(i), fold.getY(i), fold.getZ(i)], turn = Math.atan2(z, x), low = 1 - y / HIPS, pleat = 1 + (.5 - Math.abs((turn * 10 / Math.PI) % 1)) * .2 * low;
    // Two legs: pressed together in the middle
    const part = 1 - .3 * low * Math.exp(-((x / 1.3) ** 2));
    fold.setXYZ(i, x * pleat * 1.12, y, z * pleat * .72 * part);
  }
  skirt.computeVertexNormals();
  // The wind from the garden takes hold of the hem, and runs around it in folds.
  put(legs, skirt, patched(stuff("cloth", 0x232a4d, .92, { side: THREE.DoubleSide }, { depth: 1.3 }), "hem in the wind", {
    uniforms: wind.uniforms, vertexHead: windShader,
    move: `{ float low = smoothstep(9.0, 0.5, position.y), around = atan(position.z, position.x), blow = windAt(vec2(0.0, -40.0)); transformed.xz += normalize(position.xz + 1e-4) * low * low * blow * (0.14 * sin(around * 5.0 - time * 3.4) + 0.1 * sin(around * 9.0 + time * 5.2)); transformed.x += low * low * blow * (0.34 + 0.12 * sin(time * 2.1)); transformed.z += low * low * blow * 0.3; }`,
  }));
  for (const side of [-1, 1]) {
    put(legs, new THREE.SphereGeometry(1, 16, 12).scale(1.05, .75, 2), white, [side * 3, .7, 1.8]);
    put(legs, box(2.2, .4, 4.2), dark, [side * 3, .2, 1.8]);
  }
  weld(legs);

  const trunk = group(root, [0, HIPS, 0]), chest = group(trunk, [0, 0, 0]);
  put(chest, lathe([[2.55, -.6], [2.7, .6], [2.8, 2], [3.35, 5], [3.3, 6.6], [2.2, 7.7], [1.1, 8.1]], 40).scale(1.08, 1, .78), plates);
  put(chest, rod(2.95, .9, 2.95, 40).scale(1.05, 1, .82), white, [0, .3, 0]);
  put(chest, tube([[-.9, .4, 2.35], [0, .2, 2.7], [.9, .4, 2.35]], .34), gold);
  for (const x of [-1.9, 1.9]) put(chest, tube([[x, 7.3, -.9], [x * .92, 7.9, .4], [x * .8, 6.6, 2.35]], .36), black);
  put(chest, new THREE.TorusGeometry(1.05, .16, 8, 32), gold, [0, 4.7, 2.62], { x: -.1 });
  for (let i = 0; i < 3; i++) put(chest, new THREE.CircleGeometry(.36, 16), gold, [Math.sin(i * 2.094) * .5, 4.7 + Math.cos(i * 2.094) * .5, 2.66], { x: -.1 });
  // Hanging plates around the hips
  for (let i = 0; i < 8; i++) {
    const turn = (i + .5) / 8 * Math.PI * 2, piece = group(chest, [Math.sin(turn) * 3.05, -.6, Math.cos(turn) * 2.35], turn);
    put(piece, new THREE.PlaneGeometry(2.05, 3.5), plate, [0, -1.7, .35], { x: -.26 });
    put(piece, box(2.05, .16, .12), gold, [0, -3.35, .8]);
  }
  // The sheath hangs at his left side.
  const sheath = group(chest, [rest.grip[0] + SHEATH[0] * .8, rest.grip[1] - HIPS + .5 + SHEATH[1] * .8, rest.grip[2] + SHEATH[2] * .8]);
  sheath.quaternion.setFromUnitVectors(up, new THREE.Vector3(...SHEATH));
  put(sheath, rod(.42, 14.2, .34, 14), black, [0, 7.2, 0]);
  put(sheath, rod(.5, .6, .5, 14), gold, [0, .3, 0]);
  put(sheath, rod(.4, .8, .34, 14), gold, [0, 14.2, 0]);
  put(sheath, tube([[0, 2.4, .4], [.7, 2, .9], [.3, 1.2, 1.4], [-.5, .4, 1.1]], .16), cord);
  weld(chest);

  // Head and helmet with a golden crescent
  const head = group(trunk, [0, 9.4, .2]);
  put(head, rod(.95, 2, .95, 18), dark, [0, -.9, -.1]);
  put(head, new THREE.SphereGeometry(1.5, 24, 18).scale(.94, 1.12, 1), skin, [0, .55, .1]);
  put(head, new THREE.SphereGeometry(1.58, 24, 12, Math.PI * .1, Math.PI * .8, Math.PI * .52, Math.PI * .4).scale(.96, 1.12, 1.03), black, [0, .5, .12]);
  put(head, new THREE.ConeGeometry(.24, .7, 10), black, [0, .4, 1.72], { x: 1.9 });
  for (const side of [-1, 1]) {
    put(head, box(.62, .13, .1), dark, [side * .55, .86, 1.52], { z: side * .24 });
    put(head, box(.4, .1, .1), white, [side * .55, .64, 1.52], { z: side * .12 });
    put(head, tube([[side * .2, .06, 1.72], [side * .7, .08, 1.62], [side * 1.05, -.24, 1.36]], .1), white);
  }
  put(head, new THREE.SphereGeometry(2, 32, 14, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, .92, 1.1), black, [0, 1.05, 0]);
  for (let i = 0; i < 12; i++) put(head, new THREE.TorusGeometry(2.02, .05, 6, 20, Math.PI / 2).scale(1, .92, 1), gold, [0, 1.05, 0], { y: i * Math.PI / 6 });
  put(head, new THREE.SphereGeometry(.3, 14, 10), gold, [0, 2.95, 0]);
  put(head, new THREE.CylinderGeometry(2.1, 2.55, .22, 32, 1, false, -1, 2).translate(0, 0, .45), black, [0, 1.05, 0], { x: .2 });
  for (let i = 0; i < 4; i++) put(head, new THREE.CylinderGeometry(2.05 + i * .32, 2.5 + i * .36, .72, 40, 1, true, Math.PI * .3, Math.PI * 1.4), i % 2 ? plate : black, [0, .85 - i * .55, -.1]);
  const horns = new THREE.Shape(), HORN = 2.5;
  horns.absarc(0, HORN, HORN, -Math.PI * 1.02, Math.PI * .02, false);
  horns.absarc(0, HORN + .72, HORN * .97, 0, -Math.PI, true);
  put(head, new THREE.ExtrudeGeometry(horns, { depth: .12, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 40 }), gold, [0, 1.55, 1.95], { x: -.16 });
  put(head, new THREE.SphereGeometry(.5, 18, 12).scale(1, 1, .4), gold, [0, 1.75, 2.12]);
  for (const side of [-1, 1]) put(head, tube([[side * 1.4, .4, .7], [side * .9, -.9, 1.2], [side * .2, -1.35, 1.35]], .1), cord);
  weld(head);

  /** A part of an arm, drawn upwards from its joint. */
  const limb = (build: (part: THREE.Group) => void) => { const part = group(root, [0, 0, 0]); build(part); weld(part); return part; };
  const arms = [-1, 1].map(side => ({
    side,
    upper: limb(part => {
      put(part, lathe([[1.15, -.4], [1.35, .8], [1.2, 3], [1.05, UPPER], [.4, UPPER + .3]], 20), cloth);
      // The large plate that covers the shoulder
      const cover = new THREE.CylinderGeometry(2, 2.15, 4.3, 20, 1, true, side > 0 ? -.15 : -1.75, 1.9);
      put(part, cover, plate, [side * -.35, 1.7, 0]);
    }),
    lower: limb(part => {
      put(part, lathe([[1, -.1], [.95, 1], [.62, 3.6], [.5, LOWER]], 18), cloth);
      put(part, lathe([[.98, 1.2], [.76, 3.6], [.66, 4.5]], 18), black);
      for (const y of [1.3, 2.9, 4.4]) put(part, new THREE.TorusGeometry(.98 - y * .07, .09, 6, 20), gold, [0, y, 0], { x: Math.PI / 2 });
      put(part, new THREE.SphereGeometry(.72, 16, 12).scale(1, 1.05, .85), dark, [0, LOWER + .1, 0]);
    }),
  }));

  // The sword, drawn upwards from the guard
  const sword = group(root, [0, 0, 0]), edge = new THREE.Shape([[-.3, 0], [.26, 0], [.26, BLADE - .9], [-.14, BLADE]].map(([x, y]) => new THREE.Vector2(x, y))), bent = new THREE.ExtrudeGeometry(edge, { depth: .06, bevelSize: .06, bevelThickness: .07, bevelSegments: 1, steps: 1 });
  put(sword, bent, steel, [0, .1, -.03]);
  put(sword, rod(.72, .16, .72, 24), gold);
  put(sword, rod(.3, 3.6, .26, 12), dark, [0, -1.9, 0]);
  for (let i = 0; i < 6; i++) put(sword, new THREE.TorusGeometry(.3, .06, 5, 14), white, [0, -.6 - i * .52, 0], { x: Math.PI / 2 + (i % 2 ? .5 : -.5) });
  weld(sword);
  root.traverse(object => { object.castShadow = object.receiveShadow = true; });

  // The light the blade leaves behind it
  const trail = new THREE.BufferGeometry(), spots = new Float32Array((STEPS + 1) * 6), glow = new Float32Array((STEPS + 1) * 6), faces: number[] = [];
  for (let i = 0; i < STEPS; i++) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  trail.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  trail.setAttribute("color", new THREE.BufferAttribute(glow, 3));
  trail.setIndex(faces);
  const ribbon = new THREE.Mesh(trail, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ribbon.frustumCulled = false;
  ribbon.visible = false;
  ribbon.renderOrder = 3;
  root.add(ribbon);

  const a = new THREE.Vector3(), b = new THREE.Vector3(), way = new THREE.Vector3(), aside = new THREE.Vector3(), joint = new THREE.Vector3(), turned = new THREE.Euler();
  function reach({ side, upper, lower }: (typeof arms)[number], [x, y, z]: Point) {
    a.set(side * 3.5, SHOULDERS, .1).applyEuler(turned).add(trunk.position);
    b.set(x, y, z);
    way.subVectors(b, a);
    const far = Math.min(way.length(), UPPER + LOWER - .02), along = (UPPER * UPPER - LOWER * LOWER + far * far) / (2 * far), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
    way.normalize();
    // Elbows point down and out.
    aside.set(side * .8, -1, -.25);
    aside.addScaledVector(way, -aside.dot(way)).normalize();
    joint.copy(a).addScaledVector(way, along).addScaledVector(aside, off);
    upper.position.copy(a);
    upper.quaternion.setFromUnitVectors(up, b.subVectors(joint, a).normalize());
    b.copy(a).addScaledVector(way, far);
    lower.position.copy(joint);
    lower.quaternion.setFromUnitVectors(up, b.sub(joint).normalize());
  }
  function stand({ grip, blade, sink, lean, turn }: Pose) {
    legs.scale.set(1 + sink * .055, (HIPS - sink) / HIPS, 1 + sink * .09);
    trunk.position.set(0, HIPS - sink, lean * 1.5);
    turned.set(lean, turn, 0, "YXZ");
    trunk.rotation.copy(turned);
    // He keeps his eyes on the board.
    head.rotation.set(-lean * .7, -turn * .8, 0);
    const away = (much: number): Point => [grip[0] - blade[0] * much, grip[1] - blade[1] * much, grip[2] - blade[2] * much];
    sword.position.set(...grip);
    sword.quaternion.setFromUnitVectors(up, way.set(...blade));
    reach(arms[0], away(.9));
    const held = drawn ? away(2.7) : [rest.grip[0] + 1.2, rest.grip[1] - .6 - sink * .5, rest.grip[2] - 1.2] as const;
    reach(arms[1], held);
  }
  let heights: number[] = [], now = Infinity, drawn = false, from: Pose = rest, current: Pose = rest;
  stand(rest);
  return {
    /** He cuts through rows at these heights of the world. */
    cut(rows: readonly number[]) {
      from = current;
      heights = rows.map(y => (y - at[1]) / size);
      now = 0;
    },
    /** Moves on by some milliseconds. Returns whether he still moves. */
    step(passed: number, breath: number) {
      const busy = now < whole(heights.length) + 40;
      if (busy) now += passed;
      const goal = busy ? pose(heights, now) : rest;
      drawn = busy && now < whole(heights.length) - 260;
      // A cut that begins before the last one has ended starts from where he is.
      current = busy && now < 20 ? mix(from, goal, now / 20) : goal;
      stand(busy ? current : { ...rest, sink: rest.sink + Math.sin(breath * 1.5) * .09, lean: rest.lean + Math.sin(breath * 1.5 + .6) * .008 });
      const under = busy ? cutting(heights.length, now) : null;
      ribbon.visible = !!under;
      if (under) {
        for (let i = 0; i <= STEPS; i++) {
          const late = i / STEPS, { grip, blade } = sweep(under.cut, heights[under.cut], under.t - (1 - late) * .55), strong = late ** 4 * Math.min(1, under.t * 4);
          for (const [end, far] of [[0, 2.5], [1, BLADE]]) {
            for (let axis = 0; axis < 3; axis++) spots[(i * 2 + end) * 3 + axis] = grip[axis] + blade[axis] * far;
            glow.set(end ? [strong * 1.1, strong, strong * .9] : [0, 0, 0], (i * 2 + end) * 3);
          }
        }
        trail.attributes.position.needsUpdate = trail.attributes.color.needsUpdate = true;
      }
      return busy;
    },
  };
}
