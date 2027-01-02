import * as THREE from "three";
import { createSkin } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import { between, bolt, burst, col, cues, dust, flash, goldLeaf, held, inkDrop, mix, out, part, smoky, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { createName, NAME_AT, SHOW, stream, veil, type Yakuman } from "@/features/perabel/games/mahjong/effects/yakuman/common";

const LIGHTS = ["#b06bff", "#6f7bff", "#e05bff", "#8a4dff"], BEGIN = 0.16, GAP = 0.27;
/** Four sealed warriors wait in black mist, one for each hidden triplet. They draw at the same moment, and four cuts meet. */
export const suuankou: Yakuman = { models: ["warrior", "sword"], make(cine, { label, tiles }, shapes) {
  const sky = cine.backdrop(/* glsl */ `vec4 paint(vec2 p) {
    float mist = folded(p * vec2(0.7, 1.5) + vec2(t * 0.1, 0.0), t * 0.13), low = smoothstep(0.5, -1.0, p.y); vec3 c = vec3(0.012, 0.008, 0.026) + vec3(0.15, 0.05, 0.34) * pow(mist, 2.4) * (0.5 + 1.4 * low) * a.x;
    for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * ratio * 0.46, on = clamp(a.y * 4.0 - float(i), 0.0, 1.0), d = abs(p.x - x); c += mix(vec3(0.3, 0.1, 0.75), vec3(0.55, 0.16, 0.7), fract(float(i) * 0.5)) * on * exp(-d * 9.0) * (0.3 + 0.8 * fxNoise(vec2(p.x * 20.0, t * 0.8))) * smoothstep(1.3, -0.6, p.y) * (0.5 + mist); }
    c += vec3(0.8, 0.5, 1.0) * a.w * exp(-length(p - vec2(0.0, 0.1)) * 2.2); return vec4(c, a.z); }`);
  const cut = cine.backdrop(/* glsl */ `vec4 paint(vec2 p) { vec3 c = vec3(0.0); float k = 0.0; for (int i = 0; i < 4; i++) { float w = (float(i) - 1.5) * 0.62 + 0.18, s = mod(float(i), 2.0) * 2.0 - 1.0; vec2 q = turned(w * s * 1.3 + float(i) * 0.4) * (p - vec2(0.0, 0.12)); float on = smoothstep(a.x * 5.0 - 2.5 + 0.02, a.x * 5.0 - 2.8, q.x * s), e = exp(-abs(q.y + 0.05 * sin(q.x * 1.3)) / (0.004 + 0.035 * a.y)) * on; c += mix(vec3(0.5, 0.16, 1.0), vec3(1.0), e) * e; k += e; } return vec4(c * 5.0 * a.z, min(1.0, k * a.z)); }`, 9);
  const narrow = cine.wide < 2.4, men = LIGHTS.map((rim, n) => {
    const skin = cine.keep(createSkin({ skin: "#3a3346", horn: "#cbbcff", hair: "#d8d0ee", eyes: "#f0c8ff", metal: "#14121d", cloth: "#1a1230", mouth: "#08040e", rim, key: "#8f86b8", air: "#07040f" })), man = new THREE.Group(), arm = new THREE.Group(); arm.add(new THREE.Mesh(shapes.sword, skin.beast)); arm.position.set(0.46, 0.44, 0.06); man.add(new THREE.Mesh(shapes.warrior, skin.beast), arm);
    const x = (n - 1.5) * Math.min(2.25, cine.wide * 0.5), back = n === 1 || n === 2 ? 1 : 0; man.position.set(x, 0, -1.2 - back * (narrow ? 1.2 : 0.7)); cine.scene.add(man); cine.keep({ dispose: () => man.removeFromParent() }); return { skin, man, arm, x };
  });
  const counts = new Map<number, number[]>(); for (const tile of tiles) counts.set(tile >> 2, [...counts.get(tile >> 2) ?? [], tile]);
  const threes = [...counts.values()].filter((all) => all.length >= 3).slice(0, 4).map((all) => all.slice(0, 3)); cine.tiles.ready(threes.flat());
  const name = createName(cine, "四暗刻", label, "violet", { leaf: 0, y: -0.2 }), send = stream(cine), at = v3(), turn = new THREE.Quaternion(), strike = NAME_AT - 0.06, from = v3(), to = v3();
  const run = cues([
    ...men.map(({ x }, n): [number, () => void] => [BEGIN + n * GAP, () => { cine.hit(0.05); burst(cine, v3(x, -1.6, 0), 60, [0.6, 3.2], (one, i) => { if (i % 2) smoky(one, 0.5, "#0c0718", 0.6); else dust(one, LIGHTS[n], "#2a0a5c", 0.05); one.vy = Math.abs(one.vy); }); }]),
    [strike, () => { cine.hit(0.36); burst(cine, v3(0, 0.3, 0.6), 560, [2, 15], (one, i) => { if (i % 5 === 0) inkDrop(one, i, 0.22, "#0b0518"); else { dust(one, i % 2 ? "#f0dcff" : "#b980ff", "#4a14b8", 0.06); one.sprite = "streak"; one.stretch = 0.045; } }, { flat: 0.4 }); }],
  ]);
  return { length: SHOW, draw(t) {
    run(t); sky.set(t); cut.set(t); const blow = flash(t, strike, 0.5), gone = smooth(part(t, 3.2, 3.8));
    sky.uniforms.a.value.set(0.7 + 0.3 * Math.sin(t * 7), part(t, BEGIN, BEGIN + GAP * 4), veil(t), blow); cut.uniforms.a.value.set(part(t, strike, strike + 0.12), blow, 1 - smooth(part(t, strike + 0.15, 2.5)), 0);
    men.forEach(({ skin, man, arm, x }, n) => {
      const come = part(t, BEGIN + n * GAP, BEGIN + n * GAP + 0.4), draw = smooth(part(t, 1.16, strike - 0.07)), swing = out(part(t, strike - 0.07, strike + 0.07), 4), s = n < 2 ? 1 : -1, size = narrow ? 0.82 : 1.12;
      man.visible = come > 0; man.scale.setScalar(size * (1 + 0.06 * swing)); man.position.y = mix(-0.75, -0.25, out(come)) - 0.16 * swing; man.position.x = x + s * 0.24 * swing; man.rotation.set(0.1 * swing, s * mix(0.5, 0.18, come) - s * 0.3 * swing, 0);
      arm.rotation.set(0, mix(-1.35, 0.1, draw) - 0.7 * swing, mix(-0.5, 1.6, draw) - 2.3 * swing); const u = skin.uniforms; u.shown.value = come * (1 - gone); u.time.value = t; u.glow.value = come + blow * 2; u.flash.value = blow * 0.6 + 0.35 * flash(t, BEGIN + n * GAP, 0.3); u.fog.value = 0.3 * (1 - come) + 0.24 * smooth(part(t, 1.8, 2.2));
      // The triplet that belongs to this warrior, and its seal
      const open = part(t, BEGIN + n * GAP + 0.1, BEGIN + n * GAP + 0.36), away = part(t, strike, strike + 0.3); threes[n]?.forEach((tile, i) => { const side = (i - 1) * 0.3; at.set(x + side * (1 + away * 3) * (narrow ? 0.6 : 1), -1.95 + (narrow ? 0.5 : 0) + 0.09 * Math.sin(t * 3 + n + i) + away * 1.3, 0.7); turn.setFromEuler(new THREE.Euler(-0.15, (1 - out(open)) * 3.1, side * 0.1 + away * (i - 1))); cine.tiles.draw(tile, { at, turn, size: (narrow ? 0.2 : 0.3) * out(open) * (1 - away), glow: 0.3 + 1.2 * flash(t, BEGIN + n * GAP + 0.1, 0.5) + 1.4 * part(t, 1, strike), tone: col(LIGHTS[n]) }); });
      cine.sheets.draw("polygon", at.set(x, -1.72, 0.2), { size: 0.9, tall: 0.36, turn: cine.facing, color: col(LIGHTS[n]), alpha: 0.7 * open * (1 - away), power: 1.6, more: [8, open, 0.1] });
    });
    if (t > 0.95 && t < strike) { const k = Math.floor(t * 24); for (let i = 0; i < 3; i++) bolt(cine, from.set(men[i].x, 0.1, -0.6), to.set(men[i + 1].x, 0.1, -0.6), { color: "#a45bff", width: 0.03, alpha: part(t, 0.95, 1.2) * 0.9, seed: k + i * 5, branches: 1 }); }
    send("mist", t, 26, (one) => { smoky(one, 1.2, "#0d0820", 0.45); one.x = between(-1.2, 1.2) * cine.wide; one.y = -cine.high * between(0.5, 1); one.z = between(-1, 2); one.vx = between(-0.4, 0.4); one.life = between(1.2, 2.4); });
    send("dust", t, 130, (one) => { dust(one, LIGHTS[Math.floor(between(0, 4))], "#2c0e78", 0.035); one.x = between(-1, 1) * cine.wide; one.y = between(-1, 0.6) * cine.high; one.z = between(-2, 2); one.vy = between(0.1, 0.9); one.life = between(0.8, 2); });
    if (t > 2.2) send("leaf", t, 70, (one, i) => { goldLeaf(one, i, 0.07); one.color.set(["#d9b0ff", "#a067ff", "#f4e6ff"][i % 3]); one.fade.set("#341066"); one.x = between(-cine.wide, cine.wide); one.y = cine.high; one.z = between(-1, 2); one.vy = -0.9; });
    if (blow > 0.3) cine.blaze(blow * 0.75, "#e8d4ff"); cine.split(blow * 2.4); cine.pull(v3(0, 0.3, 0), 5, 0.16 * held(t, 0.95, strike - 0.1, strike - 0.02, strike) - 0.24 * blow); cine.wave(v3(0, 0.3, 0), part(t, strike, 2.1) * 7, 0.07 * (1 - part(t, strike, 2.1)));
    name(t); cine.bloom(0.6 + blow * 0.6); cine.vignette(0.8);
  } };
} };
