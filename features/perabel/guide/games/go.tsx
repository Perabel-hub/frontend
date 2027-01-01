import { Arrow, Lines, Mark, Ring, Scene, Stone, Stones, Tag, type Guide } from "@/features/perabel/guide/picture";

const S = 44, X = 56, Y = 38;
const Board = () => <Lines x={X} y={Y} step={S} cols={13} rows={7} stars={[[3, 3], [9, 3]]} />;
const at = (col: number, row: number) => ({ x: X + col * S, y: Y + row * S });
const all = (places: [number, number][], tone: string) => places.map(([c, r]) => <rect key={`${c} ${r}`} x={at(c, r).x - 9} y={at(c, r).y - 9} width={18} height={18} rx={4} fill={tone} stroke="#1b0f0877" strokeWidth={2} />);

const guide: Guide = { pages: [
  {
    title: ["더 넓은 땅을 차지하면 승리", "Surround more ground", "広い地を囲んだほうが勝ち"],
    text: ["흑이 먼저, 선이 만나는 자리에 번갈아 돌을 놓아요. 내 돌로 둘러싼 빈자리가 내 집이에요.", "Black starts and stones go on the crossings of the lines. Empty points that you surround are your territory.", "黒から交互に、線の交わる所へ石を置きます。自分の石で囲んだ空きが自分の地になります。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["...b....w", "...b....w", "...b....w", "...b....ww", "bbb......www"]} />{all([0, 1, 2].flatMap((c) => [0, 1, 2, 3].map((r): [number, number] => [c, r])), "#23252a")}{all([9, 10, 11, 12].flatMap((c) => (c < 10 ? [0, 1, 2] : [0, 1, 2, 3]).map((r): [number, number] => [c, r])), "#fff")}</Scene>,
  },
  {
    title: ["사방을 막으면 따내요", "Capture by surrounding", "囲めば取れます"],
    text: ["돌에 붙은 빈자리를 활로라고 해요. 활로를 모두 막힌 돌은 판에서 들어내요. 이어진 돌은 활로를 함께 써요.", "The empty points next to a stone are its liberties. A stone or connected group with none left is taken off the board.", "石に隣り合う空きを呼吸点といいます。すべてふさがれた石は盤から取られます。つながった石は呼吸点を共有します。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "", "..b.......b", ".bw......b.b", "..b.......b"]} /><Ring {...at(3, 3)} r={24} /><Stone {...at(3, 3)} r={20} dark faint /><Arrow from={[at(4.6, 3).x, at(0, 3).y]} to={[at(7.8, 3).x, at(0, 3).y]} /><Stone x={at(10, 3).x} y={at(0, 3).y} r={20} faint /><Stone x={at(10, 6).x} y={at(0, 5.7).y} r={20} /><Arrow from={[at(10, 3).x + 20, at(0, 3).y + 18]} to={[at(10, 6).x + 24, at(0, 5.5).y]} bend={-26} dashed width={5} /></Scene>,
  },
  {
    title: ["둘 수 없는 자리", "Where you cannot play", "打てない場所"],
    text: ["놓자마자 내 돌이 죽는 자리에는 둘 수 없어요. 다만 그 수로 상대 돌을 따내면 괜찮아요.", "You may not place a stone that would die at once, unless it captures something.", "置いた瞬間に自分の石が取られる場所には打てません。ただし、その手で相手の石を取れるなら打てます。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "", "..w......wb", ".w.w....w.wb", "..w......wb"]} /><Mark {...at(2, 3)} size={20} /><Mark {...at(9, 3)} size={20} ok /><Ring {...at(10, 3)} r={25} /><Tag {...at(9.3, 5.3)} say={["따낼 수 있으면 OK", "OK if it captures", "取れるならOK"]} tone="good" /></Scene>,
  },
  {
    title: ["같은 모양은 반복할 수 없어요", "Never repeat a position", "同じ形は繰り返せません"],
    text: ["서로 한 점을 끝없이 따내는 모양을 패라고 해요. 바로 되따낼 수 없으니, 다른 곳에 한 번 두고 와야 해요.", "When both could retake one stone forever, it is a ko. You cannot retake at once; play somewhere else first.", "一つの石を取り合い続ける形をコウといいます。すぐには取り返せないので、先に別の場所へ打ちます。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "", "..bw.....bw", ".bw.w...b.bw", "..bw.....bw"]} /><Ring {...at(3, 3)} r={24} /><Stone {...at(3, 3)} r={20} dark faint /><Arrow from={[at(5, 3).x, at(0, 3).y]} to={[at(7.1, 3).x, at(0, 3).y]} /><Mark {...at(9, 3)} size={20} /></Scene>,
  },
  {
    title: ["둘 다 패스하면 계가", "Two passes, then count", "二人ともパスしたら計算"],
    text: ["더 둘 곳이 없으면 패스해요. 둘이 이어서 패스하면 죽은 돌을 골라 들어내고, 내 돌과 집을 더해 세요. 나중에 두는 백은 덤을 더 받아요.", "Pass when nothing is left. After two passes in a row, mark the dead stones and count stones plus territory. White gets komi for playing second.", "打つ所がなくなったらパスします。続けて二人がパスしたら死に石を取り除き、石と地を合わせて数えます。後手の白にはコミが加わります。"],
    Picture: () => <Scene cloth="wood"><Stones x={120} y={92} step={42} rows={["bbb", "bb"]} />{[0, 1, 2].map((i) => <rect key={i} x={250 + i * 30} y={82} width={20} height={20} rx={4} fill="#23252a" />)}<Tag size={19} x={486} y={104} say={["돌 + 집", "Stones + territory", "石＋地"]} tone="dark" /><Stones x={120} y={226} step={42} rows={["www", "ww"]} />{[0, 1, 2].map((i) => <rect key={i} x={250 + i * 30} y={216} width={20} height={20} rx={4} fill="#fff" />)}<Tag size={19} x={486} y={238} say={["돌 + 집 + 덤", "Stones + territory + komi", "石＋地＋コミ"]} /></Scene>,
  },
] };
export default guide;
