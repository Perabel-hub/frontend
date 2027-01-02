import * as THREE from "three";

/** What a small thing looks like. The order is that of the pictures in the atlas. */
export const looks = ["soft", "star", "streak", "smoke", "wisp", "mote", "bubble", "hexagon", "petal", "square", "triangle", "sparkle", "disc", "flare", "flake", "diamond"] as const;
export type Look = (typeof looks)[number];

/** One small thing that flies. Each has its own way, size, colour and luck, so no two of them look the same. */
export type Particle = {
  live: boolean;
  position: THREE.Vector3; velocity: THREE.Vector3; acceleration: THREE.Vector3;
  rotation: number; angularVelocity: number;
  scale: number; startScale: number; endScale: number;
  lifetime: number; age: number; /** Seconds until it is seen. */ wait: number;
  gravity: number; drag: number; /** How strongly the air swirls it about. */ turbulence: number;
  opacity: number; color: THREE.Color; /** The colour it has cooled down to at its end. */ endColor: THREE.Color; brightness: number;
  /** How much of its speed is left after it has met the table, and how much the table slows it down. Without the first it flies through. */
  restitution: number; friction: number;
  /** What draws it in or pushes it away, and how fast it is led around that place. */
  centre: THREE.Vector3; attraction: number; vortex: number;
  /** How far its speed draws it out, and how often it twinkles in a second. */
  stretch: number; twinkle: number;
  seed: number; /** From 0, in focus, to 1, very close to the eye and blurred. */ depth: number; textureIndex: number;
  /** Covers what is behind it instead of adding light. */
  solid: boolean;
};
const make = (): Particle => ({
  live: false, position: new THREE.Vector3(), velocity: new THREE.Vector3(), acceleration: new THREE.Vector3(), rotation: 0, angularVelocity: 0, scale: 0, startScale: 0, endScale: 0, lifetime: 1, age: 0, wait: 0,
  gravity: 0, drag: 0, turbulence: 0, opacity: 1, color: new THREE.Color(), endColor: new THREE.Color(), brightness: 1, restitution: 0, friction: 0, centre: new THREE.Vector3(), attraction: 0, vortex: 0, stretch: 0, twinkle: 0, seed: 0, depth: 0, textureIndex: 0, solid: false,
});

/** A fixed number of things that are used again and again, so that nothing is made while a show runs. */
export function createPool(size: number) {
  const all = Array.from({ length: size }, make);
  /** Live ones come first. */
  let live = 0;
  return {
    size,
    get live() { return live; },
    /** A thing at rest with the usual values, or the oldest place when there is none left. */
    take(): Particle {
      if (live === size) { const [old] = all.splice(0, 1); all.push(old); live--; }
      const p = all[live++];
      p.live = true;
      p.velocity.set(0, 0, 0); p.acceleration.set(0, 0, 0); p.centre.set(0, 0, 0);
      p.rotation = Math.random() * 6.283; p.angularVelocity = 0; p.startScale = 0.1; p.endScale = 0; p.scale = 0; p.lifetime = 1; p.age = p.wait = 0;
      p.gravity = p.drag = p.turbulence = 0; p.opacity = 1; p.brightness = 1.6; p.color.set("#fff"); p.endColor.set("#fff"); p.restitution = 0; p.friction = 0.3; p.attraction = p.vortex = p.stretch = p.twinkle = p.depth = 0;
      p.seed = Math.random(); p.textureIndex = 0; p.solid = false;
      return p;
    },
    /** Goes over all live ones. Those for which `run` returns false are free again. */
    each(run: (p: Particle) => boolean) {
      for (let i = 0; i < live;) {
        const p = all[i];
        if (run(p)) { i++; continue; }
        p.live = false;
        live--;
        all[i] = all[live];
        all[live] = p;
      }
    },
    clear() { for (const p of all) p.live = false; live = 0; },
  };
}
export type Pool = ReturnType<typeof createPool>;
