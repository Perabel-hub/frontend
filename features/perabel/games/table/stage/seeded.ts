/** Numbers from 0 to 1 that come in the same order every time, for scratches and grain that never change. */
export const seeded = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
