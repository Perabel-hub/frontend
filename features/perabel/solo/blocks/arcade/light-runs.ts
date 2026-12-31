import * as THREE from "three";
import { noise } from "@/features/perabel/games/table/stage/effects/noise";
import { COLUMNS } from "@/features/perabel/solo/blocks/block-engine";

const end = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>", WIDE = COLUMNS + 5;
const LAST = .5, FLASH = .15;
const made = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader,
});

/** Light on the board: a run along every full row, the trail of a block that was dropped, and the flash where it lands. */
export function createLightRuns(face: THREE.Object3D, z: number) {
  const add = (shape: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.visible = false;
    mesh.renderOrder = 3;
    mesh.userData.moves = mesh.userData.unlit = true;
    face.add(mesh);
    return mesh;
  };
  const row = new THREE.PlaneGeometry(WIDE, 2.4), cell = new THREE.PlaneGeometry(1, 1);
  const runs = Array.from({ length: 4 }, () => ({ t: Infinity, wait: 0, mesh: add(row, made(/* glsl */ `
    varying vec2 at; uniform float t, strength; uniform vec3 color; ${noise}
    void main() {
      vec2 p = vec2((at.x - 0.5) * ${WIDE.toFixed(1)}, (at.y - 0.5) * 2.4);
      // Two fronts leave the middle and are fast at first; behind them the light thins to a line.
      float front = ${(WIDE / 2 + 1).toFixed(1)} * (1.0 - pow(1.0 - min(t * 1.35, 1.0), 2.6)), off = front - abs(p.x), lit = smoothstep(0.0, 0.35, off), old = 1.0 - t;
      float body = exp(-pow(p.y / mix(0.42, 0.06, smoothstep(0.1, 0.75, t)), 2.0)), halo = exp(-p.y * p.y * 3.2) * 0.3, head = exp(-off * off * 1.6) * exp(-p.y * p.y * 2.2) * 1.5;
      float grain = 0.65 + 0.6 * noise3(vec3(p.x * 1.6 - sign(p.x) * t * 14.0, p.y * 3.0, t * 5.0));
      float ends = smoothstep(${(WIDE / 2).toFixed(1)}, ${(WIDE / 2 - 2.4).toFixed(1)}, abs(p.x));
      gl_FragColor = vec4(mix(color, vec3(1.0), body * 0.65) * (body * 1.5 * grain + halo + head * old) * lit * old * old * ends * strength, 1.0); ${end}
    }`, { t: { value: 0 }, strength: { value: 1 }, color: { value: new THREE.Color() } })) }));
  const trails = Array.from({ length: 4 }, () => add(cell, made(/* glsl */ `
    varying vec2 at; uniform float t, high, luck; uniform vec3 color; ${noise}
    void main() {
      float up = at.y, across = abs(at.x - 0.5) * 2.0, side = 1.0 - smoothstep(0.72, 1.0, across);
      // It is torn off from above, and streams down into the block.
      float left = smoothstep(1.0 - t * 1.25, 0.72 - t * 1.25, up), lines = 0.45 + 0.75 * noise3(vec3(at.x * 9.0 + luck * 17.0, up * high * 0.16 + t * 2.0, luck));
      float core = exp(-across * across * 5.0) * pow(1.0 - up, 2.0);
      gl_FragColor = vec4((color * lines * pow(1.0 - up, 1.25) * 0.8 + vec3(1.0) * core * 0.35) * side * left * (1.0 - t), 1.0); ${end}
    }`, { t: { value: 0 }, high: { value: 1 }, luck: { value: 0 }, color: { value: new THREE.Color() } })));
  const flares = Array.from({ length: 4 }, () => add(cell, made(/* glsl */ `
    varying vec2 at; uniform float t; uniform vec3 color;
    void main() { vec2 q = abs(at - 0.5) * 3.2; float d = length(max(q - 0.42, 0.0)); gl_FragColor = vec4(mix(color, vec3(1.0), 0.6) * (1.0 - smoothstep(0.0, 1.0, d)) * (1.0 - t) * (1.0 - t) * 1.1, 1.0); ${end} }`, { t: { value: 0 }, color: { value: new THREE.Color() } })));
  let fallen = 1, struck = 1;
  return {
    /** Light runs along a row at this height after some seconds. */
    run(at: number, x: number, y: number, color: string, strength: number, wait: number) {
      const each = runs[at];
      each.t = 0; each.wait = wait;
      each.mesh.position.set(x, y, z + .62);
      each.mesh.material.uniforms.color.value.set(color);
      each.mesh.material.uniforms.strength.value = strength;
    },
    /** A block came down here: its cells by their middle, and how far it fell. */
    drop(cells: readonly { x: number; y: number; top: boolean }[], distance: number, color: string) {
      let at = 0;
      for (const { x, y, top } of cells) if (top && distance > .5 && at < 4) {
        const trail = trails[at++], u = trail.material.uniforms;
        trail.visible = true;
        trail.scale.set(.96, distance, 1);
        trail.position.set(x, y + .5 + distance / 2, z);
        u.high.value = distance; u.luck.value = Math.random(); u.color.value.set(color);
      }
      for (; at < 4; at++) trails[at].visible = false;
      flares.forEach((flare, i) => { flare.visible = true; flare.scale.setScalar(2); flare.position.set(cells[i].x, cells[i].y, z + .56); flare.material.uniforms.color.value.set(color); });
      fallen = struck = 0;
    },
    clear() { for (const each of runs) { each.t = Infinity; each.mesh.visible = false; } for (const mesh of [...trails, ...flares]) mesh.visible = false; fallen = struck = 1; },
    warm(on: boolean) { for (const mesh of [runs[0].mesh, trails[0], flares[0]]) mesh.visible = on; },
    step(seconds: number) {
      let moving = false;
      for (const each of runs) {
        if (each.t === Infinity) continue;
        moving = true;
        if (each.wait > 0) { each.wait -= seconds; continue; }
        each.t += seconds / LAST;
        each.mesh.visible = each.t < 1;
        each.mesh.material.uniforms.t.value = each.t;
        if (each.t >= 1) each.t = Infinity;
      }
      if (fallen < 1) { fallen = Math.min(1, fallen + seconds / .3); moving = true; for (const trail of trails) { trail.material.uniforms.t.value = fallen; if (fallen === 1) trail.visible = false; } }
      if (struck < 1) { struck = Math.min(1, struck + seconds / FLASH); moving = true; for (const flare of flares) { flare.material.uniforms.t.value = struck; if (struck === 1) flare.visible = false; } }
      return moving;
    },
  };
}
