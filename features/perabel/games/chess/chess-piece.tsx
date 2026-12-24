import { useId } from "react";

// Each carving shares a foot line but has a distinct crown and shoulder profile.
const carvings = {
  p: <>
    <path d="M21 49Q28 41 27 32A10.8 10.8 0 1 1 37 32Q36 41 43 49Z"/>
    <path className="cut" d="M25 33Q32 35 39 33"/>
    <path className="glint" d="M25 23Q26 18 31 17M29 39L26 45"/>
  </>,
  r: <>
    <path d="M17 49L21 26L14 21V9H22V15H28V9H36V15H42V9H50V21L43 26L47 49Z"/>
    <path className="facet" d="M36 27H42L45 47H38Z"/>
    <path className="cut" d="M15 21H49M21 26H43M19 44H45"/>
    <path className="glint" d="M25 30L24 40"/>
  </>,
  n: <>
    <path d="M14 49Q14 43 24 37Q32 32 31 24L26 31L19 34L15 39Q10 39 7 33L10 27L19 17L18 8L26 12L32 6L34 13Q52 17 51 49Z"/>
    <path className="facet" d="M33 14Q49 18 50 48H42Q46 30 33 14Z"/>
    <path className="cut" d="M34 14Q46 23 42 40M28 30Q33 26 33 22M10 34L14 35M19 17L23 15"/>
    <path className="engraving" d="M20 22L26 19L23 24H20Z"/>
    <circle className="engraving" cx="13" cy="30" r="1.45"/>
    <path className="glint" d="M21 45Q35 37 36 31M14 27L17 24"/>
  </>,
  b: <>
    <path d="M15 49Q24 45 25 36C9 26 24 17 32 9C40 17 55 26 39 36Q40 45 49 49Z"/>
    <circle cx="32" cy="9" r="4"/>
    <path className="cut" d="M39 17L30 28M23 35Q32 37 41 35M24 39H40"/>
    <path className="facet" d="M39 20Q49 29 37 34L34 34Q40 30 39 20Z"/>
    <path className="glint" d="M23 29Q21 25 29 19"/>
  </>,
  q: <>
    <path d="M17 48Q22 42 19 36L9 18L23 29L20 13L29 28L32 9L35 28L44 13L41 29L55 18L45 36Q42 42 47 48Z"/>
    {[[9,18],[20,13],[32,9],[44,13],[55,18]].map(([x,y]) =>
      <circle key={x} cx={x} cy={y} r="3.2"/>)}
    <path className="cut" d="M19 36Q32 31 45 36M20 40Q32 36 44 40M20 44Q32 41 44 44"/>
  </>,
  k: <>
    <path d="M30 17V12H25V8H30V4H34V8H39V12H34V17Z"/>
    <path d="M32 36C15 24 28 15 32 15C36 15 49 24 32 36Z"/>
    <path d="M17 48Q21 42 18 37C1 21 19 12 28 26L32 34L36 26C45 12 63 21 46 37Q43 42 47 48Z"/>
    <path className="cut" d="M18 37Q32 31 46 37M19 42Q32 37 45 42"/>
    <path className="glint" d="M16 29Q13 22 21 24M29 23L32 19"/>
  </>,
};

export function ChessPiece({ kind, dark }: { kind: string; dark: boolean }) {
  const paint = useId();
  const pawn = kind === "p";
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className="chess-piece" data-dark={dark}>
      <defs>
        <linearGradient id={paint} x1="0%" y1="5%" x2="100%" y2="30%">
          <stop stopColor="var(--edge-tone)" />
          <stop offset=".28" stopColor="var(--lit-tone)" />
          <stop offset=".64" stopColor="var(--body-tone)" />
          <stop offset="1" stopColor="var(--shade-tone)" />
        </linearGradient>
      </defs>
      <g fill={`url(#${paint})`}>
        {carvings[kind as keyof typeof carvings]}
        <g transform={pawn ? "translate(6.4 0) scale(.8 1)" : undefined}>
          <path d="M13 53Q13 47 19 47H45Q51 47 51 53L55 56V59H9V56Z"/>
          <path className="cut" d="M14 53H50"/>
          <path className="glint" d="M18 50H28"/>
        </g>
      </g>
    </svg>
  );
}
