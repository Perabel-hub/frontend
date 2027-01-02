import * as THREE from "three";

/** One or two lamps of the shows, which throw their colour on dice, tray and table, and the darkness around them. They are always there, because a new lamp would make every finish start over. */
export function createLighting(parent: THREE.Object3D, rich: boolean, mood: { dim: number }) {
  const lamps = Array.from({ length: rich ? 2 : 1 }, () => { const lamp = new THREE.PointLight(0xffffff, 0, 13, 1.5); parent.add(lamp); return lamp; });
  let dim = 0;
  return {
    main: lamps[0],
    begin() { for (const lamp of lamps) lamp.intensity = 0; dim = 0; },
    /** Shines from here. Of two weak devices' lamps only the first is drawn. */
    shine(which: 0 | 1, at: { x: number; y: number; z: number }, color: THREE.Color, strength: number) {
      const lamp = lamps[which];
      if (!lamp) return;
      lamp.position.set(at.x, at.y, at.z);
      lamp.color.copy(color);
      lamp.intensity = strength;
    },
    /** How dark the room becomes, from 0 to 1. */
    dim(much: number) { dim = Math.max(dim, much); },
    end() { mood.dim = dim; },
    dispose() { mood.dim = 0; for (const lamp of lamps) { lamp.removeFromParent(); lamp.dispose(); } },
  };
}
export type Lighting = ReturnType<typeof createLighting>;
