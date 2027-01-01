import { Arrow, Die, Scene, Tag, useSay, type Guide, type Words } from "@/features/perabel/guide/picture";

const Dice = ({ x, y, dice, size = 64, kept = [], faint = [] }: { x: number; y: number; dice: number[]; size?: number; kept?: number[]; faint?: number[] }) => dice.map((n, i) => <Die key={i} x={x + i * size * 1.18} y={y} n={n} size={size} kept={kept.includes(i)} faint={faint.includes(i)} />);
const Line = ({ y, dice, name, points, faint }: { y: number; dice: number[]; name: Words; points: string; faint?: number[] }) => <g><Dice x={54} y={y} dice={dice} size={46} faint={faint} /><Tag x={410} y={y} say={name} size={22} /><Tag x={582} y={y} say={points} tone="gold" size={22} /></g>;

const guide: Guide = { pages: [
  {
    title: ["주사위 다섯 개를 굴려요", "Roll five dice", "サイコロを五つ振る"],
    text: ["한 차례에 세 번까지 굴려요(방 설정에 따라 두 번이나 네 번). 마음에 들면 더 굴리지 않아도 돼요.", "You may roll up to three times a turn (two or four, if the host chose so). Stop whenever you like the result.", "一回の番に三回まで振れます（部屋の設定で二回か四回）。気に入ったらそこでやめても大丈夫です。"],
    Picture: () => <Scene cloth="green"><Die x={130} y={130} n={6} size={82} turn={-14} /><Die x={236} y={200} n={3} size={82} turn={18} /><Die x={330} y={110} n={6} size={82} turn={8} /><Die x={430} y={204} n={1} size={82} turn={-22} /><Die x={526} y={122} n={4} size={82} turn={12} />{[1, 2, 3].map((n) => <Tag key={n} x={236 + n * 42} y={302} say={String(n)} tone={n === 1 ? "gold" : "dark"} />)}</Scene>,
  },
  {
    title: ["남길 주사위를 골라요", "Keep the good ones", "残すサイコロを選ぶ"],
    text: ["주사위를 누르면 아래에 남고, 나머지만 다시 굴려요. 남긴 것도 다시 누르면 풀 수 있어요.", "Tap a die to keep it; only the others are rolled again. Tap it once more to let it go.", "サイコロを押すと残り、ほかのサイコロだけを振り直します。もう一度押すと戻せます。"],
    Picture: () => <Scene cloth="green"><Dice x={168} y={92} dice={[6, 3, 6, 1, 6]} kept={[0, 2, 4]} faint={[1, 3]} /><Arrow from={[320, 140]} to={[320, 200]} /><Dice x={168} y={254} dice={[6, 6, 6]} kept={[0, 1, 2]} /><Die x={410} y={250} n={6} turn={16} /><Die x={490} y={258} n={2} turn={-12} /></Scene>,
  },
  {
    title: ["족보 한 칸에 점수 적기", "Fill one line each turn", "役を一つ選んで記入"],
    text: ["굴리기를 마치면 점수표에서 빈칸 하나를 골라 적어요. 한 칸은 한 번만 쓸 수 있고, 맞지 않는 칸에 적으면 0점이에요.", "After rolling, choose one empty line of the score sheet. Each line is used once, and a line that does not fit scores 0.", "振り終えたら、点数表の空欄を一つ選んで記入します。一つの欄は一度だけで、条件に合わない欄は0点です。"],
    Picture: () => <Scene cloth="green"><Dice x={60} y={170} dice={[6, 6, 6, 6, 2]} size={46} /><Arrow from={[310, 176]} to={[372, 194]} />{([[["에이스", "Aces", "エース"], "–"], [["식스", "Sixes", "シックス"], "24"], [["포 카인드", "Four of a kind", "フォーカード"], "26"], [["풀 하우스", "Full house", "フルハウス"], "0"]] as [Words, string][]).map(([name, points], i) => <g key={i}><rect x={384} y={54 + i * 58} width={232} height={54} rx={8} fill={i === 2 ? "#ffe9a8" : "#fffaf0"} stroke={i === 2 ? "#ffd257" : "#d8cbb0"} strokeWidth={i === 2 ? 6 : 2} /><Entry x={400} y={82 + i * 58} say={name} points={points} /></g>)}</Scene>,
  },
  {
    title: ["숫자 족보와 보너스", "Number lines and the bonus", "数字の役とボーナス"],
    text: ["에이스부터 식스까지는 그 숫자가 나온 눈만 더해요. 여섯 칸의 합이 63점 이상이면 보너스 35점을 받아요.", "Aces to sixes add up only the dice of that number. If those six lines reach 63 points, you get 35 more.", "エースからシックスまでは、その数字の目だけを足します。六つの合計が63点以上なら、ボーナス35点です。"],
    Picture: () => <Scene cloth="green"><Line y={76} dice={[5, 5, 5, 1, 3]} faint={[3, 4]} name={["파이브", "Fives", "ファイブ"]} points="15" /><Line y={144} dice={[6, 6, 2, 6, 6]} faint={[2]} name={["식스", "Sixes", "シックス"]} points="24" /><Tag x={230} y={256} say={["여섯 칸 합 63점 이상", "63 or more in total", "六つの合計63点以上"]} tone="dark" size={25} /><Arrow from={[410, 256]} to={[490, 256]} /><Tag x={556} y={256} say="+35" tone="gold" size={32} /></Scene>,
  },
  {
    title: ["노려 볼 만한 족보", "Combinations to aim for", "狙いたい役"],
    text: ["기본 규칙의 점수예요. 포 카인드와 풀 하우스는 눈의 합, 초이스는 아무 눈이나 모두 더한 점수예요. 같은 눈 다섯 개가 야추예요.", "These are the points of the standard rules. Four of a kind, full house and choice score the sum of all dice. Five alike is a Yacht.", "基本ルールの点数です。フォーカードとフルハウスは目の合計、チョイスはどんな目でも全部の合計です。同じ目が五つでヨットです。"],
    Picture: () => <Scene cloth="green"><Line y={46} dice={[4, 4, 4, 4, 2]} name={["포 카인드", "Four of a kind", "フォーカード"]} points="18" /><Line y={108} dice={[3, 3, 3, 5, 5]} name={["풀 하우스", "Full house", "フルハウス"]} points="19" /><Line y={170} dice={[1, 2, 3, 4, 6]} faint={[4]} name={["스몰 스트레이트", "Small straight", "Sストレート"]} points="15" /><Line y={232} dice={[2, 3, 4, 5, 6]} name={["라지 스트레이트", "Large straight", "Lストレート"]} points="30" /><Line y={294} dice={[6, 6, 6, 6, 6]} name={["야추", "Yacht", "ヨット"]} points="50" /></Scene>,
  },
  {
    title: ["총점이 가장 높으면 승리", "Highest total wins", "合計が一番高い人の勝ち"],
    text: ["모두가 점수표를 다 채우면 끝나요. 방 설정에서 야찌 규칙을 고르면 트리플 칸이 생기고 풀 하우스와 스트레이트 점수가 달라져요.", "The game ends when every sheet is full. With the Yahtzee rules there is also three of a kind, and full house and straights score differently.", "全員の点数表が埋まったら終わりです。部屋の設定でヤッツィーを選ぶと、スリーカードが加わり、フルハウスとストレートの点数が変わります。"],
    Picture: () => <Scene cloth="green">{[[150, 168, 0], [320, 212, 1], [490, 141, 2]].map(([x, points, seat]) => <g key={seat}><rect x={x - 62} y={310 - points} width={124} height={points} rx={12} fill={seat === 1 ? "#ffd257" : "#fffaf0"} /><Tag x={x} y={342 - points} say={String(points)} size={28} /></g>)}<path d="M292 76l-7-34 20 13 15-27 15 27 20-13-7 34z" fill="#ffd257" stroke="#8a5a10" strokeWidth={3} strokeLinejoin="round" /></Scene>,
  },
] };
export default guide;

function Entry({ x, y, say, points }: { x: number; y: number; say: Words; points: string }) {
  const pick = useSay();
  return <g fontSize={22} fontWeight={800} fill="#2b1a0d" dominantBaseline="central"><text x={x} y={y}>{pick(say)}</text><text x={x + 202} y={y} textAnchor="end" fill={points === "0" ? "#b3321f" : undefined}>{points}</text></g>;
}
