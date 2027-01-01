import { Arrow, Mark, Ring, Scene, Spot, Stones, Tag, type Guide } from "@/features/perabel/guide/picture";

const Board = ({ x, y, cols, rows, step = 46 }: { x: number; y: number; cols: number; rows: number; step?: number }) => <g><rect x={x - 8} y={y - 8} width={cols * step + 16} height={rows * step + 16} rx={8} fill="#3a2212" />
  {Array.from({ length: cols * rows }, (_, i) => <rect key={i} x={x + i % cols * step + 1} y={y + Math.floor(i / cols) * step + 1} width={step - 2} height={step - 2} fill="#2f8a5b" />)}</g>;

const guide: Guide = { pages: [
  {
    title: ["사이에 끼우면 뒤집혀요", "Trap stones to flip them", "挟むと裏返ります"],
    text: ["내 돌 두 개 사이에 상대 돌을 끼우면 모두 내 색이 돼요. 가로, 세로, 대각선이 한꺼번에 뒤집혀요.", "Opposing stones caught between two of yours turn to your colour, in every direction at once.", "自分の石二つで相手の石を挟むと、すべて自分の色になります。縦、横、斜めが一度に裏返ります。"],
    Picture: () => <Scene cloth="dark"><Board x={197} y={44} cols={5} rows={1} step={50} /><Stones x={222} y={69} step={50} rows={["bwwwB"]} r={20} /><Ring x={422} y={69} r={24} /><Arrow from={[322, 116]} to={[322, 190]} /><Board x={197} y={212} cols={5} rows={1} step={50} /><Stones x={222} y={237} step={50} rows={["bbbbb"]} r={20} /></Scene>,
  },
  {
    title: ["뒤집을 수 있는 곳에만", "Only where something flips", "裏返せる場所にだけ"],
    text: ["흑이 먼저 둬요. 상대 돌을 하나라도 뒤집는 칸에만 둘 수 있고, 그런 칸이 없으면 차례가 저절로 넘어가요.", "Black starts. You may only play where at least one stone flips; if there is no such square, your turn is skipped.", "黒から始めます。一つでも裏返せるマスにだけ打てます。なければ自動で相手の番になります。"],
    Picture: () => <Scene cloth="dark"><Board x={182} y={32} cols={6} rows={6} /><Stones x={205} y={55} step={46} rows={["", "", "..wb", "..bw"]} r={19} />{[[2, 1], [1, 2], [4, 3], [3, 4]].map(([c, r]) => <Spot key={`${c} ${r}`} x={205 + c * 46} y={55 + r * 46} />)}</Scene>,
  },
  {
    title: ["귀퉁이는 뒤집히지 않아요", "Corners never flip", "隅は裏返りません"],
    text: ["네 귀퉁이에 놓은 돌은 끼울 수 없어서 끝까지 내 것이에요. 귀퉁이 바로 옆 칸은 상대에게 귀퉁이를 내주기 쉬우니 조심하세요.", "A stone in a corner cannot be trapped and stays yours. Beware of the squares beside a free corner: they often give it away.", "四隅の石は挟めないので最後まで自分のものです。隅の隣のマスは相手に隅を渡しやすいので気をつけましょう。"],
    Picture: () => <Scene cloth="dark"><Board x={182} y={32} cols={6} rows={6} /><Stones x={205} y={55} step={46} rows={["bbb", "bw", "b"]} r={19} /><Ring x={205} y={55} r={26} />{[[4, 0], [4, 1], [5, 1]].map(([c, r]) => <Mark key={`${c} ${r}`} x={205 + c * 46} y={55 + r * 46} size={14} />)}</Scene>,
  },
  {
    title: ["돌이 더 많으면 승리", "Most stones win", "石が多いほうが勝ち"],
    text: ["판이 다 차거나 둘 다 둘 곳이 없으면 끝나요. 내 색 돌이 더 많은 사람이 이겨요.", "The game ends when the board is full or nobody can move. Whoever has more stones wins.", "盤が埋まるか、二人とも打てなくなると終わりです。自分の色の石が多いほうが勝ちです。"],
    Picture: () => <Scene cloth="dark"><Stones x={110} y={110} step={44} rows={["bbbbbbbbbb", "", "wwwwww"]} r={19} /><Tag x={566} y={110} say="38" tone="gold" size={30} /><Tag x={390} y={198} say="26" size={30} /><Mark x={60} y={110} ok /></Scene>,
  },
] };
export default guide;
