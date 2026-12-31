import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clear } from "@/features/perabel/games/table/stage/surroundings";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";

export type Sign = "play" | "classic" | "sprint" | "marathon" | "rising";
/** What the screen of the machine offers before a game, after it, and while it rests. */
export type Menu = {
  title: string;
  /** The mode that was played, and a line of praise. */
  label: string;
  praise: string;
  stats: [name: string, value: string][];
  items: { sign: Sign; name: string; note: string; tone: string }[];
  /** The item that is chosen now, or -1. */
  active: number;
};
const signs: Record<Sign, string> = {
  play: "M7 3l14 9-14 9z", classic: "M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8", sprint: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
  marathon: "M10 2h4M12 14l3-3M20 14a8 8 0 1 1-16 0a8 8 0 1 1 16 0", rising: "M17 11l-5-5-5 5M17 18l-5-5-5 5",
};
const FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', WIDE = 9.1, GAP = .32, FRONT = .34, THICK = .62;
/** How the plates are made: rounded and soft, or sharp and hard. */
const plates: { [look in Skin["blocks"]]: { round: number; look: THREE.MeshPhysicalMaterialParameters } } = {
  plastic: { round: .22, look: { roughness: .28, clearcoat: 1 } }, jelly: { round: .3, look: { roughness: .1, clearcoat: 1, clearcoatRoughness: .05 } }, lacquer: { round: .1, look: { roughness: .36, clearcoat: 1, clearcoatRoughness: .08 } },
  crystal: { round: .08, look: { roughness: .14, metalness: .3, clearcoat: 1 } }, pixel: { round: .03, look: { roughness: .7 } }, mallow: { round: .3, look: { roughness: .85, sheen: 1, sheenRoughness: .5 } },
  pearl: { round: .3, look: { roughness: .16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5 } }, ice: { round: .16, look: { roughness: .1, clearcoat: 1 } },
};

/** The choice of modes on the screen of the machine: raised plates in front of the board that can be pressed. */
export function createMenu(face: THREE.Object3D, { board }: Layout, skin: Skin) {
  const root = group(face, [board.x, board.y, 0]), { round, look } = plates[skin.blocks], dots = skin.blocks === "pixel", ink = skin.pane.ink;
  root.visible = false;
  root.userData.moves = true;
  // The blocks behind it step back.
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(board.w, board.h), new THREE.MeshBasicMaterial({ color: skin.well[2], transparent: true, opacity: 0, depthWrite: false }));
  dim.position.z = -.2;
  dim.renderOrder = 2;
  root.add(dim);
  type Plate = { body: THREE.Group; slab: THREE.MeshPhysicalMaterial; y: number; h: number; at: number; lift: number };
  let shown: Menu | null = null, drawn = "", plates3: Plate[] = [], head: THREE.Mesh | null = null, open = 0, pressed = -1;
  /** On the little console letters are made of coarse dots, as on its screen. */
  const page = (w: number, h: number) => {
    const fine = dots ? 34 : 104, made = sheet(Math.round(w * fine), Math.round(h * fine));
    if (dots) { made.texture.magFilter = THREE.NearestFilter; made.texture.generateMipmaps = false; made.texture.minFilter = THREE.LinearFilter; }
    else made.texture.anisotropy = 8;
    made.context.scale(fine, fine);
    made.context.textBaseline = "middle";
    return made;
  };
  const label = (parent: THREE.Object3D, texture: THREE.Texture, w: number, h: number, z: number) => {
    const made = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    made.position.z = z;
    made.renderOrder = 3;
    parent.add(made);
    return made;
  };
  function build(menu: Menu) {
    for (const { body } of plates3) { root.remove(body); clear(body); }
    if (head) { root.remove(head); clear(head); }
    const lines = (menu.label ? .95 : 0) + 1.75 + (menu.praise ? .85 : 0) + (menu.stats.length ? 1.9 : 0), many = menu.items.length;
    const h = Math.min(2.75, (board.h - 1.3 - lines) / many - GAP), all = lines + many * (h + GAP), top = Math.min(board.h / 2 - .55, all / 2 + .2);
    // The name of the screen, and how the last game went
    const { context: c, texture } = page(board.w, lines);
    const write = (text: string, x: number, y: number, size: number, color: string, weight = 800, align: CanvasTextAlign = "center", most = 9.2) => { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.fillStyle = color; c.fillText(text, x, y, most); };
    let y = 0;
    if (menu.label) { write(menu.label, 5, y + .5, .62, ink); y += .95; }
    if (!dots) { c.shadowColor = ink; c.shadowBlur = 40; }
    write(menu.title, 5, y + .85, 1.3, dots ? ink : "#fff", 900);
    c.shadowBlur = 0;
    y += 1.75;
    if (menu.praise) { write(`★ ${menu.praise}`, 5, y + .35, .6, "#ffd666"); y += .85; }
    menu.stats.forEach(([name, value], i) => {
      const x = 5 + (i - (menu.stats.length - 1) / 2) * 4.5;
      c.fillStyle = "#0007"; c.beginPath(); c.roundRect(x - 2.1, y, 4.2, 1.6, dots ? 0 : .3); c.fill();
      write(name, x, y + .42, .48, ink, 650, "center", 3.8); write(value, x, y + 1.06, .82, "#fff", 850, "center", 3.8);
    });
    texture.needsUpdate = true;
    head = label(root, texture, board.w, lines, FRONT);
    head.position.y = top - lines / 2;
    plates3 = menu.items.map(({ sign, name, note, tone }, i) => {
      const at = top - lines - h / 2 - i * (h + GAP), body = group(root, [0, at, FRONT]);
      const slab = new THREE.MeshPhysicalMaterial({ color: tone, emissive: tone, emissiveIntensity: .16, ...look });
      const made = new THREE.Mesh(new RoundedBoxGeometry(WIDE, h, THICK, 5, Math.min(round, THICK / 2 - .01)), slab);
      made.castShadow = true;
      body.add(made);
      const { context: p, texture: print } = page(WIDE, h), edge = .17;
      p.fillStyle = "#070a18d9"; p.beginPath(); p.roundRect(edge, edge, WIDE - edge * 2, h - edge * 2, dots ? 0 : Math.max(.08, round * .8)); p.fill();
      // The sign stands on a tile of its own colour.
      const tile = h - edge * 2 - .5;
      p.fillStyle = tone; p.beginPath(); p.roundRect(edge + .25, edge + .25, tile, tile, dots ? 0 : .28); p.fill();
      if (!dots) { const glow = p.createLinearGradient(0, edge, 0, h); glow.addColorStop(0, "#fff8"); glow.addColorStop(.5, "#fff0"); p.fillStyle = glow; p.fill(); }
      p.save();
      p.translate(edge + .25 + tile * .19, edge + .25 + tile * .19); p.scale(tile * .62 / 24, tile * .62 / 24);
      p.lineWidth = 2.9; p.lineCap = p.lineJoin = "round"; p.strokeStyle = p.fillStyle = "#0a0d1c";
      p.stroke(new Path2D(signs[sign])); if (sign === "play") p.fill(new Path2D(signs[sign]));
      p.restore();
      const x = tile + edge + .75, left = WIDE - x - .4, big = Math.min(1.02, h * .42);
      p.textAlign = "left"; p.fillStyle = "#fff"; p.font = `850 ${big}px ${FONT}`; p.fillText(name, x, note ? h * .37 : h * .52, left);
      if (note) { p.fillStyle = "#ffffffc4"; p.font = `650 ${Math.min(.6, h * .25)}px ${FONT}`; p.fillText(note, x, h * .73, left); }
      print.needsUpdate = true;
      label(body, print, WIDE, h, THICK / 2 + .012);
      return { body, slab, y: at, h, at: open, lift: 0 };
    });
  }
  const ray = new THREE.Raycaster(), inside = new THREE.Matrix4(), from = new THREE.Vector3(), way = new THREE.Vector3();
  return {
    get open() { return !!shown; },
    draw(menu: Menu | null) {
      shown = menu;
      if (!menu) { pressed = -1; return; }
      const { active: _, ...rest } = menu, key = JSON.stringify(rest);
      void _;
      if (key === drawn) return;
      drawn = key;
      build(menu);
    },
    press(at: number) { pressed = at; },
    /** The plate that a point of the picture lies on, from -1 to 1 on both axes, or -1. */
    hit(point: THREE.Vector2, camera: THREE.Camera) {
      if (!shown || open < .5) return -1;
      ray.setFromCamera(point, camera);
      root.updateWorldMatrix(true, false);
      inside.copy(root.matrixWorld).invert();
      from.copy(ray.ray.origin).applyMatrix4(inside);
      way.copy(ray.ray.direction).transformDirection(inside);
      const far = (FRONT + THICK / 2 - from.z) / way.z, x = from.x + way.x * far, y = from.y + way.y * far;
      return Math.abs(x) > WIDE / 2 ? -1 : plates3.findIndex(plate => Math.abs(y - plate.y) < plate.h / 2 + GAP / 2);
    },
    /** Returns whether a plate still moves. */
    step(passed: number, still: boolean) {
      const goal = Number(!!shown);
      if (open === goal && !goal) return false;
      const by = still ? 1 : passed / (goal ? 620 : 260);
      open = goal ? Math.min(1, open + by) : Math.max(0, open - by);
      root.visible = open > 0;
      dim.material.opacity = open * .88;
      if (head) (head.material as THREE.MeshBasicMaterial).opacity = open;
      let moving = open !== goal;
      plates3.forEach((plate, i) => {
        // One after another they turn to the player, and go the same way.
        const t = Math.min(1, Math.max(0, open * 1.9 - i * .22)), rise = 1 - (1 - t) ** 3 * (1 - 1.6 * t), chosen = shown?.active === i;
        const lift = pressed === i ? -.3 : chosen ? .62 : 0, left = lift - plate.lift;
        if (Math.abs(left) > .004) { plate.lift += left * (still ? 1 : 1 - Math.exp(-passed / 55)); moving = true; } else plate.lift = lift;
        plate.body.position.z = FRONT + plate.lift + (1 - rise) * 2.4;
        plate.body.rotation.x = (1 - rise) * -1.3;
        plate.body.scale.setScalar(Math.max(.001, rise) * (1 + plate.lift * .055));
        plate.slab.emissiveIntensity = .16 + Math.max(0, plate.lift) * .95;
      });
      return moving;
    },
  };
}
