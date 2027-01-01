import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clear } from "@/features/perabel/games/table/stage/surroundings";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { createLogo } from "@/features/perabel/solo/blocks/arcade/logo";
import { arrange, GAP, INSET, KEY, shareOf, signs, type Item, type Menu } from "@/features/perabel/solo/blocks/arcade/menu-page";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";

export type { Menu } from "@/features/perabel/solo/blocks/arcade/menu-page";

const FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif', FRONT = .34, THICK = .62;
/** How the plates are made: rounded and soft, or sharp and hard. */
const plates: { [look in Skin["blocks"]]: { round: number; look: THREE.MeshPhysicalMaterialParameters } } = {
  plastic: { round: .22, look: { roughness: .28, clearcoat: 1 } }, jelly: { round: .3, look: { roughness: .1, clearcoat: 1, clearcoatRoughness: .05 } }, lacquer: { round: .1, look: { roughness: .36, clearcoat: 1, clearcoatRoughness: .08 } },
  crystal: { round: .08, look: { roughness: .14, metalness: .3, clearcoat: 1 } }, pixel: { round: .03, look: { roughness: .7 } }, mallow: { round: .3, look: { roughness: .85, sheen: 1, sheenRoughness: .5 } },
  pearl: { round: .3, look: { roughness: .16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5 } }, ice: { round: .16, look: { roughness: .1, clearcoat: 1 } },
};

/** Pictures on plates. Each is fetched once, and all who wait for it are told when it is there. */
const pictures = new Map<string, HTMLImageElement>();
function pictureOf(address: string, onLoad: () => void) {
  let image = pictures.get(address);
  if (!image) { image = new Image(); image.src = address; pictures.set(address, image); }
  if (image.complete) return image.naturalWidth ? image : null;
  image.addEventListener("load", onLoad, { once: true });
  return null;
}

/** The menu on the screen of the machine: raised plates in front of the board that are pressed, and knobs that are pushed along them. Beside the board a key opens it during the game. */
export function createMenu(face: THREE.Object3D, { board, spare }: Layout, skin: Skin, words: { menu: string }, /** A picture has arrived. */ onChange: () => void) {
  const root = group(face, [board.x, board.y, 0]), { round, look } = plates[skin.blocks], dots = skin.blocks === "pixel", ink = skin.pane.ink;
  root.visible = false;
  root.userData.moves = true;
  // The blocks behind it step back.
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(board.w, board.h), new THREE.MeshBasicMaterial({ color: skin.well[2], transparent: true, opacity: 0, depthWrite: false }));
  dim.position.z = -.2;
  dim.renderOrder = 2;
  root.add(dim);
  type Plate = { body: THREE.Group; slab: THREE.MeshPhysicalMaterial; x: number; y: number; w: number; h: number; row: number; lift: number; drawn: string; paint: (item: Item) => void; knob?: (share: number) => void };
  let shown: Menu | null = null, built = "", laid: Plate[] = [], rows = 1, head: THREE.Mesh | null = null, logo: ReturnType<typeof createLogo> | null = null, open = 0, turned = 0, pressed = -1;
  /** On the little console letters are made of coarse dots, as on its screen. */
  const page = (w: number, h: number, coarse = dots) => {
    const fine = coarse ? 34 : 104, made = sheet(Math.round(w * fine), Math.round(h * fine));
    if (coarse) { made.texture.magFilter = THREE.NearestFilter; made.texture.generateMipmaps = false; made.texture.minFilter = THREE.LinearFilter; }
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
  const block = (parent: THREE.Object3D, w: number, h: number, deep: number, tone: string) => {
    const slab = new THREE.MeshPhysicalMaterial({ color: tone, emissive: tone, emissiveIntensity: .16, ...look });
    const made = new THREE.Mesh(new RoundedBoxGeometry(w, h, deep, 5, Math.min(round, deep / 2 - .01, h / 2 - .01)), slab);
    made.castShadow = true;
    parent.add(made);
    return { made, slab };
  };
  /** What stands on a plate. */
  function paint(p: CanvasRenderingContext2D, { name, note, sign, picture, place, tone, on, slide, of = 1 }: Item, w: number, h: number) {
    const edge = on ? .24 : .17, write = (text: string, x: number, y: number, size: number, color: string, weight: number, most: number, align: CanvasTextAlign = "left") => {
      p.textAlign = align; p.fillStyle = color; p.font = `${weight} ${size}px ${FONT}`; p.fillText(text, x, y, most);
    };
    const tile = (x: number, y: number, size: number) => {
      p.fillStyle = tone; p.beginPath(); p.roundRect(x, y, size, size, dots ? 0 : size * .16); p.fill();
      if (!dots) { const glow = p.createLinearGradient(0, y, 0, y + size); glow.addColorStop(0, "#fff8"); glow.addColorStop(.5, "#fff0"); p.fillStyle = glow; p.fill(); }
      p.save();
      p.translate(x + size * .19, y + size * .19); p.scale(size * .62 / 24, size * .62 / 24);
      p.lineWidth = 2.7; p.lineCap = p.lineJoin = "round"; p.strokeStyle = p.fillStyle = "#0a0d1c";
      p.stroke(new Path2D(signs[sign!])); if (sign === "play") p.fill(new Path2D(signs[sign]));
      p.restore();
    };
    p.clearRect(0, 0, w, h);
    p.beginPath(); p.roundRect(edge, edge, w - edge * 2, h - edge * 2, dots ? 0 : Math.max(.08, round * .8));
    p.fillStyle = "#070a18d9"; p.fill();
    if (on) { p.globalAlpha = .42; p.fillStyle = tone; p.fill(); p.globalAlpha = 1; }
    if (slide) {
      const big = Math.min(.66, h * .3);
      write(name, INSET - .3, h * .31, big, "#fff", 800, w * .5);
      write(note ?? "", w - INSET + .3, h * .31, big, tone, 850, w * .36, "right");
      p.fillStyle = "#000b"; p.beginPath(); p.roundRect(INSET - .16, h * .69 - .15, w - INSET * 2 + .32, .3, dots ? 0 : .15); p.fill();
      return;
    }
    if (place) {
      const size = Math.min(.86, h * .56), first = place === 1;
      // The best three wear gold, silver and bronze.
      if (place < 4) { p.fillStyle = tone; p.beginPath(); p.arc(1, h / 2, Math.min(.56, h * .38), 0, 7); p.fill(); }
      write(String(place), 1, h * .53, size * .82, place < 4 ? "#0a0d1c" : "#ffffffc0", 900, 1, "center");
      write(name, 1.9, h * .53, size, first ? tone : "#fff", first ? 900 : 750, w - 5.9);
      write(note ?? "", w - .55, h * .53, size, first ? tone : "#ffffffe0", 850, 3.2, "right");
      return;
    }
    const seen = picture ? pictureOf(picture, onChange) : null;
    if (picture) {
      // The picture fills the plate, with the name on a dark foot.
      const inner = { x: edge, y: edge, w: w - edge * 2, h: h - edge * 2 };
      p.save();
      p.beginPath(); p.roundRect(inner.x, inner.y, inner.w, inner.h, dots ? 0 : Math.max(.08, round * .8)); p.clip();
      if (seen) {
        const scale = Math.max(inner.w / seen.naturalWidth, inner.h / seen.naturalHeight), [sw, sh] = [seen.naturalWidth * scale, seen.naturalHeight * scale];
        p.drawImage(seen, inner.x + (inner.w - sw) / 2, inner.y + (inner.h - sh) / 2, sw, sh);
      }
      const foot = Math.min(1.5, h * .46), fade = p.createLinearGradient(0, h - edge - foot, 0, h - edge);
      fade.addColorStop(0, "#05081400"); fade.addColorStop(.55, "#050814c0"); fade.addColorStop(1, "#050814f0");
      p.fillStyle = fade; p.fillRect(inner.x, h - edge - foot, inner.w, foot);
      p.restore();
      const tall = Math.min(.62, h * .2);
      if (on) {
        p.lineWidth = .13; p.strokeStyle = tone; p.beginPath(); p.roundRect(edge + .05, edge + .05, inner.w - .1, inner.h - .1, dots ? 0 : Math.max(.08, round * .8)); p.stroke();
        p.fillStyle = tone; p.beginPath(); p.arc(w - edge - .5, edge + .5, .3, 0, 7); p.fill();
        p.lineWidth = .1; p.lineCap = p.lineJoin = "round"; p.strokeStyle = "#0a0d1c"; p.beginPath(); p.moveTo(w - edge - .63, edge + .5); p.lineTo(w - edge - .53, edge + .61); p.lineTo(w - edge - .36, edge + .39); p.stroke();
      }
      write(name, edge + .32, h - edge - tall * .78, tall, "#fff", 850, inner.w - .6);
      return;
    }
    if (of > 1) {
      const middle = w / 2, most = w - .7;
      if (sign) {
        const size = Math.min(h * .46, 1.3), below = h - size - h * .12;
        tile(middle - size / 2, h * .12, size);
        write(name, middle, h - below * .5, Math.min(.66, below * .6), "#fff", 800, most, "center");
      } else if (note) {
        write(name, middle, h * .32, Math.min(.46, h * .25), "#ffffffd0", 700, most, "center");
        write(note, middle, h * .67, Math.min(.72, h * .36), on ? "#fff" : tone, 850, most, "center");
      } else write(name, middle, h * .52, Math.min(.72, h * .4), "#fff", 800, most, "center");
      return;
    }
    // The sign stands on a tile of its own colour.
    const size = h - .84;
    if (sign) tile(.42, .42, size);
    const x = sign ? size + .92 : .6, left = w - x - .4;
    write(name, x, note ? h * .37 : h * .52, Math.min(1.02, h * .42), "#fff", 850, left);
    if (note) write(note, x, h * .73, Math.min(.6, h * .25), "#ffffffc4", 650, left);
  }
  const faceOf = ({ name, note, sign, picture, tone, on, place }: Item) => JSON.stringify([name, note, sign, tone, on, place, picture && pictures.get(picture)?.complete]);
  function plate(item: Item, place: ReturnType<typeof arrange>["plates"][number]): Plate {
    const { x, y, w, h } = place, body = group(root, [x, y, FRONT]), { slab } = block(body, w, h, THICK, item.tone);
    const { context, texture } = page(w, h, dots && !item.picture);
    label(body, texture, w, h, THICK / 2 + .012);
    let knob: Plate["knob"];
    if (item.slide) {
      // The knob stands in front of its groove, which is lit up to there.
      const from = -w / 2 + INSET, long = w - INSET * 2, level = h / 2 - h * .69, lit = new THREE.Mesh(new THREE.BoxGeometry(1, .22, .1), new THREE.MeshBasicMaterial({ color: item.tone }));
      body.add(lit);
      const { made } = block(body, .56, Math.min(.94, h * .46), .5, "#f4f7ff");
      knob = share => {
        made.position.set(from + long * share, level, THICK / 2 + .24);
        lit.scale.x = Math.max(.001, long * share);
        lit.position.set(from + long * share / 2, level, THICK / 2 + .05);
      };
      knob(shareOf(item.slide));
    }
    return { ...place, body, slab, lift: 0, drawn: "", knob, paint(next) { paint(context, next, w, h); texture.needsUpdate = true; } };
  }
  function build(menu: Menu) {
    for (const { body } of laid) { root.remove(body); clear(body); }
    if (head) { root.remove(head); clear(head); }
    if (logo) { root.remove(logo.root); clear(logo.root); logo = null; }
    const { head: top, plates: places } = arrange(menu);
    // The name of the screen, and how the last game went
    const { context: c, texture } = page(board.w, top.h);
    const write = (text: string, x: number, y: number, size: number, color: string, weight = 800, most = 9.2) => { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = "center"; c.fillStyle = color; c.fillText(text, x, y, most); };
    let y = 0;
    if (menu.label) { write(menu.label, 5, y + .5, .62, ink); y += .95; }
    if (menu.logo) {
      logo = createLogo(root, 8.9, look, round);
      logo.root.position.set(0, top.y + .15, FRONT + .3);
      y += 3.5;
    } else {
      if (!dots) { c.shadowColor = ink; c.shadowBlur = 40; }
      write(menu.title, 5, y + .85, 1.3, dots ? ink : "#fff", 900);
      c.shadowBlur = 0;
      y += 1.75;
    }
    if (menu.result) {
      c.fillStyle = "#0008"; c.beginPath(); c.roundRect(.5, y, 9, 2.9, dots ? 0 : .35); c.fill();
      write(menu.result[0], 5, y + .62, .62, ink, 700, 8); write(menu.result[1], 5, y + 1.85, 1.7, "#ffd666", 900, 8.4);
      y += 3.3;
    }
    if (menu.praise) { write(`★ ${menu.praise}`, 5, y + .35, .6, "#ffd666"); y += .85; }
    menu.stats.forEach(([name, value], i) => {
      const x = 5 + (i - (menu.stats.length - 1) / 2) * 4.5;
      c.fillStyle = "#0007"; c.beginPath(); c.roundRect(x - 2.1, y, 4.2, 1.6, dots ? 0 : .3); c.fill();
      write(name, x, y + .42, .48, ink, 650, 3.8); write(value, x, y + 1.06, .82, "#fff", 850, 3.8);
    });
    texture.needsUpdate = true;
    head = label(root, texture, board.w, top.h, FRONT);
    head.position.y = top.y;
    laid = menu.items.map((item, i) => plate(item, places[i]));
    rows = (places.at(-1)?.row ?? 0) + 1;
  }
  // The key that opens the menu during the game, where the machine has nothing else
  const { x: keyX, y: keyY, w: keyW, h: keyH } = spare[0], narrow = keyW < 4, size = { w: keyW - .3, h: narrow ? 2.5 : 1.8 }, tone = `#${new THREE.Color(ink).lerp(new THREE.Color(skin.well[0]), .25).getHexString()}`;
  const key = { x: keyX, y: keyY + keyH / 2 - size.h / 2 - .1, ...size }, keyBody = group(face, [key.x, key.y, FRONT]);
  keyBody.userData.moves = true;
  block(keyBody, key.w, key.h, THICK, tone);
  const keyPage = page(key.w, key.h);
  label(keyBody, keyPage.texture, key.w, key.h, THICK / 2 + .012);
  paint(keyPage.context, { name: words.menu, sign: "menu", tone, tall: key.h, of: narrow ? 2 : 1 }, key.w, key.h);
  keyPage.texture.needsUpdate = true;
  let keyAt = 0, keyGoal = 0;

  const ray = new THREE.Raycaster(), inside = new THREE.Matrix4(), from = new THREE.Vector3(), way = new THREE.Vector3();
  /** Where a point of the picture lies on the front of the plates, in cells from the middle of the screen. */
  function touch(point: THREE.Vector2, camera: THREE.Camera) {
    ray.setFromCamera(point, camera);
    face.updateWorldMatrix(true, false);
    inside.copy(face.matrixWorld).invert();
    from.copy(ray.ray.origin).applyMatrix4(inside);
    way.copy(ray.ray.direction).transformDirection(inside);
    const far = (FRONT + THICK / 2 - from.z) / way.z;
    return { x: from.x + way.x * far, y: from.y + way.y * far };
  }
  return {
    get open() { return !!shown; },
    draw(menu: Menu | null) {
      shown = menu;
      if (!menu) { pressed = -1; return; }
      const { page: name, title, label: over, praise, stats, items, logo: named, result } = menu;
      const next = JSON.stringify([name, title, over, praise, stats, named, result, items.map(({ tall, of, slide, tone, picture }) => [tall, of, !!slide, tone, picture])]);
      if (next !== built) {
        // Other numbers over the same plates do not turn them again.
        if (!built.startsWith(JSON.stringify([name]).slice(0, -1) + ",")) turned = 0;
        built = next;
        build(menu);
      }
      laid.forEach((each, i) => {
        const wanted = faceOf(items[i]), { slide } = items[i];
        if (each.drawn !== wanted) { each.drawn = wanted; each.paint(items[i]); }
        if (slide) each.knob?.(shareOf(slide));
      });
    },
    press(at: number) { pressed = at; },
    /** The plate that a point of the picture lies on, from -1 to 1 on both axes, the key beside the board, or -1. */
    hit(point: THREE.Vector2, camera: THREE.Camera) {
      if (shown ? turned < .5 : open > 0) return -1;
      const { x, y } = touch(point, camera);
      if (!shown) return Math.abs(x - key.x) < key.w / 2 + .2 && Math.abs(y - key.y) < key.h / 2 + .2 ? KEY : -1;
      return laid.findIndex(each => Math.abs(x - board.x - each.x) < (each.w + GAP) / 2 && Math.abs(y - board.y - each.y) < (each.h + GAP) / 2);
    },
    slides: (at: number) => !!shown?.items[at]?.slide,
    /** How far along the groove of a plate the point lies. It may be far beside the plate. */
    along(at: number, point: THREE.Vector2, camera: THREE.Camera) {
      const { x, w } = laid[at];
      return (touch(point, camera).x - board.x - x + w / 2 - INSET) / (w - INSET * 2);
    },
    /** Returns whether a plate still moves. */
    step(passed: number, still: boolean) {
      const goal = Number(!!shown);
      keyGoal = pressed === KEY ? .6 : 1 - goal;
      let moving = Math.abs(keyGoal - keyAt) > .004;
      keyAt = moving && !still ? keyAt + (keyGoal - keyAt) * (1 - Math.exp(-passed / 70)) : keyGoal;
      keyBody.visible = keyAt > .01;
      keyBody.scale.setScalar(Math.max(.01, keyAt));
      if (open === goal && turned === goal) { if (!goal) return moving; }
      else moving = true;
      const by = still ? 1 : passed / (goal ? 620 : 260);
      open = goal ? Math.min(1, open + by) : Math.max(0, open - by);
      turned = goal ? Math.min(1, turned + by) : open && Math.min(turned, open);
      root.visible = open > 0;
      dim.material.opacity = open * .88;
      if (head) (head.material as THREE.MeshBasicMaterial).opacity = turned;
      logo?.turn(still ? 1 : turned);
      const late = Math.min(.22, .9 / rows);
      laid.forEach((plate, i) => {
        // One after another they turn to the player, and go the same way.
        const t = Math.min(1, Math.max(0, turned * 1.9 - plate.row * late)), rise = 1 - (1 - t) ** 3 * (1 - 1.6 * t), chosen = shown?.active === i;
        const lift = plate.knob ? chosen ? .16 : 0 : pressed === i ? -.3 : chosen ? plate.w < 8 ? .42 : .62 : 0, left = lift - plate.lift;
        if (Math.abs(left) > .004) { plate.lift += left * (still ? 1 : 1 - Math.exp(-passed / 55)); moving = true; } else plate.lift = lift;
        plate.body.position.z = FRONT + plate.lift + (1 - rise) * 2.4;
        plate.body.rotation.x = (1 - rise) * -1.3;
        plate.body.scale.setScalar(Math.max(.001, rise) * (1 + plate.lift * .055));
        plate.slab.emissiveIntensity = (shown?.items[i]?.on ? .7 : .16) + Math.max(0, plate.lift) * .95;
      });
      return moving;
    },
  };
}
