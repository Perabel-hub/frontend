import * as THREE from "three";
import { clock } from "@/features/perabel/shared/effects/clock";
import { upright, type Pose } from "@/features/perabel/games/table/stage/models";

type Path = {
  from: Pose;
  to: Pose;
  duration: number;
  delay?: number;
  /** How high it is lifted on the way. Without this it drops, faster and faster. */
  arc?: number;
  /** Extra turns that end exactly in the final pose, for a disc turned over or a die that tumbles. */
  spin?: { axis: THREE.Vector3; angle: number };
  done?: () => void;
};
type Flight = Path & { object: THREE.Object3D; start: number };

/** Things on their way over the table. They are taken away together when the last one has arrived. */
export function createMotion(scene: THREE.Object3D) {
  let flights: Flight[] = [];
  const twist = new THREE.Quaternion();
  function pose({ object, from, to, arc = 0, spin }: Flight, t: number) {
    const eased = arc ? t * t * (3 - 2 * t) : t * t;
    object.position.lerpVectors(from.at, to.at, eased);
    object.position.y += Math.sin(Math.PI * eased) * arc;
    object.scale.setScalar(THREE.MathUtils.lerp(from.scale ?? 1, to.scale ?? 1, eased));
    object.quaternion.slerpQuaternions(from.turn ?? upright, to.turn ?? upright, eased);
    if (spin) object.quaternion.premultiply(twist.setFromAxisAngle(spin.axis, spin.angle * (1 - eased)));
  }
  return {
    get busy() { return flights.length > 0; },
    fly(object: THREE.Object3D, path: Path) {
      const flight = { ...path, object, start: clock.now() + (path.delay ?? 0) };
      pose(flight, 0);
      scene.add(object);
      flights.push(flight);
    },
    /** Moves everything to this moment. Returns true once, when all of it has arrived. */
    step(now: number) {
      if (!flights.length) return false;
      for (const flight of flights) {
        const t = Math.max(0, Math.min(1, (now - flight.start) / flight.duration));
        pose(flight, t);
        if (t === 1 && flight.done) { flight.done(); flight.done = undefined; }
      }
      return flights.every(({ start, duration }) => now >= start + duration);
    },
    clear() {
      for (const { object } of flights) scene.remove(object);
      flights = [];
    },
  };
}
export type Motion = ReturnType<typeof createMotion>;
