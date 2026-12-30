import type { Kind } from "@/features/perabel/simulation/rps/rps-engine";

export const KIND_COLORS = ["#aeb8b0", "#ecc566", "#e0654e"] as const;
/** Half the angle between the blades, from nearly shut to wide open. */
export const BLADES = [11, 17, 23, 29];
const PIVOT = { x: 32, y: 33 }, HANDLE = { x: 7, y: 14 };

/** Centers of both eyes on the 64 by 64 picture. The scissors look out of their handles. */
export function eyesOf(kind: Kind, blades = 1): readonly [x: number, y: number][] {
  if (kind === 0) return [[25, 32], [40, 32]];
  if (kind === 1) return [[26, 30], [40, 30]];
  const angle = BLADES[blades] * Math.PI / 180;
  const dx = HANDLE.x * Math.cos(angle) + HANDLE.y * Math.sin(angle), dy = HANDLE.y * Math.cos(angle) - HANDLE.x * Math.sin(angle);
  return [[PIVOT.x - dx, PIVOT.y + dy], [PIVOT.x + dx, PIVOT.y + dy]];
}

const eyeWhites = (kind: Kind) => eyesOf(kind).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="#0004" stroke-width="1"/>`).join("");
const ROCK = "M8 39L13 22L25 12L42 11L54 22L57 38L50 51L34 56L16 52Z";
const SHEET = "M13 9H42L52 19V53Q43 50 33 54Q23 58 13 54Z";

const PICTURES: readonly ((blades: number) => string)[] = [
  () => `<defs><linearGradient id="a" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#e0e4dc"/><stop offset=".55" stop-color="#a5afa6"/><stop offset="1" stop-color="#717c75"/></linearGradient></defs>
    <path d="${ROCK}" fill="url(#a)"/>
    <path d="M13 22L25 12L42 11L36 20L20 24Z" fill="#fff" opacity=".5"/>
    <path d="M42 11L54 22L49 29L36 20Z" fill="#fff" opacity=".2"/>
    <path d="M13 22L20 24L17 42L8 39Z" fill="#fff" opacity=".16"/>
    <path d="M8 39L17 42L33 47L48 43L57 38L50 51L34 56L16 52Z" fill="#1f2b25" opacity=".24"/>
    <path d="M33 47L34 56L50 51L48 43Z" fill="#1f2b25" opacity=".14"/>
    <path d="M49 29l-3 5 4 4M27 16l3 3 4-1" fill="none" stroke="#56625b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <g fill="#5d6962" opacity=".6"><circle cx="17" cy="30" r="1"/><circle cx="43" cy="17" r="1.1"/><circle cx="24" cy="51" r="1.2"/><circle cx="46" cy="48" r="1"/></g>
    <path d="${ROCK}" fill="none" stroke="#3f4a44" stroke-width="2.2" stroke-linejoin="round"/>
    ${eyeWhites(0)}<path d="M29.5 42Q32.5 45 35.5 42" fill="none" stroke="#3f4a44" stroke-width="2" stroke-linecap="round"/>`,
  () => `<defs><linearGradient id="b" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#fffef8"/><stop offset="1" stop-color="#f0dfb4"/></linearGradient></defs>
    <path d="${SHEET}" fill="url(#b)"/>
    <path d="M13 47Q23 51 33 47Q43 43 52 46V53Q43 50 33 54Q23 58 13 54Z" fill="#b98f3c" opacity=".2"/>
    <path d="M19 16H35M19 21H30M20 45H31M38 43H46" stroke="#cdb27a" stroke-width="1.8" stroke-linecap="round"/>
    <path d="${SHEET}" fill="none" stroke="#8d6a26" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M42 9V17Q42 19 44 19H52Z" fill="#e2c987" stroke="#8d6a26" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="19.5" cy="37" rx="3" ry="1.9" fill="#ee9a78" opacity=".7"/><ellipse cx="46.5" cy="37" rx="3" ry="1.9" fill="#ee9a78" opacity=".7"/>
    ${eyeWhites(1)}<path d="M30 38.5Q33 42 36 38.5" fill="none" stroke="#6d5018" stroke-width="2" stroke-linecap="round"/>`,
  blades => {
    const { x, y } = PIVOT;
    const half = (side: 1 | -1) => `<g transform="rotate(${BLADES[blades] * side} ${x} ${y})">
      <path d="M${x - side * 2} ${y}L${x - side * HANDLE.x} ${y + HANDLE.y - 7}" stroke="#a93a28" stroke-width="6" stroke-linecap="round"/>
      <path d="M${x - 3.6} ${y + 4}L${x - 3.2} 9Q${x + side * 3} 1 ${x + 3.2} 9L${x + 3.6} ${y + 4}Z" fill="url(#c)" stroke="#4d5963" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M${x + side * 1.2} 11V${y - 5}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
      <circle cx="${x - side * HANDLE.x}" cy="${y + HANDLE.y}" r="8" fill="#fff" stroke="#7f2718" stroke-width="6"/>
      <circle cx="${x - side * HANDLE.x}" cy="${y + HANDLE.y}" r="8" fill="none" stroke="#e0654e" stroke-width="3.6"/></g>`;
    return `<defs><linearGradient id="c"><stop stop-color="#f3f7fa"/><stop offset=".5" stop-color="#b9c5ce"/><stop offset="1" stop-color="#8c9aa5"/></linearGradient></defs>
      ${half(1)}${half(-1)}<circle cx="${x}" cy="${y}" r="3.4" fill="#f1d28a" stroke="#6d5018" stroke-width="1.5"/>`;
  },
];
const url = (content: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${content.replace(/\s*\n\s*/g, "")}</svg>`)}`;

/** The picture without pupils, which the simulation moves by itself. */
export const kindPicture = (kind: Kind, blades = 1) => url(PICTURES[kind](blades));
/** A complete picture for buttons and lists. */
export const kindPortrait = (kind: Kind) =>
  url(PICTURES[kind](1) + eyesOf(kind).map(([x, y]) => `<circle cx="${x + .8}" cy="${y + .6}" r="3" fill="#1d2420"/><circle cx="${x + 1.8}" cy="${y - .6}" r="1" fill="#fff"/>`).join(""));
