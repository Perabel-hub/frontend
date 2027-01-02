import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";

const LONG = 4, BODY = [0.02, 0.3, 0.45, 0.55, 0.6, 0.62, 0.61, 0.57, 0.5, 0.41, 0.31, 0.22, 0.15, 0.1, 0.07];
/** A white whale. Its head leads, and each part of the body does a moment later what the one before it did, so its back is bent along the way it has swum. */
export function createWhaleBody(parent: THREE.Object3D) {
  const uniforms = { time: { value: 0 }, bow: { value: 0 }, beat: { value: 0 }, wet: { value: 1 }, edge: { value: 0 } }, all = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `uniform float time, bow, beat; varying vec3 side, place, look, world;
void main() {
  vec3 at = position; float s = clamp(-at.x / ${LONG.toFixed(1)}, 0.0, 1.25), a = bow * s * s + sin(beat - s * 3.4) * 0.34 * s * s, e = 0.02; vec2 mid = vec2(0.0);
  for (int i = 0; i < 6; i++) { float w = s * (float(i) + 0.5) / 6.0, b = bow * w * w + sin(beat - w * 3.4) * 0.34 * w * w; mid += vec2(-cos(b), -sin(b)) * s / 6.0; }
  float c = cos(a), d = sin(a); vec2 up = vec2(-d, c); vec3 p = vec3(mid * ${LONG.toFixed(1)} + up * at.y, at.z); vec3 n = vec3(mat2(c, d, -d, c) * normal.xy, normal.z);
  place = position; side = normalize(normalMatrix * n); world = (modelMatrix * vec4(p, 1.0)).xyz; vec4 seen = modelViewMatrix * vec4(p, 1.0); look = seen.xyz; gl_Position = projectionMatrix * seen;
}`,
    fragmentShader: `uniform float time, wet, edge; varying vec3 side, place, look, world; ${FX_NOISE}
void main() {
  if (world.y < 0.0) discard;
  vec3 n = normalize(side), eye = normalize(-look); if (!gl_FrontFacing) n = -n; float s = -place.x / ${LONG.toFixed(1)}, low = smoothstep(0.08, -0.2, place.y);
  float fold = abs(fract(atan(place.z, -place.y) * 5.6) - 0.5) * 2.0, folds = low * smoothstep(0.6, 0.45, s) * smoothstep(0.02, 0.12, s), groove = smoothstep(0.25, 0.0, fold) * folds; n = normalize(n + vec3(0.0, 0.0, (fold - 0.5) * 0.35 * folds));
  vec3 skin = mix(vec3(0.42, 0.52, 0.62), vec3(0.93, 0.96, 0.98), 0.35 + 0.65 * mist(place.xz * 1.7 + place.y)); skin *= 1.0 - 0.28 * smoothstep(0.62, 0.75, mist(vec2(place.x * 7.0, place.z * 9.0 + place.y * 6.0))); skin = mix(skin, vec3(0.13, 0.22, 0.32), groove * 0.85);
  // Old scars and barnacles.
  skin *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(simplex(vec2(place.x * 1.1, place.z * 2.3)) - 0.35)); float knob = smoothstep(0.75, 0.9, mist(place.xz * 13.0)) * smoothstep(0.35, 0.05, s); skin = mix(skin, vec3(0.75, 0.72, 0.62), knob);
  float mouth = smoothstep(0.022, 0.006, abs(place.y + 0.09 + s * 0.4)) * step(s, 0.3) * step(0.02, s); skin = mix(skin, vec3(0.1, 0.17, 0.24), mouth);
  float ball = length(vec2(place.x + 1.15, place.y + 0.02)); skin = mix(skin, vec3(0.3, 0.38, 0.46), smoothstep(0.13, 0.1, ball)); skin = mix(skin, vec3(0.01, 0.015, 0.03), smoothstep(0.07, 0.055, ball)); skin = mix(skin, vec3(1.0), smoothstep(0.025, 0.015, length(vec2(place.x + 1.13, place.y - 0.005))));
  float lit = clamp(dot(n, normalize(vec3(-0.4, 0.7, 0.6))), 0.0, 1.0), rim = pow(1.0 - abs(dot(n, eye)), 2.4), run = mist(vec2(place.x * 2.2, place.z * 7.0 + place.y * 5.0 + time * 2.4)), shine = pow(clamp(dot(reflect(-normalize(vec3(-0.3, 0.7, 0.62)), normalize(n + (run - 0.5) * 0.5)), eye), 0.0, 1.0), 18.0) * (0.35 + run) * wet;
  // A sheet of water still runs down its sides.
  float film = smoothstep(0.55, 0.78, run) * wet * 0.5, foam = smoothstep(0.35, 0.0, world.y) * mist(world.xz * 5.0 + time);
  vec3 color = skin * (0.2 + 0.82 * lit) + vec3(0.16, 0.5, 0.75) * rim * 0.6; color = mix(color, vec3(0.5, 0.78, 0.92) * (0.35 + lit), film * 0.55) + shine * 0.9; color = mix(color, vec3(0.9, 0.98, 1.0), foam);
  gl_FragColor = vec4(color, 1.0);${FINISH}}`,
  });
  const outline = new THREE.CatmullRomCurve3(BODY.map((r, i) => new THREE.Vector3(r, i / (BODY.length - 1) * LONG, 0))).getPoints(60).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y));
  const body = new THREE.LatheGeometry(outline, 36).rotateZ(Math.PI / 2).scale(1, 0.94, 1.08), lobe = new THREE.Shape();
  lobe.moveTo(0.16, 0); lobe.bezierCurveTo(0.02, 0.45, -0.3, 0.95, -0.95, 1.3); lobe.bezierCurveTo(-0.78, 0.8, -0.66, 0.35, -0.42, 0); lobe.bezierCurveTo(-0.66, -0.35, -0.78, -0.8, -0.95, -1.3); lobe.bezierCurveTo(-0.3, -0.95, 0.02, -0.45, 0.16, 0);
  const tail = new THREE.ExtrudeGeometry(lobe, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(-LONG + 0.05, -0.02, 0);
  const fin = (side: number) => new THREE.SphereGeometry(1, 20, 12).scale(0.26, 0.05, 0.78).rotateY(side * 0.75).rotateX(side * 0.35).translate(-1.65, -0.28, side * 1.02);
  const back = new THREE.ConeGeometry(0.16, 0.34, 14).scale(1.5, 1, 0.3).rotateZ(0.6).translate(-2.75, 0.48, 0), shapes = [body, tail, fin(1), fin(-1), back];
  all.visible = false;
  all.userData.moves = true;
  for (const shape of shapes) { const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; mesh.userData.unlit = mesh.userData.moves = true; all.add(mesh); }
  parent.add(all);
  return { all, uniforms, dispose() { all.removeFromParent(); for (const shape of shapes) shape.dispose(); material.dispose(); } };
}
