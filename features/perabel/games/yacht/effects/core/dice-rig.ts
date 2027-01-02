import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Theatre } from "@/features/perabel/games/table-game/theatre";
import { auraFragment, auraVertex, pipsFragment } from "@/features/perabel/games/yacht/effects/shaders/crystal";

export const HALF = 0.53;
/** Places of the eyes on a face that is two wide, and how large they are. They follow `pips` of the score sheet. */
const EYES = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]].map((all, n) => all.map((at) => new THREE.Vector3((0.24 + at % 3 * 0.26) * 2 - 1, (0.24 + Math.floor(at / 3) * 0.26) * 2 - 1, (n === 1 ? 0.17 : 0.115) * 2)));
/** What a show does with one die. Everything is set back before each picture. */
export type Die = {
  n: number;
  /** Where it lies, and how it is turned there. */
  base: THREE.Vector3; lying: THREE.Quaternion;
  off: THREE.Vector3; turn: THREE.Quaternion; size: number;
  tone: THREE.Color; rim: number; /** A band of light on its way over the die, from 0 to 1. */ sweep: number; /** A crystal around it. */ fill: number;
  /** How bright its eyes are, and how many of them are lit, from 0 to 1. */
  pips: number; upto: number;
  /** Where its middle is seen: now once it has been moved, and until then in the picture before. */
  at: THREE.Vector3;
};
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), now = new THREE.Quaternion(), none = new THREE.Quaternion();
/** Turns each number to the top, like the table does. Turned back, it tells where a number is on the die. */
const sides = ([[X, 0], [X, -Math.PI / 2], [Z, Math.PI / 2], [Z, -Math.PI / 2], [X, Math.PI / 2], [X, Math.PI]] as const).map(([axis, angle]) => new THREE.Quaternion().setFromAxisAngle(axis, angle).invert());

/** Light around and on the dice, and their movements. The dice themselves stay those of the table. */
export function createDiceRig({ whole, lies, hold, lay }: Theatre) {
  const box = new RoundedBoxGeometry(HALF * 2.08, HALF * 2.08, HALF * 2.08, 3, HALF * 0.28), plate = new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2);
  const dice = Array.from({ length: 5 }, (_, i) => {
    const look = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const aura = new THREE.ShaderMaterial({ ...look, vertexShader: auraVertex, fragmentShader: auraFragment, uniforms: { tone: { value: new THREE.Color() }, rim: { value: 0 }, sweep: { value: 0 }, fill: { value: 0 }, half_: { value: HALF * 1.04 }, time: { value: 0 } } });
    const eyes = new THREE.ShaderMaterial({ ...look, vertexShader: auraVertex, fragmentShader: pipsFragment, uniforms: { tone: { value: new THREE.Color() }, power: { value: 0 }, upto: { value: 1 }, size: { value: HALF * 0.8 }, pips: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, count: { value: 0 } } });
    const shell = new THREE.Mesh(box, aura), face = new THREE.Mesh(plate, eyes);
    for (const mesh of [shell, face]) { mesh.visible = false; mesh.renderOrder = 6; mesh.userData.unlit = mesh.userData.moves = true; mesh.frustumCulled = false; whole.add(mesh); }
    const die: Die = { n: 1, base: new THREE.Vector3(), lying: new THREE.Quaternion(), off: new THREE.Vector3(), turn: new THREE.Quaternion(), size: 1, tone: new THREE.Color(), rim: 0, sweep: 0, fill: 0, pips: 0, upto: 1, at: new THREE.Vector3() };
    return { id: `die-${i}`, shell, face, aura, eyes, die, held: false };
  });
  const pose = { off: new THREE.Vector3(), turn: new THREE.Quaternion(), size: 1 };
  return {
    dice: dice.map(({ die }) => die),
    numbers(faces: number[]) {
      dice.forEach(({ die, eyes }, i) => {
        die.n = faces[i] ?? 1;
        const spots = EYES[die.n] ?? [];
        spots.forEach((spot, j) => (eyes.uniforms.pips.value as THREE.Vector3[])[j].copy(spot));
        eyes.uniforms.count.value = spots.length;
      });
    },
    /** Everything at rest, where the dice lie now. */
    begin() {
      for (const { id, die } of dice) {
        const here = lies(id);
        if (here) { die.base.copy(here.at); die.lying.copy(here.turn); }
        die.off.set(0, 0, 0); die.turn.identity(); die.size = 1; die.rim = die.sweep = die.fill = die.pips = 0; die.upto = 1;
      }
    },
    /** The dice stay where the show has brought them. */
    settle() {
      for (const one of dice) {
        if (!one.held) continue;
        lay(one.id, { at: one.die.at, turn: now.copy(one.die.turn).multiply(one.die.lying) });
        hold(one.id, null);
        one.held = false;
      }
    },
    end(time: number) {
      for (const one of dice) {
        const { id, die, shell, face, aura, eyes } = one, moved = die.off.lengthSq() > 1e-8 || die.size !== 1 || die.turn.angleTo(none) > 1e-4;
        die.at.copy(die.base).add(die.off);
        // The table copies the pose at once after this.
        if (moved) hold(id, { off: pose.off.copy(die.off).clone(), turn: die.turn, size: die.size });
        else if (one.held) hold(id, null);
        one.held = moved;
        shell.visible = die.rim > 0.003 || die.fill > 0.003 || (die.sweep > 0 && die.sweep < 1);
        now.copy(die.turn).multiply(die.lying);
        if (shell.visible) {
          const u = aura.uniforms;
          shell.position.copy(die.at);
          shell.quaternion.copy(now);
          shell.scale.setScalar(die.size);
          u.tone.value.copy(die.tone); u.rim.value = die.rim; u.sweep.value = die.sweep; u.fill.value = die.fill; u.time.value = time;
        }
        face.visible = die.pips > 0.003;
        if (face.visible) {
          const u = eyes.uniforms;
          face.quaternion.copy(now).multiply(sides[die.n - 1] ?? sides[0]);
          face.position.copy(Y).multiplyScalar(HALF + 0.03).applyQuaternion(face.quaternion).multiplyScalar(die.size).add(die.at);
          face.scale.setScalar(die.size);
          u.tone.value.copy(die.tone); u.power.value = die.pips; u.upto.value = die.upto;
        }
      }
    },
    warm() { for (const { shell, face } of dice) for (const mesh of [shell, face]) { mesh.visible = true; mesh.scale.setScalar(1e-4); } },
    dispose() {
      for (const { id, shell, face, aura, eyes } of dice) { hold(id, null); shell.removeFromParent(); face.removeFromParent(); aura.dispose(); eyes.dispose(); }
      box.dispose(); plate.dispose();
    },
  };
}
export type DiceRig = ReturnType<typeof createDiceRig>;
