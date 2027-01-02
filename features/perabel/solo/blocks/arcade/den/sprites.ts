import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Nobi, who lives in the televisions of this room: a traveller with a leaf on the cap and a long scarf. */
export const TONES: Record<string, string> = { g: "#7be06a", c: "#2fb7c4", d: "#1d7f93", f: "#ffe2bd", e: "#1b1b38", s: "#ff5a5f", b: "#ffc84a", o: "#e0902c", l: "#2c3a78", w: "#ffffff", y: "#ffe45c", p: "#ff7fc0", v: "#8f6bff" };
const head = ["....gg....", "....g.....", "..cccccc..", ".cccccccc.", ".cdddddddd", ".ffeffef..", ".ffeffef..", "..ffffff.."];
export const NOBI = {
  stand: [...head, ".ssssss...", "ssbbbbbf..", "s.bbbbbf..", "..bobob...", "..ll.ll...", "..ll.ll..."],
  step: [...head, ".ssssss...", "s.bbbbbb.f", "..fbbbbb..", "..bobob...", ".lll..ll..", ".l.....ll."],
  leap: [...head, "ssssssss.f", "s.bbbbbbf.", ".fbbbbb...", "..bobobll.", ".ll....l..", ".l........"],
} as const;
export const STAR = ["....y....", "....y....", "...yyy...", "yyyywyyyy", ".yyywyyy.", "..yyyyy..", "..yyyyy..", ".yyy.yyy.", ".y.....y."], COIN = [".bbbb.", "bwwbbo", "bwbbbo", "bwbbbo", "bbbbbo", ".oooo."], HEART = [".ss.ss.", "sswssss", "sssssss", ".sssss.", "..sss..", "...s..."], GEM = ["..cccc..", ".cwwccd.", "cwwcccdd", ".cccddd.", "..ccdd..", "...cd..."];
export type Sprite = readonly string[];

/** Draws one of them with dots of the size `dot`, from its upper left corner. `flip` looks the other way, `all` gives it one colour. */
export function stamp(c: CanvasRenderingContext2D, rows: Sprite, x: number, y: number, dot: number, flip = false, all?: string) {
  const wide = rows[0].length, left = Math.round(x), top = Math.round(y);
  rows.forEach((row, j) => { for (let i = 0; i < wide; i++) { const key = row[flip ? wide - 1 - i : i]; if (!key || key === ".") continue; c.fillStyle = all ?? TONES[key]; c.fillRect(left + i * dot, top + j * dot, dot, dot); } });
}

/** The same one made of small cubes, for the room. It stands on y = 0, looks to +x and is as tall as its rows. */
export function carve(rows: Sprite, deep = 3) {
  const parts: THREE.BufferGeometry[] = [], tone = new THREE.Color(), wide = rows[0].length;
  rows.forEach((row, j) => [...row].forEach((key, i) => {
    if (key === ".") return;
    const thick = key === "e" ? deep + .3 : key === "s" ? deep + .5 : key === "g" ? 1 : deep, part = new THREE.BoxGeometry(.96, .96, thick).translate(i - wide / 2 + .5, rows.length - j - .5, 0), colors = new Float32Array(part.getAttribute("position").count * 3);
    tone.set(TONES[key]);
    for (let n = 0; n < colors.length; n += 3) tone.toArray(colors, n);
    parts.push(part.setAttribute("color", new THREE.BufferAttribute(colors, 3)));
  }));
  const made = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return made;
}
