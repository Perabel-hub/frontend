import type * as THREE from "three";
import { createArms } from "@/features/perabel/games/skullking/effects/models/arms";
import { createDeck } from "@/features/perabel/games/skullking/effects/models/deck";
import { createFlag } from "@/features/perabel/games/skullking/effects/models/flag";
import { createParchment } from "@/features/perabel/games/skullking/effects/models/parchment";
import { createSplashes } from "@/features/perabel/games/skullking/effects/models/splash";
import { createAnchor, createChest, createRegalia, createStamps } from "@/features/perabel/games/skullking/effects/models/treasure";
import { createWhaleBody } from "@/features/perabel/games/skullking/effects/models/whale";

/** Everything with a shape of its own. All of it is made once and hidden until a show asks for it in a picture. */
export function createModels(parent: THREE.Object3D, shadows: boolean) {
  const splashes = createSplashes(parent, 6), arms = createArms(parent, 12), whale = createWhaleBody(parent), flag = createFlag(parent, shadows), chest = createChest(parent, shadows), crown = createRegalia(parent, shadows), anchor = createAnchor(parent, shadows), stamps = createStamps(parent, shadows), deck = createDeck(parent, 110), map = createParchment(parent);
  const single = [whale, flag, chest, crown, anchor, map];
  return {
    splashes, arms, whale, flag, chest, crown, anchor, stamps, deck, map,
    begin(now: number) { splashes.begin(now); arms.begin(now); deck.begin(); stamps.begin(); crown.hide(); for (const { all } of single) all.visible = false; whale.uniforms.time.value = flag.uniforms.time.value = now; },
    end() { arms.end(); deck.end(); },
    /** Shows all of them once, far below the table. */
    warm() { for (const { all } of single) { all.visible = true; all.position.set(0, -30, 0); } stamps.draw(0, -30, 0, 1); for (const mesh of [...splashes.meshes, arms.mesh, deck.mesh]) mesh.visible = true; },
    dispose() { for (const one of [splashes, arms, stamps, deck, ...single]) one.dispose(); },
  };
}
export type Models = ReturnType<typeof createModels>;
