import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { group, put } from "@/features/perabel/games/table/stage/shapes";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { tile } from "@/features/perabel/solo/blocks/arcade/pictures";

/** What stands over the board before and after a game, or while it counts down. */
export type Cover = { count: number } | { title: string; name: string; lines: string[]; button: string; emblem: boolean };
const CELL = 64, FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

/** The messages of the game as a part of the machine: writing on the glass and a real button to press. */
export function createCover(face: THREE.Object3D, { board }: Layout) {
  const root = group(face, [board.x, board.y, .06]);
  root.visible = false;
  root.userData.moves = true;
  const width = Math.round(board.w * CELL), height = Math.round(board.h * CELL), { context: c, texture } = sheet(width, height);
  texture.anisotropy = 8;
  const glass = put(root, new THREE.PlaneGeometry(board.w, board.h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  glass.castShadow = glass.receiveShadow = false;

  const button = group(root, [0, 0, .3]);
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffbe2e, roughness: .28, clearcoat: 1, emissive: 0xff9a1a, emissiveIntensity: .35 }), cap = put(button, new RoundedBoxGeometry(5.8, 1.6, .7, 4, .3), yellow);
  const foot = put(root, new RoundedBoxGeometry(6.2, 2, .3, 3, .14), new THREE.MeshStandardMaterial({ color: 0x7a3a16, roughness: .5 }));
  const label = sheet(464, 128), writing = put(button, new THREE.PlaneGeometry(5.8, 1.6), new THREE.MeshBasicMaterial({ map: label.texture, transparent: true, depthWrite: false }), [0, 0, .36]);
  writing.castShadow = false;

  const emblem = group(root, [0, 4.2, 1]), gold = new THREE.MeshPhysicalMaterial({ color: 0xffcd32, map: tile(false), roughness: .25, clearcoat: 1, emissive: 0xffb020, emissiveIntensity: .35 });
  const cube = new RoundedBoxGeometry(.97, .97, .97, 3, .09);
  for (const [x, y] of [[-1, -.5], [0, -.5], [1, -.5], [0, .5]]) put(emblem, cube, gold, [x, y, 0]);

  let shown = "", over = false, sunk = 0, down = false;
  function write(text: string, y: number, size: number, weight: number, color: string, glow = "") {
    c.font = `${weight} ${size}px ${FONT}`;
    c.fillStyle = color; c.shadowColor = glow; c.shadowBlur = glow ? size * .4 : 0;
    c.fillText(text, width / 2, y, width - 40);
    c.shadowBlur = 0;
  }
  /** Breaks a sentence between words. */
  function wrap(text: string, size: number) {
    c.font = `500 ${size}px ${FONT}`;
    const rows = [""];
    for (const word of text.split(" ")) {
      const longer = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
      if (c.measureText(longer).width > width - 90 && rows.at(-1)) rows.push(word); else rows[rows.length - 1] = longer;
    }
    return rows;
  }
  return {
    draw(cover: Cover | null) {
      const next = JSON.stringify(cover);
      if (next === shown) return;
      shown = next;
      root.visible = !!cover;
      if (!cover) return;
      c.clearRect(0, 0, width, height);
      c.textAlign = "center"; c.textBaseline = "middle";
      const pressed = "button" in cover;
      button.visible = foot.visible = pressed;
      emblem.visible = pressed && cover.emblem;
      if (!pressed) {
        c.fillStyle = "#050a2466"; c.fillRect(0, 0, width, height);
        c.lineWidth = 26; c.lineJoin = "round"; c.strokeStyle = "#a2481c";
        c.font = `900 400px ${FONT}`; c.strokeText(String(cover.count), width / 2, height / 2 + 12);
        write(String(cover.count), height / 2, 400, 900, "#ffe07a", "#ffb52e");
        texture.needsUpdate = true;
        return;
      }
      const shade = c.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, "#060b2690"); shade.addColorStop(.42, cover.emblem ? "#060b26dd" : "#060b26f2"); shade.addColorStop(.68, cover.emblem ? "#060b26a0" : "#060b26f2"); shade.addColorStop(1, cover.emblem ? "#060b2600" : "#060b2690");
      c.fillStyle = shade; c.fillRect(0, 0, width, height);
      let y = height * (cover.emblem ? .43 : .29);
      if (cover.title) { write(cover.title, y, 88, 850, "#ffffff", "#57d9ff"); y += 96; }
      write(cover.name, y, 58, 800, "#ffffff"); y += 72;
      for (const line of cover.lines) for (const row of wrap(line, 38)) { write(row, y, 38, 550, "#d3e0ff"); y += 54; }
      texture.needsUpdate = true;
      button.position.y = foot.position.y = board.h / 2 - (y + 72) / CELL;
      const l = label.context;
      l.clearRect(0, 0, 464, 128);
      l.font = `850 58px ${FONT}`; l.textBaseline = "middle"; l.fillStyle = "#3a1d0c";
      const long = Math.min(l.measureText(cover.button).width, 330), left = (464 - long - 58) / 2;
      l.beginPath(); l.moveTo(left, 40); l.lineTo(left + 38, 64); l.lineTo(left, 88); l.fill();
      l.fillText(cover.button, left + 58, 68, 330);
      label.texture.needsUpdate = true;
    },
    /** Whether a ray meets the button. */
    meets: (ray: THREE.Raycaster) => root.visible && button.visible && ray.intersectObject(cap).length > 0,
    point(next: boolean, pressed: boolean) { over = next; down = pressed && next; },
    step(passed: number, now: number, still: boolean) {
      if (!root.visible || !button.visible) return false;
      const goal = down ? 1 : over ? -.35 : 0, before = sunk;
      sunk += (goal - sunk) * (1 - Math.exp(-passed / 45));
      button.position.z = .5 - sunk * .3;
      yellow.emissiveIntensity = over ? .6 : .35;
      if (!still) emblem.rotation.set(.25, Math.sin(now / 900) * .55, -.16);
      return Math.abs(sunk - before) > .002;
    },
  };
}
