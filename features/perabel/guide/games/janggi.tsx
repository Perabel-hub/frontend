import { Arrow, Janggi, Lines, Ring, Scene, Spot, Tag, type Guide, type Words } from "@/features/perabel/guide/picture";

type Place = [number, number];
/** How one piece moves, on a part of the board. */
function Moves({ x, sign, name, from = [2, 2], to, others = [], lines }: { x: number; sign: string; name: Words; from?: Place; to: Place[]; others?: [number, number, string, boolean][]; lines?: string }) {
  const step = 38, y = 48, at = ([c, r]: Place) => ({ x: x + c * step, y: y + r * step });
  return <g><Lines x={x} y={y} step={step} cols={5} rows={5} />{lines && <path d={lines} transform={`translate(${x} ${y}) scale(${step})`} stroke="#5b3714" strokeWidth={2 / step} fill="none" />}
    {others.map(([c, r, other, red]) => <Janggi key={`${c} ${r}`} {...at([c, r])} r={17} sign={other} red={red} />)}
    {to.map((place) => <Spot key={place.join()} {...at(place)} r={8} />)}<Janggi {...at(from)} r={19} sign={sign} /><Tag x={x + 76} y={y + 212} say={name} /></g>;
}
const PALACE = "M1 0L3 2M3 0L1 2";

const guide: Guide = { pages: [
  {
    title: ["상대 궁을 외통으로 몰면 승리", "Trap the general to win", "相手の将を詰ませたら勝ち"],
    text: ["초(초록)가 먼저 둬요. 궁을 잡으려는 수가 장군이에요. 상대가 어떻게 해도 피할 수 없으면 외통으로 이겨요.", "Cho (green) starts. Threatening the general is check. If there is no escape, it is checkmate and you win.", "楚（緑）から始めます。将を狙う手が王手です。どうしても逃げられなければ詰みで勝ちです。"],
    Picture: () => <Scene cloth="wood"><Lines x={140} y={46} step={60} cols={7} rows={5} /><path d="M260 46L380 166M380 46L260 166" stroke="#5b3714" strokeWidth={2} /><Ring x={320} y={46} r={35} tone="#ff6a4d" /><Janggi x={320} y={46} r={29} sign="漢" red /><Janggi x={320} y={286} r={27} sign="車" /><Arrow from={[320, 252]} to={[320, 86]} /><Janggi x={260} y={226} r={25} sign="車" /><Arrow from={[260, 196]} to={[260, 62]} dashed width={5} /><Janggi x={380} y={226} r={25} sign="車" /><Arrow from={[380, 196]} to={[380, 62]} dashed width={5} /></Scene>,
  },
  {
    title: ["차와 포", "Chariot and cannon", "車と包"],
    text: ["차는 곧게 원하는 만큼 가요. 포는 다른 말 하나를 꼭 뛰어넘어야 하고, 포끼리는 넘거나 잡을 수 없어요.", "The chariot goes straight as far as it likes. The cannon must jump exactly one piece, and may never jump or take another cannon.", "車は縦横に好きなだけ進みます。包は必ず駒を一つ飛び越えます。包どうしは飛び越えることも取ることもできません。"],
    Picture: () => <Scene cloth="wood"><Moves x={100} sign="車" name={["차", "Chariot", "車"]} to={[[0, 2], [1, 2], [3, 2], [4, 2], [2, 0], [2, 1], [2, 3], [2, 4]]} /><Moves x={388} sign="包" name={["포", "Cannon", "包"]} from={[0, 2]} others={[[1, 2, "馬", false]]} to={[[2, 2], [3, 2], [4, 2]]} /><Arrow from={[394, 102]} to={[458, 102]} bend={-26} width={5} /></Scene>,
  },
  {
    title: ["마와 상", "Horse and elephant", "馬と象"],
    text: ["마는 곧게 한 칸 간 뒤 비스듬히 한 칸, 상은 곧게 한 칸 간 뒤 비스듬히 두 칸 가요. 가는 길에 말이 있으면 막혀요.", "The horse goes one step straight, then one diagonally; the elephant one straight, then two diagonally. Any piece on the way blocks them.", "馬は縦横に一マス進んで斜めに一マス、象は縦横に一マス進んで斜めに二マス進みます。途中に駒があると進めません。"],
    Picture: () => <Scene cloth="wood"><Moves x={100} sign="馬" name={["마", "Horse", "馬"]} to={[[1, 0], [3, 0], [0, 1], [4, 1], [0, 3], [4, 3], [1, 4], [3, 4]]} /><path d="M176 124V86L214 48" stroke="#ffd257" strokeWidth={5} fill="none" strokeDasharray="6 8" /><Moves x={388} sign="象" name={["상", "Elephant", "象"]} from={[2, 4]} to={[[0, 1], [4, 1]]} /><path d="M464 180V162L540 86" stroke="#ffd257" strokeWidth={5} fill="none" strokeDasharray="6 8" /></Scene>,
  },
  {
    title: ["졸과 병, 궁과 사", "Soldiers, general and guards", "卒・兵と、将・士"],
    text: ["졸과 병은 앞이나 옆으로 한 칸 가고 뒤로는 못 가요. 궁과 사는 궁성 안에서 선을 따라 한 칸씩 움직여요. 궁성의 대각선은 차, 포, 졸도 쓸 수 있어요.", "Soldiers step forward or sideways, never back. The general and guards move one step along the lines of the palace. Chariots, cannons and soldiers may use its diagonals too.", "卒と兵は前か横に一マス進み、後ろには戻れません。将と士は宮の中を線に沿って一マスずつ動きます。宮の斜め線は車、包、卒も使えます。"],
    Picture: () => <Scene cloth="wood"><Moves x={100} sign="卒" name={["졸 · 병", "Soldier", "卒・兵"]} to={[[2, 1], [1, 2], [3, 2]]} /><Moves x={388} sign="楚" name={["궁 · 사", "General · guard", "将・士"]} from={[2, 1]} lines={PALACE} to={[[1, 0], [2, 0], [3, 0], [1, 1], [3, 1], [1, 2], [2, 2], [3, 2]]} /></Scene>,
  },
  {
    title: ["시작 전에 마와 상 고르기", "Choose your formation", "始める前に馬と象を選ぶ"],
    text: ["대국을 시작할 때 양쪽 마와 상의 자리를 서로 바꿔 네 가지 상차림 중 하나를 골라요.", "Before the first move you choose one of four formations by swapping horse and elephant on each side.", "対局の前に、左右の馬と象を入れ替えて四つの配置から一つを選びます。"],
    Picture: () => <Scene cloth="wood">{[["馬象", "馬象"], ["象馬", "象馬"], ["馬象", "象馬"], ["象馬", "馬象"]].map(([left, right], i) => { const x = i % 2 ? 340 : 50, y = i < 2 ? 100 : 235; return <g key={i}><rect x={x - 14} y={y - 44} width={278} height={92} rx={16} fill="#fff4d855" />{[...left].map((s, j) => <Janggi key={j} x={x + 22 + j * 52} y={y} r={23} sign={s} />)}<circle cx={x + 125} cy={y} r={5} fill="#5b3714" />{[...right].map((s, j) => <Janggi key={j} x={x + 176 + j * 52} y={y} r={23} sign={s} />)}</g>; })}</Scene>,
  },
  {
    title: ["빅장과 한 수 쉼", "Facing generals and passing", "ビッジャンと一手休み"],
    text: ["두 궁이 사이에 아무것도 없이 마주 보는 것이 빅장이에요. 상대가 피하지 않으면 무승부예요. 둘이 이어서 쉬거나 같은 모양이 세 번 나와도 무승부예요.", "When the generals face each other with nothing between, it is bikjang; if the opponent does not break it, the game is a draw. Two passes in a row or a third repeat also draw.", "二つの将の間に何もなく向かい合うのがビッジャンです。相手が避けなければ引き分けです。続けて二人が休むか、同じ局面が三回現れても引き分けです。"],
    Picture: () => <Scene cloth="wood"><Lines x={200} y={46} step={60} cols={5} rows={5} /><Arrow from={[320, 166]} to={[320, 84]} /><Arrow from={[320, 166]} to={[320, 250]} /><Janggi x={320} y={46} r={29} sign="漢" red /><Janggi x={320} y={286} r={29} sign="楚" /><Tag x={320} y={166} say={["빅장", "Bikjang", "ビッジャン"]} tone="gold" /></Scene>,
  },
] };
export default guide;
