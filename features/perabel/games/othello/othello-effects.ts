import { boardOf, boardReel, type Effect } from "@/features/perabel/effects/effect";

const at = (x: number, y: number) => y * 8 + x;
const turned = (stone: string, ...places: [number, number][]) => Object.fromEntries(places.map(([x, y]) => [at(x, y), stone]));
const start = boardOf(["........", "........", "........", "...wb...", "...bw...", "........", "........", "........"]);
const wide = boardOf(["........", ".b.b.b..", "..www...", ".bw.wwb.", "..www...", ".b.w.b..", "...b....", "........"]);
const last = boardOf(["bbbbbbbb", "bwwwbbbb", "bwwbwbbb", "bwbwwwbb", "bbwwwwbb", "bwwwwwbb", "bbwwwwwb", ".wwwwwwb"]);
export const effects: Effect[] = [
  { group: "뒤집기", name: "한 줄 뒤집기", players: 2, shots: (cast) => boardReel("othello", cast, start).move(1500, { to: at(3, 2), also: turned("b", [3, 3]) }).move(0, { to: at(2, 2), also: turned("w", [3, 3]) }).shots },
  { group: "뒤집기", name: "여러 방향 뒤집기", players: 2, shots: (cast) => boardReel("othello", cast, wide).move(0, { to: at(3, 3), also: turned("b", [2, 2], [3, 2], [4, 2], [2, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]) }).shots },
  { group: "게임 끝", name: "마지막 돌과 결과", players: 2, shots(cast) {
    const reel = boardReel("othello", cast, last), also = turned("b", ...[1, 2, 3, 4, 5, 6].map((x): [number, number] => [x, 7]));
    const count = (stone: string) => last.filter((one, i) => (also[i] ?? one) === stone).length, score: [number, number] = [count("b") + 1, count("w")];
    return reel.move(0, { to: at(0, 7), also }, { ...reel.end(score[0] > score[1] ? 0 : 1, "모든 칸을 채웠어요."), score }).shots;
  } },
];
