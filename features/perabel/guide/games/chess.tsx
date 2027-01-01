import { Arrow, Chessman, Mark, Ring, Scene, Spot, Squares, Tag, type Guide, type Words } from "@/features/perabel/guide/picture";

const LIGHT = "#f0d9b5", DARK = "#a9754a";
/** How one piece moves, on a board of five by five with the piece in the middle. */
function Moves({ x, kind, name, to, take = [], row = 2 }: { x: number; kind: string; name: Words; to: [number, number][]; take?: [number, number][]; row?: number }) {
  const step = 36, y = 42, at = (c: number, r: number) => ({ x: x + (c + 0.5) * step, y: y + (r + 0.5) * step });
  return <g><Squares x={x} y={y} step={step} cols={5} rows={5} light={LIGHT} dark={DARK} />
    {take.map(([c, r]) => <g key={`${c} ${r}`}><Ring {...at(c, r)} r={16} tone="#ff6a4d" /><Chessman {...at(c, r)} size={30} kind="p" dark /></g>)}
    {to.map(([c, r]) => <Spot key={`${c} ${r}`} {...at(c, r)} r={7.5} />)}
    <Chessman {...at(2, row)} size={38} kind={kind} /><Tag x={x + 90} y={y + 222} say={name} /></g>;
}
const rays = (ways: [number, number][], far = 2) => ways.flatMap(([dx, dy]) => Array.from({ length: far }, (_, i): [number, number] => [2 + dx * (i + 1), 2 + dy * (i + 1)]));
const STRAIGHT: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]], ASLANT: [number, number][] = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const KNIGHT: [number, number][] = [[0, 1], [0, 3], [4, 1], [4, 3], [1, 0], [3, 0], [1, 4], [3, 4]];

const guide: Guide = { pages: [
  {
    title: ["킹을 꼼짝 못 하게 하면 승리", "Trap the king to win", "キングを追い詰めたら勝ち"],
    text: ["백이 먼저 둬요. 킹을 공격하는 것이 체크, 어떻게 해도 벗어날 수 없으면 체크메이트로 바로 이겨요. 체크를 놓치면 킹이 잡히니 조심하세요.", "White starts. Attacking the king is check; if there is no way out it is checkmate and you win. Miss a check and your king can be taken.", "白から始めます。キングを狙うのがチェック、逃げ道がなければチェックメイトで勝ちです。チェックを見逃すとキングを取られます。"],
    Picture: () => <Scene cloth="dark"><Squares x={176} y={26} step={48} cols={6} rows={6} light={LIGHT} dark={DARK} /><Ring x={392} y={50} r={23} tone="#ff6a4d" /><Chessman x={392} y={50} size={46} kind="k" dark /><Chessman x={200} y={50} size={46} kind="r" /><Chessman x={248} y={98} size={46} kind="r" /><Chessman x={392} y={290} size={46} kind="k" /><Arrow from={[226, 50]} to={[366, 50]} /><Arrow from={[276, 98]} to={[458, 98]} dashed width={5} /></Scene>,
  },
  {
    title: ["룩, 비숍, 퀸", "Rook, bishop, queen", "ルーク、ビショップ、クイーン"],
    text: ["막힌 곳이 없으면 원하는 만큼 나아가요. 룩은 곧게, 비숍은 비스듬히, 퀸은 여덟 방향 모두 갈 수 있어요.", "They go as far as the way is free: the rook straight, the bishop diagonally, the queen in all eight directions.", "道が空いていれば好きなだけ進めます。ルークは縦横、ビショップは斜め、クイーンは八方向すべてです。"],
    Picture: () => <Scene cloth="dark"><Moves x={26} kind="r" name={["룩", "Rook", "ルーク"]} to={rays(STRAIGHT)} /><Moves x={230} kind="b" name={["비숍", "Bishop", "ビショップ"]} to={rays(ASLANT)} /><Moves x={434} kind="q" name={["퀸", "Queen", "クイーン"]} to={rays([...STRAIGHT, ...ASLANT])} /></Scene>,
  },
  {
    title: ["나이트, 폰, 킹", "Knight, pawn, king", "ナイト、ポーン、キング"],
    text: ["나이트는 L자로 다른 말을 뛰어넘어요. 폰은 앞으로 한 칸(처음에는 두 칸까지), 잡을 때만 대각선 앞으로 가요. 킹은 한 칸씩 움직여요.", "The knight jumps in an L. The pawn goes one step forward (up to two at first) but captures diagonally. The king moves one step.", "ナイトはL字に駒を飛び越えます。ポーンは前に一マス（最初は二マスまで）、取るときだけ斜め前です。キングは一マスずつ動きます。"],
    Picture: () => <Scene cloth="dark"><Moves x={26} kind="n" name={["나이트", "Knight", "ナイト"]} to={KNIGHT} /><Moves x={230} kind="p" name={["폰", "Pawn", "ポーン"]} row={3} to={[[2, 2], [2, 1]]} take={[[1, 2], [3, 2]]} /><Moves x={434} kind="k" name={["킹", "King", "キング"]} to={rays([...STRAIGHT, ...ASLANT], 1)} /></Scene>,
  },
  {
    title: ["캐슬링으로 킹 지키기", "Castle to safety", "キャスリングで守る"],
    text: ["킹과 룩이 한 번도 움직이지 않았고 사이가 비어 있으면, 킹을 룩 쪽으로 두 칸 옮기세요. 룩이 킹 옆으로 넘어와요.", "If king and rook have not moved and nothing stands between them, move the king two squares towards the rook. The rook hops over it.", "キングとルークが一度も動いておらず、間が空いていれば、キングをルーク側へ二マス動かします。ルークがキングの隣へ移ります。"],
    Picture: () => <Scene cloth="dark"><Squares x={200} y={44} step={60} cols={4} rows={1} light={LIGHT} dark={DARK} /><Chessman x={230} y={74} size={54} kind="k" /><Chessman x={410} y={74} size={54} kind="r" /><Arrow from={[240, 116]} to={[350, 116]} bend={18} /><Arrow from={[400, 34]} to={[292, 34]} bend={14} tone="#8fd3ff" /><Squares x={200} y={216} step={60} cols={4} rows={1} light={LIGHT} dark={DARK} /><Chessman x={290} y={246} size={54} kind="r" /><Chessman x={350} y={246} size={54} kind="k" /><Mark x={478} y={246} ok /></Scene>,
  },
  {
    title: ["폰의 특별한 수", "Special pawn moves", "ポーンの特別な手"],
    text: ["폰이 끝줄에 닿으면 퀸, 룩, 비숍, 나이트 중 하나로 바뀌어요. 두 칸 나온 상대 폰이 옆에 서면, 바로 다음 수에 비스듬히 지나가며 잡을 수 있어요(앙파상).", "A pawn that reaches the last row becomes a queen, rook, bishop or knight. If an enemy pawn steps two squares and lands beside yours, you may take it in passing on the next move.", "最後の列に着いたポーンは、クイーン、ルーク、ビショップ、ナイトのどれかに変わります。二マス進んだ相手のポーンが隣に来たら、次の一手だけ斜めに通りながら取れます。"],
    Picture: () => <Scene cloth="dark"><Squares x={64} y={60} step={56} cols={3} rows={3} light={LIGHT} dark={DARK} /><Chessman x={148} y={144} size={48} kind="p" /><Arrow from={[148, 120]} to={[148, 92]} /><Chessman x={148} y={76} size={34} kind="q" /><Tag x={148} y={274} say={["승격", "Promotion", "昇格"]} tone="gold" /><Squares x={392} y={60} step={56} cols={3} rows={3} light={LIGHT} dark={DARK} /><Chessman x={476} y={144} size={48} kind="p" /><Chessman x={532} y={144} size={48} kind="p" dark /><Arrow from={[548, 46]} to={[548, 118]} dashed width={5} tone="#8fd3ff" /><Arrow from={[486, 122]} to={[522, 86]} /><Tag x={476} y={274} say={["앙파상", "En passant", "アンパッサン"]} tone="gold" /></Scene>,
  },
  {
    title: ["무승부가 되는 때", "When it is a draw", "引き分けになるとき"],
    text: ["둘 수 있는 수가 없을 때, 같은 모양이 세 번 나올 때, 폰을 움직이거나 말을 잡지 않고 서로 50수를 두면 무승부예요.", "It is a draw when no move is possible, when a position appears three times, or after 50 moves each without a pawn move or capture.", "動かせる手がないとき、同じ局面が三回現れたとき、ポーンも動かず駒も取らずにお互い50手進んだときは引き分けです。"],
    Picture: () => <Scene cloth="dark"><Chessman x={220} y={130} size={130} kind="k" /><Chessman x={420} y={130} size={130} kind="k" dark /><Tag x={320} y={130} say="=" tone="gold" size={40} /><Tag x={320} y={258} say={["같은 모양 3번 · 50수", "3 repeats · 50 moves", "同じ局面3回・50手"]} /></Scene>,
  },
] };
export default guide;
