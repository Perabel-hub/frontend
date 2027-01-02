import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { seatAt, SEATS, type Neon } from "@/features/perabel/solo/blocks/arcade/hall/neon";
import { profile } from "@/features/perabel/solo/blocks/arcade/hall/profile";
import { NEON, panelArt } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Outline = [z: number, y: number][];
/** A kind of machine: its side from the foot at the back all the way round, how wide it is, and where on the outline the screen and the sign lie. */
type Kind = { name: string; outline: Outline; wide: number; glass: [low: [number, number], high: [number, number]]; sign: { y: number; z: number; h: number }; desk: { y: number; z: number; lean: number }; play: "stick" | "wheel" | "two" };
const arc = (z: number, y: number, r: number, from: number, to: number, steps = 7): Outline => Array.from({ length: steps }, (_, i) => { const a = from + (to - from) * i / (steps - 1); return [z + Math.cos(a) * r, y + Math.sin(a) * r]; });
const KINDS: Kind[] = [
  { name: "STAR RAID", wide: 21, outline: [[-13, 0], [7, 0], [7, 20], [15, 25], [15, 27.4], [5, 30.6], [0, 51], [10, 57], [11, 66], [8, 69], [-13, 69]], glass: [[5, 30.6], [0, 51]], sign: { y: 61.4, z: 10.7, h: 7.6 }, desk: { y: 28.9, z: 10.4, lean: .31 }, play: "stick" },
  { name: "TURBO RUN", wide: 23, outline: [[-13, 0], [11, 0], [11, 18], [13, 22], [13, 25], [4, 29], [1, 49], [4, 52], ...arc(-2, 54, 8, 0, Math.PI / 2), [-13, 62]], glass: [[4, 29], [1, 49]], sign: { y: 55.8, z: 5.9, h: 5.6 }, desk: { y: 27.2, z: 8.8, lean: .42 }, play: "wheel" },
  { name: "DOT MAZE", wide: 21, outline: [[-13, 0], [8, 0], [8, 23], [14, 26], [14, 28], [5, 31], [1, 52], [7, 55], [7, 63], [-13, 63]], glass: [[5, 31], [1, 52]], sign: { y: 59, z: 7.1, h: 7 }, desk: { y: 29.3, z: 10.2, lean: .3 }, play: "two" },
  { name: "HOP HERO", wide: 21, outline: [[-13, 0], [6, 0], ...arc(6, 12, 3, -Math.PI / 2, Math.PI / 2).map(([z, y]): [number, number] => [z, y]), [7, 22], ...arc(12, 26, 2.6, -Math.PI / 2, Math.PI / 2, 5), [5, 31], [1, 52], ...arc(1, 59.5, 7.5, -Math.PI / 2, Math.PI / 2, 9), [-13, 67]], glass: [[5, 31], [1, 52]], sign: { y: 59.5, z: 8.7, h: 6.4 }, desk: { y: 29.3, z: 9.6, lean: .32 }, play: "stick" },
];
const hex = (at: number) => Number(NEON[at % NEON.length].replace("#", "0x"));

/** The other machines of the hall. Four kinds with sides, signs and controls of their own; their sticks are loose and can be shaken. */
export function createMachines(hall: THREE.Group, stuff: Stuff, neon: Neon, screens: THREE.Texture, detailed: boolean, low: THREE.Material, without: readonly number[]) {
  const random = seeded(12), chrome = stuff("brushed", 0xa6aec4, .3, { metalness: detailed ? .8 : 0 }), door = stuff("brushed", 0x6a7086, .4, { metalness: detailed ? .7 : 0 }), ball = stuff("glaze", 0xff3d4f, .12), seat = stuff("leather", 0x8d2255, .45, {}, { depth: 1.4 }), worn = stuff("metal", 0x8a8fa6, .5, { metalness: detailed ? .6 : 0 });
  const inside = [0x14122b, 0x1a1030, 0x101a30, 0x24102a].map(color => stuff("plastic", color, .5, {}, { fine: .8 })), black = stuff("plastic", 0x08070f, .35);
  const trims = NEON.map((_, at) => neon.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex(at)).multiplyScalar(1.7) }), 1.7)), buttons = [2, 0, 4, 1].map(at => neon.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex(at)).multiplyScalar(1.1) }), 1.1));
  const coin = neon.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a3a).multiplyScalar(.95) }), .9), ready = neon.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7dffb0).multiplyScalar(1.4) }), 1.4);
  const art = [31, 57, 73, 12].map(seed => { const map = panelArt(256, 256, seed); map.repeat.set(.03, .03); map.wrapS = map.wrapT = THREE.RepeatWrapping; return stuff("plain", 0xffffff, .5, { map }, { fine: .4 }); });
  const show = new THREE.MeshBasicMaterial({ map: screens });
  show.color.setScalar(1.25);
  const pictures = neon.screen(show);
  const shapes = KINDS.map((kind, at) => {
    const names = new THREE.MeshBasicMaterial({ map: picture(512, 180, c => {
      const back = c.createLinearGradient(0, 0, 512, 180);
      back.addColorStop(0, NEON[at]); back.addColorStop(1, "#2a0f5e"); c.fillStyle = back; c.fillRect(0, 0, 512, 180);
      for (let i = 0; i < 9; i++) { c.fillStyle = "#ffffff14"; c.beginPath(); c.moveTo(i * 70 - 40, 180); c.lineTo(i * 70 + 10, 180); c.lineTo(i * 70 + 90, 0); c.lineTo(i * 70 + 40, 0); c.fill(); }
      c.font = "italic 900 84px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 16; c.lineJoin = "round"; c.strokeStyle = "#16062f"; c.strokeText(kind.name, 256, 94, 470); c.fillStyle = "#fff6c9"; c.fillText(kind.name, 256, 94, 470);
    }) });
    names.color.setScalar(1.35);
    // The glass of a picture tube stands out in the middle.
    const [[z0, y0], [z1, y1]] = kind.glass, high = Math.hypot(z1 - z0, y1 - y0) - 3.2, wide = kind.wide - 3.2, glass = new THREE.PlaneGeometry(wide, high, 10, 10), p = glass.getAttribute("position"), uv = glass.getAttribute("uv");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / wide * 2, y = p.getY(i) / high * 2; p.setZ(i, .62 * (1 - x * x * .5 - y * y * .5)); uv.setXY(i, (uv.getX(i) * .998 + .001 + at % 2) / 2, (uv.getY(i) * .998 + .001 + (at < 2 ? 1 : 0)) / 2); }
    return { ...kind, rim: kind.glass[1], names: neon.own(names, 1.2), body: profile(kind.outline, kind.wide), flank: profile(kind.outline.map(([z, y]): [number, number] => [z * 1.03 + .2, y + (y > 40 ? .7 : 0)]), 1.1), glass, lean: Math.atan2(z1 - z0, y1 - y0), high, middle: [(z0 + z1) / 2, (y0 + y1) / 2] as const };
  });
  const hands: { at: THREE.Matrix4; seat: number }[] = [], spot = new THREE.Object3D();
  function machine(index: number) {
    const kind = shapes[index % 4], tone = (index * 2 + 1) % 5, place = seatAt(index), made = group(hall, [place.x, 0, place.z], place.turn), { wide } = kind, half = wide / 2, trim = trims[tone];
    shade(made, 0, .15, 0, 40, 46, .85);
    put(made, kind.body, inside[index % 4]);
    for (const side of [-1, 1]) {
      put(made, kind.flank, art[index % 4], [side * (half + .5), 0, 0]);
      // A tube of light follows the front edge, in short straight pieces held by clips.
      const edge = kind.outline.slice(1, -1);
      for (let i = 1; i < edge.length; i++) {
        const [z, y] = edge[i - 1], [z2, y2] = edge[i], long = Math.hypot(z2 - z, y2 - y);
        if (long < .8 || index % 3 === 1 && y > 20 && y2 < 54) continue;
        put(made, box(.42, long, .42), trim, [side * (half + .9), (y + y2) / 2, (z + z2) / 2 + .35], { x: Math.atan2(z2 - z, y2 - y) });
      }
      for (const y of [3, 12]) put(made, box(1.3, .5, .9), worn, [side * (half + .7), y, kind.outline[1][0] + .1]);
      // Screws in the side
      for (const [z, y] of [[-10, 4], [-10, 34], [-10, 58], [3, 4]]) put(made, rod(.35, .2, .3, 10).rotateZ(Math.PI / 2), worn, [side * (half + 1.1), y, z]);
    }
    const [z, y] = kind.middle, face = group(made, [0, y, z]);
    face.rotation.x = kind.lean;
    put(face, kind.glass, pictures, [0, 0, .15]);
    for (const side of [-1, 1]) { put(face, box(1.5, kind.high + 3, 1.3), black, [side * (half - .75), 0, .3]); put(face, box(wide, 1.5, 1.3), black, [0, side * (kind.high / 2 + .7), .3]); }
    put(made, new THREE.PlaneGeometry(wide - .8, kind.sign.h), kind.names, [0, kind.sign.y, kind.sign.z + .15], { x: kind.name === "HOP HERO" ? 0 : .04 });
    for (const side of [-1, 1]) put(made, box(wide, .5, .7), chrome, [0, kind.sign.y + side * (kind.sign.h / 2 + .2), kind.sign.z]);
    const desk = group(made, [0, kind.desk.y, kind.desk.z]);
    desk.rotation.x = kind.desk.lean;
    const knob = (x: number, z: number, tone: number, r = .78) => { put(desk, rod(r, .7, r * .9, 26), buttons[tone % 4], [x, .45, z]); put(desk, new THREE.TorusGeometry(r + .16, .17, 8, 28).rotateX(Math.PI / 2), low, [x, .16, z]); };
    desk.updateWorldMatrix(true, false);
    const stick = (x: number) => { put(desk, rod(1.3, .3, .9, 24), low, [x, .2, 0]); spot.position.set(x, .2, 0); spot.rotation.set(0, 0, 0); spot.updateMatrix(); hands.push({ at: desk.matrixWorld.clone().multiply(spot.matrix), seat: index }); };
    if (kind.play === "wheel") {
      const wheel = group(desk, [0, 1.6, .4]);
      wheel.rotation.x = .95;
      put(wheel, new THREE.TorusGeometry(3.3, .42, 14, 44), black); put(wheel, new THREE.CylinderGeometry(.95, 1.1, .7, 26).rotateX(Math.PI / 2), chrome);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 - Math.PI / 2; put(wheel, box(2.6, .55, .3), chrome, [Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0], { z: a }); }
      for (const x of [-7.4, 7.4]) knob(x, .2, x > 0 ? 1 : 3, .95);
      put(desk, rod(.3, 2.2), chrome, [9, 1, 1.4]); put(desk, new THREE.SphereGeometry(.7, 18, 12), low, [9, 2.3, 1.4]);
    } else if (kind.play === "two") { stick(-7.2); stick(3.2); for (const x of [-4.4, 6]) for (let k = 0; k < 3; k++) knob(x + k * 1.9, k === 1 ? -.9 : .1, k + Number(x > 0)); }
    else { stick(-6); for (let k = 0; k < 6; k++) knob(1 + k % 3 * 2.8, k < 3 ? -1.3 : 1.4, k % 3); }
    knob(8.6, 2, 0, .42);
    // Coin doors with a frame, a slot and a lit button, a lock and a small lamp that shows that it is on
    const front = Math.max(...kind.outline.filter(([, y]) => y < 18).map(([z]) => z));
    for (const x of [-3, 3]) { put(made, slab(4.6, 6.6, .5, .4, .12).rotateX(Math.PI / 2), door, [x, 12, front + .3]); put(made, slab(2.2, 2.6, .4, .3, .1).rotateX(Math.PI / 2), coin, [x, 13, front + .7]); put(made, box(.3, 1.6, .2), low, [x, 13, front + .85]); put(made, slab(2.4, 1.5, .3, .2, .08).rotateX(Math.PI / 2), low, [x, 10.2, front + .7]); }
    put(made, rod(.45, .3, .45, 16).rotateX(Math.PI / 2), chrome, [0, 12.6, front + .2]); put(made, new THREE.SphereGeometry(.28, 12, 8), ready, [0, 15.6, front + .15]);
    put(made, box(wide - 1, 2.4, .5), worn, [0, 1.3, front + .1]);
    for (let k = 0; k < 7; k++) put(made, box(15 - Math.abs(k - 3) * 1.2, .28, .3), low, [0, kind.rim[1] + .9 + k * .36, kind.rim[0] + .8 + k * .3]);
    if (detailed && random() > .3) {
      const stool = group(made, [0, 0, 25 + random() * 2], random());
      shade(stool, 0, .16, 0, 15, 15, .7);
      put(stool, rod(4.6, 2, 4.6), seat, [0, 18, 0]); put(stool, rod(4.8, .5, 4.8), chrome, [0, 16.8, 0]); put(stool, rod(.7, 17), chrome, [0, 8.5, 0]); put(stool, rod(4.4, .8, 3.6), chrome, [0, .4, 0]); put(stool, new THREE.TorusGeometry(2.9, .25, 8, 30).rotateX(Math.PI / 2), chrome, [0, 6, 0]);
    }
    // Its cable runs to the wall.
    put(made, tube([[half - 3, 8, -13], [half - 2, 1, -14], [half + 2, .4, -14.5], [half + 4.5, .4, -13]], .28), black);
  }
  for (let i = 0; i < SEATS; i++) if (!without.includes(i)) machine(i);

  const rods = new THREE.InstancedMesh(rod(.3, 3.2).translate(0, 1.6, 0), chrome, hands.length), balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16).translate(0, 3.5, 0), ball, hands.length);
  for (const mesh of [rods, balls]) { mesh.userData.moves = true; hall.add(mesh); }
  hall.updateWorldMatrix(true, false);
  const home = hall.matrixWorld.clone().invert(), lean = new THREE.Matrix4(), made = new THREE.Matrix4(), turn = new THREE.Euler();
  for (const hand of hands) hand.at.premultiply(home);
  const at = new Float32Array(hands.length * 2), pace = new Float32Array(hands.length * 2), late = new Float32Array(hands.length).fill(-1);
  let force = 0, dance = 0, clock = 0, moving = true;
  function lay() {
    hands.forEach((hand, i) => { made.multiplyMatrices(hand.at, lean.makeRotationFromEuler(turn.set(at[i * 2], 0, at[i * 2 + 1]))); rods.setMatrixAt(i, made); balls.setMatrixAt(i, made); });
    rods.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = true;
  }
  lay();
  return {
    /** All sticks tremble, later the further away they are. */
    shake(much: number) { force = much; hands.forEach(({ seat }, i) => { const { x, z } = seatAt(seat); late[i] = Math.hypot(x, z) / 520; }); moving = true; },
    /** They play by themselves for so many seconds. */
    play(seconds: number) { dance = Math.max(dance, seconds); moving = true; },
    step(seconds: number) {
      if (!moving) return false;
      moving = dance > 0;
      clock += seconds;
      dance = Math.max(0, dance - seconds);
      for (let i = 0; i < hands.length; i++) {
        if (late[i] >= 0) { late[i] -= seconds; moving = true; if (late[i] < 0) { pace[i * 2] += force * (i % 2 ? 3.4 : -3.4); pace[i * 2 + 1] += force * (i % 3 - 1) * 2.6; } }
        for (const axis of [0, 1]) {
          const k = i * 2 + axis, goal = dance > 0 ? .34 * Math.min(1, dance * 2) * Math.sign(Math.sin(clock * 11.5 + i * 1.9 + axis * 1.6)) * Number((Math.floor(clock * 3.66) + i) % 2 === axis) : 0;
          for (let left = Math.min(.05, seconds); left > 1e-5; left -= 1 / 120) { const t = Math.min(left, 1 / 120); pace[k] += ((goal - at[k]) * 900 - pace[k] * 17) * t; at[k] += pace[k] * t; }
          at[k] = Math.max(-.4, Math.min(.4, at[k]));
          if (Math.abs(at[k]) > 1e-3 || Math.abs(pace[k]) > .01) moving = true; else at[k] = pace[k] = 0;
        }
      }
      lay();
      return true;
    },
  };
}
