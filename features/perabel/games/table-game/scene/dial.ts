import * as THREE from "three";
import type { Dial } from "@/features/perabel/games/table-game/things";
import type { DeskTurn } from "@/features/perabel/games/table/desk";
import { family } from "@/features/perabel/games/table/stage/desk-paint";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { finish, put } from "@/features/perabel/games/table/stage/shapes";
import type { Stage } from "@/features/perabel/games/table/stage/stage";
import { sheet } from "@/features/perabel/games/table/stage/textures";

export type DialState = Dial & { turn: DeskTurn };
const HIGH = 0.13, DOTS = 320;

/** How far to turn, at most half a circle, to get from one direction to another. */
export const shortest = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** The direction of the arrow. At 0 it points away from the viewer. */
export const bearing = ({ x, z, to }: Pick<Dial, "x" | "z" | "to">) => to && Math.atan2(x - to[0], z - to[1]);

function paint(c: CanvasRenderingContext2D, { left, time, urgent }: DeskTurn) {
  const s = c.canvas.width, m = s / 2, top = -Math.PI / 2;
  c.fillStyle = "#fdf6e6";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30, long = i % 5 === 0;
    c.strokeStyle = long ? "#3b2412" : "#b7a58c";
    c.lineWidth = s * (long ? 0.016 : 0.007);
    c.beginPath();
    c.moveTo(m + Math.sin(a) * s * 0.485, m - Math.cos(a) * s * 0.485);
    c.lineTo(m + Math.sin(a) * s * (long ? 0.45 : 0.462), m - Math.cos(a) * s * (long ? 0.45 : 0.462));
    c.stroke();
  }
  // The ring runs out around the seconds.
  c.lineWidth = s * 0.07;
  c.strokeStyle = "#eadcc0";
  c.beginPath(); c.arc(m, m, s * 0.395, 0, 7); c.stroke();
  if (left > 0) {
    c.strokeStyle = urgent ? "#d2321c" : "#e08a2e";
    c.beginPath(); c.arc(m, m, s * 0.395, top, top + Math.min(1, left) * 2 * Math.PI); c.stroke();
  }
  c.fillStyle = urgent ? "#b3260f" : "#1f130b";
  c.textAlign = "center"; c.textBaseline = "middle";
  const size = time.length > 4 ? 0.21 : time.length > 2 ? 0.28 : 0.36;
  c.font = `800 ${s * size}px ${family()}`;
  c.fillText(time, m, m + s * 0.015);
}

/** The clock in the middle of the table and the arrow that turns around it. */
export function createDial({ scene, own, reducedMotion, anisotropy, invalidate }: Stage, { size }: Dial) {
  const all = new THREE.Group(), r = size / 2;
  const brass = finish(0xc99a4a, 0.3, { metalness: 0.8 }), dark = finish(0x1d1713, 0.55);
  const { context, texture } = sheet(DOTS, DOTS);
  texture.anisotropy = anisotropy;
  const face = madeOf(new THREE.MeshStandardMaterial({ map: texture, color: 0xd2cec6, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.22, roughness: 0.95 }), "paper", { depth: 0.3 });
  const arrow = new THREE.MeshBasicMaterial({ color: 0xffb52e, toneMapped: false });
  own([brass, dark, face, arrow]);
  put(all, new THREE.CylinderGeometry(r, r * 1.05, HIGH, 64), dark, [0, HIGH / 2, 0]);
  put(all, new THREE.TorusGeometry(r * 0.97, 0.045, 12, 72), brass, [0, HIGH, 0], { x: Math.PI / 2 });
  put(all, new THREE.CircleGeometry(r * 0.95, 64).rotateX(-Math.PI / 2), face, [0, HIGH + 0.008, 0]).castShadow = false;
  const hand = new THREE.Group();
  all.add(hand);
  const head = new THREE.Mesh(undefined, arrow), edge = new THREE.Mesh(undefined, dark);
  head.castShadow = true;
  hand.add(edge, head);
  scene.add(all);
  let shown = "", reached = 0, goal: number | null = null, last = 0;

  /** A broad arrow that begins at the rim. Its edge lies a little lower and further out. */
  function forge(reach: number) {
    const shape = (more: number) => {
      const near = -(r + 0.05 - more), neck = -(reach - 0.36), far = -(reach + more * 1.6), slim = 0.13 + more, wide = 0.34 + more * 1.7;
      const outline = new THREE.Shape([[-slim, near], [-slim, neck + more], [-wide, neck + more], [0, far], [wide, neck + more], [slim, neck + more], [slim, near]].map(([x, z]) => new THREE.Vector2(x, -z)));
      return new THREE.ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2);
    };
    head.geometry.dispose(); edge.geometry.dispose();
    head.geometry = shape(0).translate(0, 0.1, 0);
    edge.geometry = shape(0.05).translate(0, 0.07, 0);
  }
  return {
    root: all,
    update(next?: DialState) {
      all.visible = !!next;
      if (!next) return;
      all.position.set(next.x, next.lift ?? 0, next.z);
      const look = JSON.stringify([next.turn.left, next.turn.time, next.turn.urgent]);
      if (look !== shown) { shown = look; paint(context, next.turn); texture.needsUpdate = true; }
      if (next.reach !== reached) forge(reached = next.reach);
      arrow.color.set(next.tone);
      const before = goal;
      goal = bearing(next);
      hand.visible = goal !== null;
      if (goal !== null && (before === null || reducedMotion)) hand.rotation.y = goal;
      invalidate();
    },
    /** Turns the arrow on and returns whether it still moves. */
    step(now: number) {
      const passed = Math.min(50, now - last);
      last = now;
      if (goal === null) return false;
      const gap = shortest(hand.rotation.y, goal);
      if (Math.abs(gap) < 0.004) { hand.rotation.y = goal; return false; }
      hand.rotation.y += gap * (1 - Math.exp(-passed / 90));
      return true;
    },
  };
}
