import * as THREE from "three";
import { createSkin } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import { between, burst, col, cues, dust, flash, goldLeaf, held, inkDrop, into, mix, out, part, smoky, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { createName, NAME_AT, PEAK, SHOW, stream, veil, type Yakuman } from "@/features/perabel/games/mahjong/effects/yakuman/common";

const KINDS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
/** Thirteen seals circle in the dark. The last one breaks them all, and the warrior behind them draws his sword once. */
export const kokushi: Yakuman = { models: ["warrior", "sword"], make(cine, { label, tiles }, shapes) {
  const sky = cine.backdrop(/* glsl */ `vec4 paint(vec2 p) {
    float ink = folded(p * vec2(0.8, 1.1) + vec2(0.0, -t * 0.06), t * 0.1), moon = length(p - vec2(0.0, 0.4)), halo = exp(-max(0.0, moon - 0.62) * 3.2);
    vec3 paper = mix(vec3(0.34, 0.16, 0.05), vec3(1.0, 0.62, 0.24), smoothstep(0.9, 0.0, moon)), c = paper * halo * a.x * (0.5 + 0.5 * smoothstep(0.66, 0.6, moon)) * (0.75 + 0.4 * fbm(p * 5.0));
    c = mix(c, vec3(0.006, 0.006, 0.01), smoothstep(0.42, 0.72, ink + 0.34 * abs(p.y + 0.2) + 0.12 * length(p) - a.y * 0.25)); c += vec3(0.5, 0.16, 0.03) * pow(ink, 6.0) * 2.0;
    return vec4(c, a.z); }`);
  // The cut runs across the whole picture, whose halves then slide apart.
  const cut = cine.backdrop(/* glsl */ `vec4 paint(vec2 p) { float d = p.y - p.x * 0.42 - 0.06, along = p.x / ratio, front = a.x * 2.6 - 1.3, on = smoothstep(front + 0.02, front - 0.25, along), w = 0.006 + 0.05 * a.y * (1.0 - along * along), e = exp(-abs(d) / w); return vec4(mix(vec3(1.0, 0.5, 0.16), vec3(1.0), e) * e * on * 7.0 * a.z, min(1.0, e * on * a.z)); }`, 9);
  const skin = cine.keep(createSkin({ skin: "#8c1a10", horn: "#ffd277", hair: "#efe6d2", eyes: "#ffcf3a", metal: "#1c1a20", cloth: "#5c0c0c", mouth: "#200404", rim: "#ff8a2e", key: "#ffe3b8", air: "#140703" })), man = new THREE.Group(), arm = new THREE.Group(), steel = new THREE.Mesh(shapes.sword, skin.beast), body = new THREE.Mesh(shapes.warrior, skin.beast);
  arm.add(steel); arm.position.set(0.46, 0.44, 0.06); man.add(body, arm); cine.scene.add(man); cine.keep({ dispose: () => man.removeFromParent() });
  const name = createName(cine, "國士無雙", label, "gold", { y: -0.14, leaf: 160 }), send = stream(cine), at = v3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), heart = v3(0, 0.25, 0.4), strike = 2.34, flat = Math.min(1, cine.wide / 3.4);
  const own = KINDS.map((kind) => tiles.find((tile) => tile >> 2 === kind) ?? kind * 4), last = KINDS.indexOf(tiles.at(-1)! >> 2);
  cine.tiles.ready(own);
  const place = (i: number, t: number, to: THREE.Vector3) => { const a = i / 13 * TAU + t * (0.9 + t * 0.5), r = 2.15 * (1 - 0.1 * into(part(t, 0.9, NAME_AT))); return to.set(Math.cos(a) * r * 1.25 * flat, heart.y + Math.sin(a) * r * 0.72, Math.sin(a) * 1.5); };
  const run = cues([
    ...KINDS.map((_, i): [number, () => void] => [0.12 + i * 0.065, () => { place(i, 0.12 + i * 0.065, at); burst(cine, at, 14, [0.5, 2.4], (one) => dust(one, "#ffe2a0", "#ff7a18", 0.04)); }]),
    [NAME_AT - 0.02, () => { cine.hit(0.22); for (let i = 0; i < 13; i++) { place(i, NAME_AT, at); burst(cine, at, 26, [1, 7], (one, n) => { one.sprite = n % 3 ? "shard" : "streak"; one.size = between(0.04, 0.13); one.color.set(n % 2 ? "#ffcf78" : "#b9381c"); one.power = 1.5; one.life = between(0.6, 1.4); one.gravity = 2.6; one.drag = 1; one.spin = between(-9, 9); one.stretch = n % 3 ? 0 : 0.04; }); } burst(cine, heart, 70, [2, 9], (one, i) => inkDrop(one, i, 0.24)); }],
    [strike, () => { cine.hit(0.34); cine.sparks.emit(cine.much(520), (one, i) => { const u = between(-1.1, 1.1); one.x = u * cine.wide; one.y = one.x * 0.42 + 0.06 * cine.high; one.z = 1; const s = i % 2 ? 1 : -1, pace = between(0.6, 6); one.vx = -0.4 * s * pace + between(1, 5); one.vy = s * pace; one.vz = between(-1, 2); one.wait = (u + 1.1) * 0.05; if (i % 4 === 0) inkDrop(one, i, 0.2); else if (i % 4 === 1) goldLeaf(one, i, 0.09); else { dust(one, "#fff0c4", "#ff6a14", 0.05); one.sprite = "streak"; one.stretch = 0.05; } }); }],
  ]);
  return { length: SHOW, draw(t) {
    run(t); sky.set(t); cut.set(t); const rise = out(part(t, 1.1, 2.1)), broken = part(t, NAME_AT - 0.02, NAME_AT + 0.25), swing = part(t, strike - 0.16, strike + 0.06), blow = flash(t, strike, 0.45);
    sky.uniforms.a.value.set(0.25 + 0.75 * smooth(part(t, 0.8, 1.7)) + blow, rise, veil(t), 0); cut.uniforms.a.value.set(part(t, strike, strike + 0.09), flash(t, strike, 0.3), 1 - smooth(part(t, strike + 0.1, 3.3)), 0);
    if (t < NAME_AT + 0.25) own.forEach((tile, i) => {
      const come = spring1(part(t, 0.1 + i * 0.065, 0.4 + i * 0.065)); place(i, t, at); if (i === last) at.lerp(heart, smooth(part(t, 0.95, 1.35)));
      euler.set(Math.sin(t * 2 + i) * 0.3, Math.cos(t * 1.3 + i) * 0.5, Math.sin(t + i * 2) * 0.2); cine.tiles.draw(tile, { at, turn: turn.setFromEuler(euler), size: (i === last ? 0.44 + 0.25 * smooth(part(t, 0.95, 1.4)) : 0.44) * come * (1 - broken), glow: 0.35 + 2.2 * into(part(t, 1, NAME_AT)), tone: col("#ffb347") });
      cine.brush.draw("一九一九一九東南西北白發中"[i], "gold", { at: at.clone().multiplyScalar(1.34).setZ(-0.5), high: 0.36, shown: come, glow: 0.5, alpha: 0.8 * (1 - broken), lean: i / 13 * TAU + t }, {});
    });
    cine.sheets.draw("ring", heart, { size: 2.4 * flat + broken * 4, tall: 1.75 + broken * 3, turn: cine.facing, color: col("#ffa53a"), alpha: held(t, 0.2, 0.9, 1.45, 1.75) * 0.7, power: 1.6, more: [0.9, 0.03, 0.3] });
    man.visible = t > 0.95; const big = Math.min(2.5, cine.wide * 0.95) * mix(0.9, 1.06, rise); man.scale.setScalar(big); man.position.set(0, mix(-2.1, -0.95, rise), -1.6); man.rotation.set(0.05, mix(0.45, 0.0, rise) - 0.5 * out(swing) + 0.25, 0);
    // The blade rests at the hip, is drawn over the head and comes down in one stroke.
    const ready = smooth(part(t, 1.5, strike - 0.18)); arm.rotation.set(0, mix(-1.2, 0.25, ready) - 0.6 * out(swing), mix(-0.9, 1.85, ready) - 2.75 * out(swing, 4)); skin.uniforms.shown.value = smooth(part(t, 1, 1.75)) * (1 - smooth(part(t, 3.3, 3.8))); skin.uniforms.glow.value = 1 + blow * 2; skin.uniforms.flash.value = blow * 0.5 + 0.06; skin.uniforms.time.value = t; skin.uniforms.fog.value = 0.3 * (1 - rise);
    if (swing > 0 && t < strike + 0.35) { const fade = 1 - part(t, strike + 0.02, strike + 0.35), arc = Array.from({ length: 20 }, (_, i) => { const a = mix(1.9, 1.9 - 2.8 * out(swing, 4), i / 19); return v3(Math.cos(a) * 2.4 * big + 0.7, Math.sin(a) * 2.4 * big + 0.3, -0.3); }); cine.strips.draw(arc, { look: "comet", color: col("#ffe0a0"), width: (u) => 0.5 * u, alpha: fade, power: 2.6 }, 20); }
    if (t > strike && t < strike + 0.2) cine.blaze(0.5 * (1 - part(t, strike, strike + 0.2)), "#fff0d0"); cine.split(2.2 * blow); cine.wave(heart, part(t, NAME_AT, 2.1) * 7, 0.07 * (1 - part(t, NAME_AT, 2.1)));
    send("embers", t, 120, (one) => { dust(one, "#ffcf7a", "#e0380c", 0.04); one.x = between(-1, 1) * cine.wide; one.y = -cine.high; one.z = between(-3, 2); one.vy = between(0.6, 2.2); one.life = between(1.2, 2.8); one.air = 0.3; one.drag = 0.2; });
    send("smoke", t, 16, (one) => { smoky(one, 1.1, "#0a0806", 0.5); one.x = between(-1.1, 1.1) * cine.wide; one.y = -cine.high * between(0.6, 1.1); one.z = between(-1, 1.4); one.vy = 0.4; one.life = 2; });
    if (t > PEAK) send("leaf", t, 90, (one, i) => { goldLeaf(one, i, 0.08); one.x = between(-cine.wide, cine.wide); one.y = cine.high + 0.1; one.z = between(-1, 2); one.vy = -1; });
    name(t); cine.bloom(0.55 + blow * 0.5); cine.vignette(0.7);
  } };
} };
const spring1 = (t: number) => t <= 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
