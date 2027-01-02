import * as THREE from "three";
import { paintAtlas } from "@/features/perabel/games/yacht/effects/core/atlas";
import { curl } from "@/features/perabel/games/yacht/effects/core/noise";
import { createPool, looks, type Look, type Particle } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { particleFragment, particleVertex } from "@/features/perabel/games/yacht/effects/shaders/particle";

const pull = new THREE.Vector3(), flow = { x: 0, y: 0, z: 0 }, tint = new THREE.Color();
/** Whatever leaves this box around the table is not worth any more work. */
const AWAY = 16;

/** Moves one thing on by some seconds: gravity, air, whirls, what draws it in, and the table it falls on. */
export function move(p: Particle, seconds: number, time: number, floor: number) {
  const { position: at, velocity: v, acceleration: a } = p;
  v.addScaledVector(a, seconds);
  v.y -= p.gravity * seconds;
  if (p.turbulence) {
    curl(at.x * 0.55, at.y * 0.55 - time * 0.3, at.z * 0.55 + p.seed * 0.7, flow);
    v.x += flow.x * p.turbulence * seconds; v.y += flow.y * p.turbulence * seconds; v.z += flow.z * p.turbulence * seconds;
  }
  if (p.attraction || p.vortex) {
    pull.subVectors(p.centre, at);
    const far = pull.length() || 1e-3;
    v.addScaledVector(pull, p.attraction * seconds / far);
    v.x += pull.z / far * p.vortex * seconds; v.z -= pull.x / far * p.vortex * seconds;
    // It has arrived, or it has flown past.
    if (p.attraction > 0 && far < 0.16) return false;
  }
  if (p.drag) v.multiplyScalar(Math.exp(-p.drag * seconds));
  at.addScaledVector(v, seconds);
  if (p.restitution && at.y < floor && v.y < 0) {
    at.y = floor;
    v.y *= -p.restitution; v.x *= 1 - p.friction; v.z *= 1 - p.friction; p.angularVelocity *= 1 - p.friction;
    if (v.y < 0.25) { v.y = 0; p.gravity = 0; p.drag = Math.max(p.drag, 5); p.angularVelocity = 0; }
  }
  p.rotation += p.angularVelocity * seconds;
  return Math.abs(at.x) < AWAY && Math.abs(at.z) < AWAY && at.y < AWAY && at.y > -2;
}

/** All small things of a show. Light is added to the picture in one draw call, smoke and dust cover it in another. */
export function createParticles(parent: THREE.Object3D, size: number, floor: number) {
  const pool = createPool(size), atlas = paintAtlas(), corners = new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3);
  const layer = (solid: boolean) => {
    const shape = new THREE.InstancedBufferGeometry(), parts = (["place", "way", "tone", "form"] as const).map((name) => {
      const part = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4).setUsage(THREE.DynamicDrawUsage);
      shape.setAttribute(name, part);
      return part;
    });
    shape.setAttribute("position", corners);
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    shape.instanceCount = 0;
    const material = new THREE.ShaderMaterial({ vertexShader: particleVertex, fragmentShader: particleFragment, uniforms: { atlas: { value: atlas } }, defines: solid ? { SOLID: "" } : {}, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = solid ? 5 : 8;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { mesh, shape, parts, material };
  };
  const light = layer(false), solid = layer(true);
  let time = 0;
  function write({ shape, parts: [place, way, tone, form] }: typeof light, p: Particle, u: number) {
    const i = shape.instanceCount++, { position: at, velocity: v } = p, bright = p.brightness * (p.twinkle ? 0.25 + 1.1 * Math.sin(time * p.twinkle * 3.14 + p.seed * 40) ** 2 : 1);
    tint.copy(p.color).lerp(p.endColor, u).multiplyScalar(bright);
    // It comes at once and goes slowly.
    const shown = Math.min(1, u * 14) * (1 - u * u) * p.opacity;
    place.setXYZW(i, at.x, at.y, at.z, p.scale * (1 + p.depth * 1.6));
    way.setXYZW(i, v.x, v.y, v.z, p.stretch);
    tone.setXYZW(i, tint.r, tint.g, tint.b, shown);
    form.setXYZW(i, p.rotation, p.textureIndex, p.textureIndex === looks.indexOf("petal") || p.textureIndex === looks.indexOf("flake") ? 0.2 + 0.8 * Math.abs(Math.cos(time * 3 + p.seed * 30)) : 1, p.depth);
  }
  return {
    pool,
    /** Puts one thing somewhere and returns it, so that whoever sends it can say how it flies. */
    send(look: Look, x: number, y: number, z: number): Particle {
      const p = pool.take();
      p.textureIndex = looks.indexOf(look);
      p.position.set(x, y, z);
      return p;
    },
    /** Moves everything on. Returns whether anything still flies. */
    step(seconds: number) {
      time += seconds;
      light.shape.instanceCount = solid.shape.instanceCount = 0;
      pool.each((p) => {
        if (p.wait > 0) { p.wait -= seconds; return true; }
        p.age += seconds;
        if (p.age >= p.lifetime || !move(p, seconds, time, floor)) return false;
        const u = p.age / p.lifetime;
        p.scale = p.startScale + (p.endScale - p.startScale) * u;
        write(p.solid ? solid : light, p, u);
        return true;
      });
      for (const { shape, parts } of [light, solid]) if (shape.instanceCount) for (const part of parts) { part.clearUpdateRanges(); part.addUpdateRange(0, shape.instanceCount * 4); part.needsUpdate = true; }
      return pool.live > 0;
    },
    clear() { pool.clear(); light.shape.instanceCount = solid.shape.instanceCount = 0; },
    dispose() {
      atlas.dispose();
      for (const { mesh, shape, material } of [light, solid]) { mesh.removeFromParent(); shape.dispose(); material.dispose(); }
    },
  };
}
export type Particles = ReturnType<typeof createParticles>;
