"use client";
import { useId, type ReactNode } from "react";
import { useLanguage } from "@/features/i18n/language-provider";
import { ChessPiece } from "@/features/perabel/games/chess/chess-piece";
import { PIPS } from "@/features/perabel/games/yacht/yacht-board";
import { paintFace, pictureUrl, type Art } from "@/features/perabel/games/table-game/paint";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/chess/chess.css";

/** The same words in Korean, English and Japanese. They stand beside their picture, so that only an opened guide loads them. */
export type Words = readonly [ko: string, en: string, ja: string];
export type GuidePage = { title: Words; text: Words; Picture: () => ReactNode };
export type Guide = { pages: GuidePage[]; /** Where the pictures come from. */ credit?: Words };
const places = { ko: 0, en: 1, ja: 2 } as const;
export function useSay() {
  const { locale } = useLanguage();
  return (words: Words) => words[places[locale]];
}

/** Every picture is this large, and its parts are placed by their middle. */
export const WIDE = 640, HIGH = 340;
const cloths = {
  wood: ["#dcae6c", "#a9713a"], dark: ["#6b4630", "#33200f"], green: ["#2c7a5f", "#113f33"], navy: ["#2a5687", "#0b1f3c"],
  red: ["#8a3b35", "#43171a"], teal: ["#2f666b", "#122e37"], night: ["#273160", "#0c1029"], cream: ["#f7ecd6", "#e3cfa8"],
};
export function Scene({ cloth, children }: { cloth: keyof typeof cloths; children: ReactNode }) {
  const id = useId(), [light, deep] = cloths[cloth];
  return <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
    <defs><radialGradient id={id} cx="50%" cy="38%" r="75%"><stop stopColor={light} /><stop offset="1" stopColor={deep} /></radialGradient></defs>
    <rect width={WIDE} height={HIGH} fill={`url(#${id})`} />
    {children}
  </svg>;
}

type At = { x: number; y: number };
const INK = "#2b1a0d", GOLD = "#ffd257", GOOD = "#2f9e64", BAD = "#d8402f";

/** About how wide a text is, because an SVG cannot measure itself before it is shown. */
const widthOf = (text: string, size: number) => [...text].reduce((sum, letter) => sum + (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(letter) ? 0.96 : letter === " " ? 0.3 : /[A-Z0-9+−=→]/.test(letter) ? 0.68 : 0.56), 0) * size;
const tones = { plain: ["#fffaf0", INK], gold: [GOLD, "#3b2400"], good: [GOOD, "#fff"], bad: [BAD, "#fff"], dark: ["#1b120ccc", "#fff6e0"] } as const;
/** A few words on a small plate. */
export function Tag({ x, y, say, tone = "plain", size = 23 }: At & { say: Words | string; tone?: keyof typeof tones; size?: number }) {
  const pick = useSay(), text = typeof say === "string" ? say : pick(say), [back, ink] = tones[tone], wide = Math.max(size * 1.7, widthOf(text, size) + size * 1.1), high = size * 1.65;
  // Near an edge the plate moves inwards instead of being cut.
  const middle = Math.max(wide / 2 + 8, Math.min(WIDE - wide / 2 - 8, x));
  return <g>
    <rect x={middle - wide / 2} y={y - high / 2} width={wide} height={high} rx={high / 2} fill={back} />
    <text x={middle} y={y} fontSize={size} fontWeight={800} fill={ink} textAnchor="middle" dominantBaseline="central">{text}</text>
  </g>;
}
/** An arrow from one point to another. `bend` pushes its middle aside. */
export function Arrow({ from: [x1, y1], to: [x2, y2], bend = 0, tone = GOLD, dashed, width = 7 }: { from: [number, number]; to: [number, number]; bend?: number; tone?: string; dashed?: boolean; width?: number }) {
  const long = Math.hypot(x2 - x1, y2 - y1), cx = (x1 + x2) / 2 - (y2 - y1) / long * bend, cy = (y1 + y2) / 2 + (x2 - x1) / long * bend;
  const angle = Math.atan2(y2 - cy, x2 - cx), head = width * 2.7, [hx, hy] = [x2 - Math.cos(angle) * head * 0.8, y2 - Math.sin(angle) * head * 0.8];
  const line = `M${x1} ${y1}Q${cx} ${cy} ${hx} ${hy}`, tip = `M${x2} ${y2}l${-head} ${-head * 0.62}v${head * 1.24}z`, turn = `rotate(${angle * 180 / Math.PI} ${x2} ${y2})`;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={line} stroke="#1b0f0888" strokeWidth={width + 5} /><path d={tip} transform={turn} fill="#1b0f0888" stroke="#1b0f0888" strokeWidth={5} />
    <path d={line} stroke={tone} strokeWidth={width} strokeDasharray={dashed ? `${width * 1.2} ${width * 2}` : undefined} /><path d={tip} transform={turn} fill={tone} />
  </g>;
}
/** Right or wrong. */
export function Mark({ x, y, ok, size = 21 }: At & { ok?: boolean; size?: number }) {
  const s = size * 0.42;
  return <g><circle cx={x} cy={y} r={size} fill={ok ? GOOD : BAD} stroke="#fff" strokeWidth={3} />
    <path d={ok ? `M${x - s} ${y + s * 0.1}l${s * 0.75} ${s * 0.75}L${x + s} ${y - s * 0.7}` : `M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`} fill="none" stroke="#fff" strokeWidth={size * 0.24} strokeLinecap="round" strokeLinejoin="round" /></g>;
}
/** A light around a place that matters. */
export const Ring = ({ x, y, r, tone = GOLD }: At & { r: number; tone?: string }) => <circle cx={x} cy={y} r={r} fill={`${tone}33`} stroke={tone} strokeWidth={5} />;
/** A place where something can go. */
export const Spot = ({ x, y, r = 9, tone = GOLD }: At & { r?: number; tone?: string }) => <circle cx={x} cy={y} r={r} fill={tone} stroke="#1b0f0866" strokeWidth={2.5} />;

export function Person({ x, y, seat, r = 30, crown }: At & { seat: number; r?: number; crown?: boolean }) {
  const clip = useId();
  return <g transform={`translate(${x} ${y}) scale(${r / 30})`}>
    <clipPath id={clip}><circle r={27} /></clipPath>
    <circle r={30} fill="#fff" /><circle r={27} fill={seatColor(seat)} />
    <g clipPath={`url(#${clip})`} fill="#fff"><circle cy={-6} r={10.5} /><path d="M-20 30C-20 12-10 8 0 8S20 12 20 30Z" /></g>
    {crown && <path d="M-16-28l-4-18 11 7L0-52l9 13 11-7-4 18z" fill={GOLD} stroke="#8a5a10" strokeWidth={2.5} strokeLinejoin="round" />}
  </g>;
}
/** What somebody says. */
export function Speech({ x, y, say, tone = "#fffaf0" }: At & { say: Words | string; tone?: string }) {
  const pick = useSay(), text = typeof say === "string" ? say : pick(say), size = 25, wide = Math.max(52, widthOf(text, size) + 28);
  return <g><path d={`M${x - 9} ${y + 18}h18L${x} ${y + 34}z`} fill={tone} /><rect x={x - wide / 2} y={y - 22} width={wide} height={44} rx={14} fill={tone} />
    <text x={x} y={y} fontSize={size} fontWeight={900} fill={INK} textAnchor="middle" dominantBaseline="central">{text}</text></g>;
}

/** The lines of a board. The first crossing lies at `x`, `y`. */
export function Lines({ x, y, step, cols, rows, stars = [] }: At & { step: number; cols: number; rows: number; stars?: [number, number][] }) {
  const wide = (cols - 1) * step, high = (rows - 1) * step;
  return <g stroke="#5b3714" strokeWidth={2}>
    <path d={[...Array.from({ length: cols }, (_, i) => `M${x + i * step} ${y}v${high}`), ...Array.from({ length: rows }, (_, i) => `M${x} ${y + i * step}h${wide}`)].join("")} fill="none" />
    {stars.map(([cx, cy]) => <circle key={`${cx} ${cy}`} cx={x + cx * step} cy={y + cy * step} r={4} fill="#5b3714" stroke="none" />)}
  </g>;
}
export function Stone({ x, y, r = 19, dark, faint, n }: At & { r?: number; dark?: boolean; faint?: boolean; n?: number }) {
  const id = useId();
  return <g opacity={faint ? 0.45 : 1}>
    <defs><radialGradient id={id} cx="36%" cy="30%" r="75%"><stop stopColor={dark ? "#75777d" : "#fff"} /><stop offset={dark ? 0.55 : 0.6} stopColor={dark ? "#23252a" : "#f1ece0"} /><stop offset="1" stopColor={dark ? "#08090b" : "#bfb6a2"} /></radialGradient></defs>
    {!faint && <ellipse cx={x + 2} cy={y + 4} rx={r} ry={r} fill="#2b150655" />}
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    {n !== undefined && <text x={x} y={y + 1} fontSize={r * 1.1} fontWeight={800} fill={dark ? "#fff" : INK} textAnchor="middle" dominantBaseline="central">{n}</text>}
  </g>;
}
/** A stone for each letter: `b` and `w` are stones, `B` and `W` faint ones, anything else is empty. */
export function Stones({ x, y, step, rows, r = step * 0.46 }: At & { step: number; rows: string[]; r?: number }) {
  return rows.flatMap((row, j) => [...row].map((letter, i) => /[bw]/i.test(letter) && <Stone key={`${i} ${j}`} x={x + i * step} y={y + j * step} r={r} dark={/b/i.test(letter)} faint={/[BW]/.test(letter)} />));
}
/** A board of squares. */
export function Squares({ x, y, step, cols, rows, light, dark }: At & { step: number; cols: number; rows: number; light: string; dark: string }) {
  return <g><rect x={x - 6} y={y - 6} width={cols * step + 12} height={rows * step + 12} rx={6} fill="#2f1c10" />
    {Array.from({ length: cols * rows }, (_, i) => <rect key={i} x={x + i % cols * step} y={y + Math.floor(i / cols) * step} width={step} height={step} fill={(i % cols + Math.floor(i / cols)) % 2 ? dark : light} />)}</g>;
}
export const Chessman = ({ x, y, size, kind, dark }: At & { size: number; kind: string; dark?: boolean }) => <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 64 64"><ChessPiece kind={kind} dark={!!dark} /></svg>;
/** A piece of Janggi with eight sides. Cho is green and Han is red, as on the table. */
export function Janggi({ x, y, r, sign, red }: At & { r: number; sign: string; red?: boolean }) {
  const edge = (by: number) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return `${x + Math.cos(a) * by},${y + Math.sin(a) * by}`; }).join(" "), color = red ? "#b0291d" : "#17683c";
  return <g><polygon points={edge(r)} fill="#8d5e2c" transform="translate(0 4)" /><polygon points={edge(r)} fill="#f6dfae" stroke="#9a6a33" strokeWidth={2} /><polygon points={edge(r * 0.8)} fill="none" stroke={color} strokeWidth={1.6} />
    <text x={x} y={y + 1} fontSize={r * 1.12} fontWeight={900} fontFamily='"Noto Serif KR", "Batang", serif' fill={color} textAnchor="middle" dominantBaseline="central">{sign}</text></g>;
}
export function Die({ x, y, n, size = 64, kept, faint, turn = 0 }: At & { n: number; size?: number; kept?: boolean; faint?: boolean; turn?: number }) {
  const at = (i: number) => size * (-0.27 + i * 0.27);
  return <g transform={`translate(${x} ${y}) rotate(${turn})`} opacity={faint ? 0.45 : 1}>
    <rect x={-size / 2} y={-size / 2 + 5} width={size} height={size} rx={size * 0.2} fill="#0005" />
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.2} fill="#fffaf0" stroke={kept ? GOLD : "#d8cbb0"} strokeWidth={kept ? 6 : 2} />
    {PIPS[n].map((pip) => <circle key={pip} cx={at(pip % 3)} cy={at(Math.floor(pip / 3))} r={size * (n === 1 ? 0.15 : 0.1)} fill={n === 1 ? "#c01208" : "#15181c"} />)}
  </g>;
}
/** A card or tile, painted exactly as on the table. */
export function Card({ x, y, art, face, w = 90, ratio = 1.4, turn = 0, glow, dim, tile }: At & { art: Art; face: string | number; w?: number; ratio?: number; turn?: number; glow?: boolean; dim?: boolean; tile?: boolean }) {
  const h = w * ratio, kind = tile ? "tile" : "card", url = pictureUrl(art, `guide/${kind}/${ratio}/${face}`, () => paintFace(art, { id: "", kind, face: String(face), x: 0, z: 0, w: 2.2, d: 2.2 * ratio }));
  return <g transform={`translate(${x} ${y}) rotate(${turn})`} opacity={dim ? 0.42 : 1}>
    <rect x={-w / 2} y={-h / 2 + 4} width={w} height={h} rx={w * 0.07} fill="#0006" />
    <image href={url.slice(4, -1)} x={-w / 2} y={-h / 2} width={w} height={h} />
    {glow && <rect x={-w / 2 - 3} y={-h / 2 - 3} width={w + 6} height={h + 6} rx={w * 0.09} fill="none" stroke={GOLD} strokeWidth={6} />}
  </g>;
}
/** Cards side by side around a middle. */
export function Cards({ x, y, faces, step, glow = [], dim = [], ...card }: Omit<Parameters<typeof Card>[0], "face" | "glow" | "dim"> & { faces: (string | number)[]; step: number; glow?: number[]; dim?: number[] }) {
  return faces.map((face, i) => <Card key={i} {...card} x={x + (i - (faces.length - 1) / 2) * step} y={y} face={face} glow={glow.includes(i)} dim={dim.includes(i)} />);
}
