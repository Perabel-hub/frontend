import * as THREE from "three";
import type { Arrival } from "@/features/perabel/games/table-game/scene/entry";
import { ENTRY_MS } from "@/features/perabel/games/table-game/things";

/** How long the flag is seen, from when it begins to rise until it has sunk again. */
const WAVED_MS = 1750, HIGH = 1.75;
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), turned = new THREE.Quaternion();
const smooth = (t: number) => t * t * (3 - 2 * t), part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

/** A card that gives up: it flutters down like a leaf, and a white flag is waved above it. */
export function createFlag(on: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, turnTo: THREE.Quaternion, start: number, late: number): Arrival {
  const all = new THREE.Group(), time = { value: 0 };
  const cloth = new THREE.ShaderMaterial({
    uniforms: { time }, side: THREE.DoubleSide,
    vertexShader: `uniform float time; varying vec2 spot; varying float slope;
void main() {
  spot = uv; float free = uv.x, beat = uv.x * 7.0 - time * 9.0 + uv.y * 1.2; vec3 at = position;
  at.z += sin(beat) * 0.15 * free; at.y += sin(beat * 0.5 + 1.0) * 0.06 * free - free * free * 0.1; slope = cos(beat) * free;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `varying vec2 spot; varying float slope;
void main() {
  vec3 color = mix(vec3(0.5, 0.6, 0.72), vec3(1.0, 0.99, 0.95), smoothstep(-1.0, 0.55, slope));
  float hem = min(min(spot.y, 1.0 - spot.y), 1.0 - spot.x); color *= 0.86 + 0.14 * smoothstep(0.02, 0.05, hem);
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  cloth.userData.own = true;
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, HIGH, 10).translate(0, HIGH / 2, 0), wood), flag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.74, 18, 6).translate(0.575, 0, 0), cloth);
  pole.castShadow = true;
  flag.position.set(0.03, HIGH - 0.4, 0);
  all.add(pole, flag);
  all.position.set(to.x - 0.35, to.y, to.z - 0.15);
  all.visible = false;
  on.add(all);
  const long = ENTRY_MS.flag;
  let landed = false;
  return {
    get lies() { return landed; },
    step(now, card) {
      if (!landed) {
        const t = Math.min(1, Math.max(0, (now - start) / long)), air = 1 - smooth(t), sway = Math.sin(t * Math.PI * 3) * air;
        card.position.lerpVectors(from, to, smooth(Math.min(1, t * 1.5)));
        card.position.y = to.y + air * 2 + Math.sin(Math.PI * t) * 0.4;
        card.position.x += sway * 0.75;
        card.quaternion.copy(turnTo).premultiply(turned.setFromAxisAngle(Z, -sway * 0.7)).multiply(turned.setFromAxisAngle(Y, sway * 0.5));
        card.scale.setScalar(1);
        if (t < 1) return "way";
        landed = true;
        return "land";
      }
      const t = (now - start - long - late) / WAVED_MS;
      // It does not stay behind when the card is taken away.
      if (t >= 1 || Math.hypot(card.position.x - to.x, card.position.z - to.z) > 0.3) return "over";
      const up = smooth(part(t, 0, 0.14)) * (1 - smooth(part(t, 0.86, 1)));
      time.value = Math.max(0, t) * WAVED_MS / 1000;
      all.visible = up > 0.001;
      all.scale.setScalar(Math.max(0.001, up));
      all.rotation.set(-0.16, 0, Math.sin(time.value * 5.5) * 0.24);
      return "after";
    },
    shake: () => 0,
    dispose() { all.removeFromParent(); for (const mesh of [pole, flag]) mesh.geometry.dispose(); cloth.dispose(); wood.dispose(); },
  };
}
