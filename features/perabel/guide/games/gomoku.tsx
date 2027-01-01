import { Arrow, Lines, Mark, Ring, Scene, Stone, Stones, Tag, type Guide } from "@/features/perabel/guide/picture";

const S = 44, X = 56, Y = 38;
const Board = () => <Lines x={X} y={Y} step={S} cols={13} rows={7} />;
const at = (col: number, row: number) => ({ x: X + col * S, y: Y + row * S });

const guide: Guide = { pages: [
  {
    title: ["다섯 개를 먼저 이으면 승리", "Five in a row wins", "先に五つ並べたら勝ち"],
    text: ["흑이 먼저, 번갈아 돌을 하나씩 놓아요. 가로, 세로, 대각선 어디로든 다섯 개 이상 이으면 이겨요.", "Black starts, and players take turns placing one stone. Connect five or more in any direction to win.", "黒から交互に石を一つずつ置きます。縦、横、斜めのどれかに五つ以上並べたら勝ちです。"],
    Picture: () => <Scene cloth="wood"><Board />{[4, 5, 6, 7, 8].map((col) => <Ring key={col} {...at(col, col - 2)} r={25} />)}<Stones {...at(0, 0)} step={S} rows={["", "...w", "....b.ww", ".....b", "....w.b.w", ".......b", "........b"]} /></Scene>,
  },
  {
    title: ["열린 셋은 바로 막기", "Block an open three", "開いた三はすぐ止める"],
    text: ["양쪽이 빈 돌 세 개를 그냥 두면 네 개가 되어 막을 수 없어요. 상대가 셋을 이으면 한쪽 끝을 막으세요.", "Three stones with both ends free become an unstoppable four. Cover one end as soon as you see it.", "両端が空いた三つを放っておくと四つになり、もう止められません。見つけたら片方の端を止めましょう。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "......b", ".....b", ".....www", ".......b"]} /><Ring {...at(4, 3)} r={25} /><Ring {...at(8, 3)} r={25} /><Stone {...at(8, 3)} r={20} dark faint /><Arrow from={[at(10.5, 1).x, at(10.5, 1).y]} to={[at(8.5, 2.5).x, at(8.5, 2.5).y]} /></Scene>,
  },
  {
    title: ["3·3은 둘 수 없어요", "No double three", "三三は打てません"],
    text: ["한 수로 열린 셋을 두 개 만드는 자리는 흑과 백 모두 금지예요. 방 설정에서 끌 수 있고, 그 수로 다섯을 완성하면 둘 수 있어요.", "Neither side may make two open threes with one stone. The host can turn this off, and completing five is always allowed.", "一手で開いた三を二つ作る場所は、黒も白も打てません。部屋の設定でオフにでき、五つが完成する手なら打てます。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "......b", "......b", "....bb", "", "..w...w..w"]} /><Mark {...at(6, 3)} size={20} /><path d={`M${at(3.4, 3).x} ${at(3, 3).y + 30}H${at(5.4, 3).x}M${at(6, 0).x + 30} ${at(0, 0.6).y}V${at(0, 2.4).y}`} stroke="#ffd257" strokeWidth={6} strokeLinecap="round" /></Scene>,
  },
  {
    title: ["폰에서는 고른 뒤 착수", "On a phone, confirm your move", "スマホでは選んでから着手"],
    text: ["판을 눌러 자리를 고르고 착수 버튼을 누르세요. PC에서는 누르면 바로 놓여요. 무르기와 무승부는 상대가 받아 주면 이루어져요.", "Tap a point, then press Place. On a computer one click places the stone. Undo and draw need the opponent's consent.", "盤をタップして場所を選び、着手ボタンを押します。PCではクリックですぐ置かれます。待ったと引き分けは相手の同意が必要です。"],
    Picture: () => <Scene cloth="wood"><Board /><Stones {...at(0, 0)} step={S} rows={["", "", ".....w", ".....bw", "....b"]} /><Ring {...at(6, 4)} r={25} /><Stone {...at(6, 4)} r={20} dark faint /><Arrow from={[at(7, 4).x - 6, at(0, 4).y]} to={[at(9, 4).x - 8, at(0, 4).y]} /><Tag x={at(10.3, 4).x} y={at(0, 4).y} say={["착수", "Place", "着手"]} tone="gold" size={27} /></Scene>,
  },
] };
export default guide;
