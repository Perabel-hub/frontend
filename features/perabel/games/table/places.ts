/** Where the 3D table stands. Kept apart from the 3D engine, because the menu lists the places before it is downloaded. */
export const places = ["cafe", "tavern", "hanok", "study", "plain"] as const;
export type Place = (typeof places)[number];
export const placeNames: Record<Place, string> = { cafe: "카페", tavern: "선술집", hanok: "한옥", study: "서재", plain: "테이블" };
export const isPlace = (value: unknown): value is Place => places.includes(value as Place);
