import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";

const WIDE = 3.5, DEEP = 1.75;
/** What is written on the map: the round in ink, and a coast with a course on it. */
function write(canvas: HTMLCanvasElement, text: string) {
  const c = canvas.getContext("2d")!, { width: w, height: h } = canvas;
  c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
  c.globalAlpha = 0.55; c.lineWidth = 5; c.strokeRect(46, 40, w - 92, h - 80); c.lineWidth = 2; c.strokeRect(58, 52, w - 116, h - 104);
  c.globalAlpha = 0.34; c.lineWidth = 4;
  for (const [x, y, r, s] of [[175, 130, 64, 3], [860, 385, 82, 7], [150, 400, 46, 5]]) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, far = r * (1 + 0.22 * Math.sin(a * 3 + s) + 0.12 * Math.sin(a * 7 + s * 2)); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7); } c.stroke(); }
  c.setLineDash([16, 13]); c.beginPath(); c.moveTo(235, 160); c.bezierCurveTo(330, 60, 380, 440, 520, 430); c.bezierCurveTo(640, 420, 700, 470, 780, 400); c.stroke(); c.setLineDash([]);
  c.globalAlpha = 1; c.font = "900 232px Georgia, 'Times New Roman', serif";
  c.fillText(text, 402, h / 2 + 12, 560);
}
/** An old map that unrolls from its middle, and on which ink spreads along the fibres of the paper. */
export function createParchment(parent: THREE.Object3D) {
  const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 512;
  const ink = new THREE.CanvasTexture(canvas), uniforms = { ink: { value: ink }, open: { value: 0 }, wet: { value: 0 }, alpha: { value: 1 } }, shape = new THREE.PlaneGeometry(1, 1, 96, 6);
  ink.anisotropy = 4;
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true,
    vertexShader: `uniform float open; varying vec2 spot; varying vec3 side; varying float roll; ${FX_NOISE}
void main() { spot = uv; float half1 = ${(WIDE / 2).toFixed(2)} * open, x = position.x * ${WIDE.toFixed(2)}, over = max(0.0, abs(x) - half1), r = 0.13 + 0.05 * (1.0 - open), a = over / r, way = sign(x), fade = r * (1.0 - 0.018 * a), y = 0.0; roll = a;
  float u = min(abs(x), half1) * way; if (a > 0.0) { u += way * sin(a) * fade; y = r - cos(a) * fade; } y += (sin(x * 2.4 + 0.6) * 0.014 + simplex(vec2(x * 1.4, position.y * 2.0)) * 0.018) * step(a, 0.0);
  side = vec3(way * -sin(a), cos(a), 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(u, y, -position.y * ${DEEP.toFixed(2)}, 1.0); }`,
    fragmentShader: `uniform sampler2D ink; uniform float wet, alpha; varying vec2 spot; varying vec3 side; varying float roll; ${FX_NOISE}
void main() { vec2 p = spot * vec2(2.0, 1.0); float rim = min(min(spot.y, 1.0 - spot.y), min(spot.x, 1.0 - spot.x) * 2.0) - 0.012 - 0.022 * mist(p * 9.0) - 0.012 * abs(simplex(p * 24.0)); if (rim < 0.0) discard;
  float fibre = mist(vec2(p.x * 9.0, p.y * 70.0)), stain = mist(p * 2.1 + 4.0), fold = 1.0 - 0.13 * (line(spot.x - 0.33, 0.006) + line(spot.x - 0.67, 0.006) + line(spot.y - 0.5, 0.008));
  vec3 color = mix(vec3(0.5, 0.33, 0.15), vec3(0.82, 0.66, 0.42), 0.35 + 0.65 * stain) * (0.86 + 0.2 * fibre) * fold * mix(0.34, 1.0, smoothstep(0.0, 0.09, rim));
  // It runs along the fibres first, and dries from grey to black.
  vec2 off = (vec2(mist(p * 34.0), mist(p * 34.0 + 9.0)) - 0.5) * 0.008; float n = mist(p * 7.0) * 0.5 + fibre * 0.18, come = wet * 2.1 - spot.x * 0.9 - n, full = texture2D(ink, spot + off * (1.0 - wet * 0.6)).r, halo = texture2D(ink, spot + off * 3.5, 3.0).r;
  color = mix(color, vec3(0.16, 0.09, 0.05), halo * 0.42 * smoothstep(0.0, 0.25, come)); color = mix(color, vec3(0.03, 0.016, 0.012), full * smoothstep(0.12, 0.5, come));
  vec3 nn = normalize(side); if (!gl_FrontFacing) nn = -nn; float lit = 0.34 + 0.8 * max(0.0, dot(nn, normalize(vec3(-0.3, 0.9, 0.2)))); gl_FragColor = vec4(color * lit, alpha);${FINISH}}`,
  });
  const all = new THREE.Mesh(shape, material);
  all.frustumCulled = false; all.visible = false; all.renderOrder = 2;
  all.userData.unlit = all.userData.moves = true;
  parent.add(all);
  let text = "";
  return {
    all,
    draw(at: { x: number; y: number; z: number }, size: number, open: number, wet: number, words: string, alpha = 1) {
      if (words !== text) { text = words; write(canvas, words); ink.needsUpdate = true; }
      all.visible = alpha > 0.01; all.position.set(at.x, at.y, at.z); all.scale.setScalar(size); uniforms.open.value = Math.max(0.02, open); uniforms.wet.value = wet; uniforms.alpha.value = alpha;
    },
    dispose() { all.removeFromParent(); shape.dispose(); material.dispose(); ink.dispose(); },
  };
}
