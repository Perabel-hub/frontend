import { Arrow, Mark, Scene, Spot, Tag, type Guide } from "@/features/perabel/guide/picture";
import { seatColor } from "@/features/perabel/shared/game-catalog";

const STEP = 42, X = 173, Y = 20;
type Wall = [col: number, row: number, way: "h" | "v"];
const at = (c: number, r: number) => ({ x: X + (c + 0.5) * STEP, y: Y + (r + 0.5) * STEP });
/** Seven by seven squares. A wall lies over two of them, named by the square left and above of its middle. */
function Board({ walls = [], pawns = [] }: { walls?: Wall[]; pawns?: [number, number, number][] }) {
  return <g><rect x={X - 8} y={Y - 8} width={7 * STEP + 16} height={7 * STEP + 16} rx={10} fill="#4a2b18" />
    {Array.from({ length: 49 }, (_, i) => <rect key={i} x={X + i % 7 * STEP + 3} y={Y + Math.floor(i / 7) * STEP + 3} width={STEP - 6} height={STEP - 6} rx={5} fill="#a8703f" />)}
    {walls.map(([c, r, way]) => { const x = X + (c + 1) * STEP, y = Y + (r + 1) * STEP; return <rect key={`${c} ${r}`} x={way === "h" ? x - STEP + 2 : x - 4.5} y={way === "h" ? y - 4.5 : y - STEP + 2} width={way === "h" ? 2 * STEP - 4 : 9} height={way === "h" ? 9 : 2 * STEP - 4} rx={3} fill="#ffe2a0" stroke="#5b3714" strokeWidth={1.5} />; })}
    {pawns.map(([c, r, seat]) => { const p = at(c, r); return <g key={seat}><ellipse cx={p.x + 2} cy={p.y + 11} rx={12} ry={5} fill="#0005" /><path d={`M${p.x - 11} ${p.y + 12}Q${p.x - 4} ${p.y + 4} ${p.x - 4} ${p.y - 3}h8Q${p.x + 4} ${p.y + 4} ${p.x + 11} ${p.y + 12}z`} fill={seatColor(seat)} stroke="#fff" strokeWidth={2} /><circle cx={p.x} cy={p.y - 8} r={8} fill={seatColor(seat)} stroke="#fff" strokeWidth={2} /></g>; })}
  </g>;
}

const guide: Guide = { pages: [
  {
    title: ["반대편에 먼저 닿으면 승리", "Reach the far side first", "反対側に先に着いたら勝ち"],
    text: ["내 말이 출발한 쪽의 반대편 줄에 먼저 도착하면 이겨요. 차례마다 말을 한 칸 옮기거나 벽을 하나 세워요.", "Be first to bring your pawn to the row opposite its start. Each turn, either move one step or place one wall.", "出発した側の反対の列に先に着いたら勝ちです。自分の番には、駒を一マス動かすか、壁を一つ置きます。"],
    Picture: () => <Scene cloth="dark"><rect x={X} y={Y} width={7 * STEP} height={STEP} fill="#ffd25755" /><Board pawns={[[3, 6, 0], [3, 1, 1]]} walls={[[2, 3, "h"]]} /><rect x={X} y={Y} width={7 * STEP} height={STEP} rx={6} fill="#ffd25766" /><Arrow from={[at(3.5, 6).x + 6, at(0, 6).y]} to={[at(5, 0).x, at(0, 0).y]} bend={50} /><Tag x={92} y={at(0, 0).y} say={["도착", "Goal", "ゴール"]} tone="gold" /></Scene>,
  },
  {
    title: ["상하좌우로 한 칸씩", "One step at a time", "上下左右に一マス"],
    text: ["대각선으로는 못 가고 벽도 넘을 수 없어요. 표시된 칸을 누르면 말이 움직여요.", "No diagonal steps, and walls cannot be crossed. Tap a marked square to move there.", "斜めには進めず、壁も越えられません。印のついたマスを押すと駒が動きます。"],
    Picture: () => <Scene cloth="dark"><Board pawns={[[3, 3, 0]]} walls={[[3, 2, "h"]]} />{[[2, 3], [4, 3], [3, 4]].map(([c, r]) => <Spot key={`${c}${r}`} {...at(c, r)} />)}<Mark {...at(3, 2)} size={14} /></Scene>,
  },
  {
    title: ["벽으로 길 늘리기", "Build walls to delay", "壁で遠回りさせる"],
    text: ["칸 사이 틈을 누르면 두 칸 길이의 벽이 서요. 벽 개수는 정해져 있고, 세운 벽은 옮길 수 없으니 아껴 쓰세요.", "Tap a gap between squares to raise a wall two squares long. You have a fixed number and they never move, so spend them wisely.", "マスの間のすき間を押すと、二マス分の壁が立ちます。数は決まっていて動かせないので、大切に使いましょう。"],
    Picture: () => <Scene cloth="dark"><Board pawns={[[3, 1, 1], [3, 6, 0]]} walls={[[2, 1, "h"], [4, 1, "h"], [1, 2, "v"]]} /><Arrow from={[at(3, 1).x + 18, at(0, 1).y]} to={[at(6, 2).x, at(0, 3).y]} bend={-60} tone="#8fd3ff" /></Scene>,
  },
  {
    title: ["마주치면 뛰어넘기", "Jump over a pawn", "出会ったら飛び越える"],
    text: ["상대 말과 붙으면 그 너머로 뛰어넘을 수 있어요. 뒤가 벽으로 막혀 있으면 상대 말의 옆 칸으로 갈 수 있어요.", "Next to another pawn you may jump straight over it. If a wall stands behind it, step to either side of it instead.", "相手の駒と隣り合ったら、その向こうへ飛び越えられます。後ろが壁なら、相手の駒の横のマスへ進めます。"],
    Picture: () => <Scene cloth="dark"><Board pawns={[[1, 4, 0], [1, 3, 1], [5, 4, 2], [5, 3, 3]]} walls={[[4, 2, "h"]]} /><Spot {...at(1, 2)} /><Arrow from={[at(1.45, 4).x, at(0, 4).y]} to={[at(1.3, 2).x, at(0, 2).y]} bend={22} width={5} /><Spot {...at(4, 3)} /><Spot {...at(6, 3)} /></Scene>,
  },
  {
    title: ["완전히 가둘 수는 없어요", "Never wall anyone in", "完全に閉じ込めるのは禁止"],
    text: ["누구든 도착 줄까지 갈 길이 하나는 남아 있어야 해요. 길을 모두 막는 벽은 세울 수 없어요.", "Every pawn must keep at least one way to its goal. A wall that would close the last one cannot be placed.", "どの駒にも、ゴールまでの道が一つは残っていなければなりません。最後の道をふさぐ壁は置けません。"],
    Picture: () => <Scene cloth="dark"><Board pawns={[[3, 6, 0]]} walls={[[2, 4, "h"], [1, 5, "v"], [3, 5, "v"]]} /><rect x={X + 2 * STEP + 2} y={Y + 5 * STEP - 7} width={2 * STEP - 4} height={14} rx={4} fill="#d8402f" /><Mark x={X + 3 * STEP} y={Y + 5 * STEP} size={20} /></Scene>,
  },
] };
export default guide;
