import * as THREE from "three";
import { sheet } from "@/features/perabel/games/table/stage/textures";

export type Tally = {
  count: [number, number];
  /** What the last move has changed so far. */
  more: [number, number];
  /** Who has won, once it is told; "draw" marks both. */
  winner: 0 | 1 | "draw" | null;
};
const WIDE = 2048, HIGH = 112, INK = "#15181a", PAPER = "#f6f1e4", GOLD = "#ffcf5c";

/**
 * The count, let into the far rim of the board: how many discs each player has, what the last move has changed, and between them
 * a groove of 64 discs that fills from both sides.
 */
export function createTally(scene: THREE.Object3D, width: number, z: number, anisotropy: number) {
  const { context: c, texture } = sheet(WIDE, HIGH);
  texture.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * HIGH / WIDE).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.position.set(0, 0.006, z);
  mesh.renderOrder = 3;
  mesh.userData.unlit = true;
  scene.add(mesh);
  let drawn = "";
  const middle = HIGH / 2, groove = { from: 500, to: WIDE - 500, high: 54 };
  function round(x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function side(at: 0 | 1, { count, more, winner }: Tally) {
    // The second player's half is the mirror of the first.
    const x = (value: number) => (at ? WIDE - value : value), won = winner === at || winner === "draw";
    if (won) { c.strokeStyle = GOLD; c.lineWidth = 6; round(Math.min(x(6), x(262)), 5, 256, HIGH - 10, 34); c.stroke(); }
    c.beginPath(); c.arc(x(56), middle, 35, 0, 2 * Math.PI);
    c.fillStyle = at ? PAPER : INK; c.fill();
    c.lineWidth = 4; c.strokeStyle = at ? "#8d7f66" : "#a9a294"; c.stroke();
    c.textBaseline = "middle"; c.textAlign = at ? "right" : "left";
    c.fillStyle = won ? GOLD : "#fff3d9"; c.font = "800 96px system-ui, sans-serif";
    c.fillText(String(count[at]), x(110), middle + 5);
    if (!more[at]) return;
    c.font = "800 76px system-ui, sans-serif"; c.fillStyle = more[at] > 0 ? "#9fe59b" : "#ffab8f";
    c.fillText(`${more[at] > 0 ? "+" : "−"}${Math.abs(more[at])}`, x(290), middle + 4);
  }
  return {
    show(tally: Tally) {
      const key = JSON.stringify(tally);
      if (key === drawn) return;
      drawn = key;
      c.clearRect(0, 0, WIDE, HIGH);
      side(0, tally); side(1, tally);
      const long = groove.to - groove.from, top = middle - groove.high / 2, [black, white] = tally.count.map((count) => count / 64 * long);
      c.save();
      round(groove.from, top, long, groove.high, 14); c.clip();
      c.fillStyle = "#2f7d57"; c.fillRect(groove.from, top, long, groove.high);
      c.fillStyle = INK; c.fillRect(groove.from, top, black, groove.high);
      c.fillStyle = PAPER; c.fillRect(groove.to - white, top, white, groove.high);
      c.restore();
      c.lineWidth = 4; c.strokeStyle = "#a9805a"; round(groove.from, top, long, groove.high, 14); c.stroke();
      // Half of the board
      c.fillStyle = GOLD; c.fillRect(WIDE / 2 - 2, top - 10, 4, groove.high + 20);
      texture.needsUpdate = true;
    },
    dispose() { texture.dispose(); },
  };
}
