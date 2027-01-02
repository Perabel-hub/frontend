import * as THREE from "three";
import { sheet } from "@/features/perabel/games/table/stage/textures";

/** What is drawn flat on the board or on a stone. Each is a formula, so its edge is sharp at any size. */
const looks = ["ring", "square", "frame", "cross", "soft"] as const;
export type SignLook = (typeof looks)[number];
/** The end of a sign: its colour is shown as it was chosen. */
const out = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
const vertex = /* glsl */ `
attribute vec4 place, tone; attribute vec2 more; varying vec2 at; varying vec4 vTone; varying float vLine; flat varying int look;
void main() { at = position.xy; vTone = tone; vLine = more.y; look = int(more.x + 0.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(place.x + at.x * place.w, place.y, place.z + at.y * place.w, 1.0); }`;
const fragment = /* glsl */ `
varying vec2 at; varying vec4 vTone; varying float vLine; flat varying int look;
void main() {
  float r = length(at), w = fwidth(r) + 1e-4, a = 0.0; vec3 tint = vTone.rgb;
  if (look == 0) a = (1.0 - smoothstep(vLine - w, vLine + w, abs(r - 0.86))) * (1.0 - smoothstep(0.98, 1.0, r));
  else if (look == 1 || look == 2) {
    vec2 q = abs(at) - 0.66; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16, fw = fwidth(d) + 1e-4;
    a = 1.0 - smoothstep(-fw, fw, d);
    // A small tile has a fine outline that tells it from the wood and from its stone.
    if (look == 1) tint = mix(tint, dot(tint, vec3(0.33)) > 0.3 ? vec3(0.10, 0.075, 0.05) : vec3(0.62, 0.52, 0.37), smoothstep(-0.17 - fw, -0.17 + fw, d) * 0.85);
    else a *= smoothstep(-vLine * 2.0 - fw, -vLine * 2.0 + fw, d);
  } else if (look == 3) {
    vec2 q = abs(at); float along = clamp(dot(q, vec2(0.7071)), 0.0, 0.78), d = length(q - vec2(0.7071) * along), fw = fwidth(d) + 1e-4;
    a = 1.0 - smoothstep(vLine - fw, vLine + fw, d);
  } else { float fall = max(0.0, 1.0 - r); a = fall * fall * (3.0 - 2.0 * fall); }
  a *= vTone.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(tint, a);${out}
}`;

/** All signs of the board, told anew whenever something about them changes and drawn in one call. */
export function createSigns(scene: THREE.Object3D, most: number) {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.instanceCount = 0;
  const part = (name: string, size: number) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; };
  const place = part("place", 4), tone = part("tone", 4), more = part("more", 2), tint = new THREE.Color();
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.userData.unlit = mesh.userData.moves = true;
  scene.add(mesh);
  return {
    begin() { shape.instanceCount = 0; },
    /** `size` is half its width and `line` the thickness of its strokes, as a part of that. */
    draw(look: SignLook, x: number, y: number, z: number, size: number, color: number, alpha = 1, line = 0.06) {
      const i = shape.instanceCount;
      if (i >= most || alpha <= 0.004) return;
      shape.instanceCount++;
      tint.set(color);
      place.setXYZW(i, x, y, z, size); tone.setXYZW(i, tint.r, tint.g, tint.b, alpha); more.setXY(i, looks.indexOf(look), line);
    },
    end() { place.needsUpdate = tone.needsUpdate = more.needsUpdate = true; },
  };
}
export type Signs = ReturnType<typeof createSigns>;

/** A small tag of dark wood that a player lays down instead of a stone. */
export function createTag(scene: THREE.Object3D, text: string, anisotropy: number) {
  const { context: c, texture } = sheet(512, 192);
  c.beginPath();
  c.roundRect(10, 10, 492, 172, 34);
  const wood = c.createLinearGradient(0, 0, 0, 192);
  wood.addColorStop(0, "#54331d"); wood.addColorStop(1, "#2e1a0e");
  c.fillStyle = wood;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = "#c9995666";
  c.stroke();
  c.fillStyle = "#f6e6c6";
  c.font = `700 ${Math.min(92, 760 / Math.max(3, text.length * 0.9 + 3))}px "Nanum Myeongjo", "Noto Serif KR", "Yu Mincho", Georgia, serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 256, 102, 430);
  texture.anisotropy = anisotropy;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1 * 192 / 512).rotateX(-Math.PI / 2), material);
  mesh.visible = false;
  mesh.renderOrder = 7;
  mesh.userData.unlit = mesh.userData.moves = true;
  scene.add(mesh);
  return {
    show(x: number, y: number, z: number, alpha: number) { mesh.visible = alpha > 0.004; mesh.position.set(x, y, z); material.opacity = alpha; },
    hide() { mesh.visible = false; },
    dispose() { texture.dispose(); },
  };
}
