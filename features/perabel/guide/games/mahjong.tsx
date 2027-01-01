import { Arrow, Card, Cards, Mark, Person, Scene, Tag, type Guide } from "@/features/perabel/guide/picture";
import { mahjongArt as art } from "@/features/perabel/games/mahjong/mahjong-art";

const TILE = { art, tile: true, ratio: 1.367 };
/** Suits are characters, circles and bamboo; honours follow from 27. The second copy avoids the red fives. */
const t = (suit: number, n: number) => (suit * 9 + n - 1) * 4 + 1;
const EAST = 27 * 4, RED = 33 * 4, GREEN = 32 * 4;
const guide: Guide = { pages: [
  {
    title: ["몸통 네 개와 머리 하나", "Four sets and a pair", "面子四つと雀頭一つ"],
    text: ["같은 패 세 개나 이어진 숫자 세 개가 몸통, 같은 패 두 개가 머리예요. 열네 장으로 먼저 완성하면 이겨요.", "Three alike or three numbers in a row make a set; two alike make the pair. Be first to complete them with 14 tiles.", "同じ牌三つか、続く数字三つが面子、同じ牌二つが雀頭です。十四枚で先に完成させた人の勝ちです。"],
    Picture: () => <Scene cloth="green"><Cards {...TILE} x={125} y={98} faces={[t(0, 2), t(0, 3), t(0, 4)]} w={56} step={59} /><Cards {...TILE} x={320} y={98} faces={[t(1, 7), t(1, 7), t(1, 7)]} w={56} step={59} /><Cards {...TILE} x={515} y={98} faces={[t(2, 4), t(2, 5), t(2, 6)]} w={56} step={59} /><Cards {...TILE} x={210} y={236} faces={[RED, RED, RED]} w={56} step={59} /><Cards {...TILE} x={420} y={236} faces={[t(0, 8), t(0, 8)]} w={56} step={59} glow={[0, 1]} /><Tag x={420} y={302} say={["머리", "Pair", "雀頭"]} tone="gold" size={20} /><Tag x={210} y={302} say={["몸통", "Set", "面子"]} size={20} />{[125, 320, 515].map((x) => <Tag key={x} x={x} y={164} say={["몸통", "Set", "面子"]} size={20} />)}</Scene>,
  },
  {
    title: ["한 장 뽑고 한 장 버려요", "Draw one, discard one", "一枚引いて一枚捨てる"],
    text: ["차례마다 패를 한 장 뽑고 필요 없는 패를 한 장 버려요. 뽑은 패로 완성하면 쯔모, 남이 버린 패로 완성하면 론이에요.", "Each turn draw a tile and discard one you do not need. Completing your hand with your own draw is tsumo; with another player's discard it is ron.", "自分の番に牌を一枚引き、いらない牌を一枚捨てます。自分で引いて完成するとツモ、ほかの人の捨て牌で完成するとロンです。"],
    Picture: () => <Scene cloth="green"><Cards {...TILE} x={290} y={246} faces={[t(0, 1), t(0, 2), t(0, 3), t(1, 5), t(1, 6), t(2, 8), t(2, 8)]} w={62} step={65} /><Card {...TILE} x={572} y={246} face={t(1, 7)} w={62} glow /><Arrow from={[572, 96]} to={[572, 190]} /><Card {...TILE} x={180} y={82} face={EAST} w={62} dim /><Arrow from={[230, 190]} to={[190, 134]} tone="#8fd3ff" /><Tag x={478} y={92} say={["뽑기", "Draw", "引く"]} tone="gold" /><Tag x={296} y={82} say={["버리기", "Discard", "捨てる"]} /></Scene>,
  },
  {
    title: ["역이 하나는 있어야 해요", "You need at least one yaku", "役が一つは必要"],
    text: ["모양을 완성해도 역이 없으면 이길 수 없어요. 처음에는 울지 않고 리치를 걸거나, 2부터 8까지만 모으는 탕야오, 삼원패 세 개를 노려 보세요.", "A finished shape without a yaku cannot win. To begin, try riichi with a closed hand, all simples (only 2 to 8), or three dragons of a kind.", "形が完成しても、役がなければ上がれません。最初は、鳴かずにリーチ、2から8だけを集めるタンヤオ、三元牌三つを狙ってみましょう。"],
    Picture: () => <Scene cloth="green"><Cards {...TILE} x={180} y={92} faces={[t(0, 3), t(0, 4), t(0, 5), t(2, 6), t(2, 6)]} w={54} step={57} /><Tag x={480} y={92} say={["탕야오", "All simples", "タンヤオ"]} tone="gold" size={27} /><Cards {...TILE} x={180} y={188} faces={[GREEN, GREEN, GREEN]} w={54} step={57} /><Tag x={480} y={188} say={["역패", "Value tiles", "役牌"]} tone="gold" size={27} /><g transform="translate(180 276)"><rect x={-110} y={-13} width={220} height={26} rx={6} fill="#fffaf0" stroke="#d8cbb0" strokeWidth={2} /><circle r={7} fill="#c8281e" /></g><Tag x={480} y={276} say={["리치", "Riichi", "リーチ"]} tone="gold" size={27} /></Scene>,
  },
  {
    title: ["한 장 남았으면 리치", "One tile away? Riichi", "あと一枚ならリーチ"],
    text: ["울지 않고 한 장만 기다리면 1,000점을 걸고 리치를 선언할 수 있어요. 그 뒤로는 뽑은 패를 그대로 버려야 해요.", "With a closed hand waiting for one tile, stake 1,000 points and declare riichi. From then on you discard whatever you draw.", "鳴かずにあと一枚を待つ形なら、1,000点を賭けてリーチを宣言できます。その後は引いた牌をそのまま捨てます。"],
    Picture: () => <Scene cloth="green"><Cards {...TILE} x={220} y={226} faces={[t(1, 2), t(1, 3), t(1, 4), t(2, 5), t(2, 6)]} w={68} step={71} glow={[3, 4]} /><Arrow from={[408, 226]} to={[448, 226]} /><Cards {...TILE} x={536} y={226} faces={[t(2, 4), t(2, 7)]} w={68} step={74} /><g transform="translate(320 90)"><rect x={-130} y={-16} width={260} height={32} rx={8} fill="#fffaf0" stroke="#ffd257" strokeWidth={5} /><circle r={9} fill="#c8281e" /></g></Scene>,
  },
  {
    title: ["울어서 빨리 모으기", "Call to go faster", "鳴いて早く集める"],
    text: ["남이 버린 패로 몸통을 만들 수 있어요. 같은 패를 모으는 퐁과 깡은 누구의 패로든, 이어진 숫자를 만드는 치는 왼쪽 사람의 패로만 해요. 울면 리치는 걸 수 없어요.", "Use another player's discard to finish a set. Pon and kan (alike) work with anyone's tile, chi (in a row) only with that of the player on your left. After calling you cannot declare riichi.", "ほかの人の捨て牌で面子を作れます。同じ牌のポンとカンは誰の牌でも、続く数字のチーは左の人の牌だけです。鳴くとリーチはできません。"],
    Picture: () => <Scene cloth="green"><Cards {...TILE} x={130} y={170} faces={[t(1, 3), t(1, 3)]} w={66} step={69} /><Arrow from={[268, 92]} to={[238, 138]} /><Card {...TILE} x={300} y={66} face={t(1, 3)} w={58} glow /><Tag x={170} y={268} say={["퐁", "Pon", "ポン"]} tone="gold" size={27} /><Person x={380} y={66} seat={1} r={28} /><Cards {...TILE} x={490} y={170} faces={[t(2, 6), t(2, 7)]} w={66} step={69} /><Arrow from={[568, 92]} to={[548, 124]} tone="#8fd3ff" /><Card {...TILE} x={592} y={56} face={t(2, 8)} w={58} glow /><Tag x={490} y={268} say={["치", "Chi", "チー"]} tone="gold" size={27} /></Scene>,
  },
  {
    title: ["도라와 후리텐", "Dora and furiten", "ドラとフリテン"],
    text: ["도라 표시패의 다음 패가 도라이고, 가지고 있으면 점수가 올라요. 기다리는 패를 내가 이미 버렸다면 후리텐이라 론은 못 하고 쯔모만 할 수 있어요.", "The tile after the dora indicator is the dora and raises your score. If you have already discarded a tile you wait for, you are in furiten: no ron, only tsumo.", "ドラ表示牌の次の牌がドラで、持っていると点数が上がります。待ち牌を自分で捨てていたらフリテンで、ロンはできずツモだけです。"],
    Picture: () => <Scene cloth="green"><Card {...TILE} x={96} y={150} face={t(0, 4)} w={76} /><Arrow from={[146, 150]} to={[202, 150]} /><Card {...TILE} x={252} y={150} face={t(0, 5)} w={76} glow /><Tag x={174} y={256} say={["도라", "Dora", "ドラ"]} tone="gold" size={25} /><Cards {...TILE} x={470} y={150} faces={[t(1, 9), t(2, 4), EAST]} w={70} step={76} dim={[0, 2]} glow={[1]} /><Mark x={500} y={104} size={22} /><Tag x={470} y={256} say={["론 불가", "No ron", "ロン不可"]} tone="bad" size={25} /></Scene>,
  },
  {
    title: ["마지막에 점수가 가장 높으면 승리", "Most points at the end wins", "最後に点数が一番高い人の勝ち"],
    text: ["아무도 완성하지 못하고 패산이 떨어지면 유국이에요. 한 장만 기다리던 사람이 나머지에게 점수를 받아요. 정한 국을 모두 마치면 점수로 순위를 정해요.", "If the wall runs out first, the hand is a draw and those who waited for one tile get points from the rest. After the last hand, points decide.", "誰も完成せずに牌山がなくなると流局です。あと一枚を待っていた人が、ほかの人から点数を受け取ります。決めた局が終わったら点数で順位を決めます。"],
    Picture: () => <Scene cloth="green">{[["38,200", 0], ["27,500", 1], ["21,300", 2], ["13,000", 3]].map(([points, seat], i) => <g key={i}><rect x={120} y={28 + i * 74} width={400} height={62} rx={31} fill={i ? "#fffaf0" : "#ffd257"} /><Person x={156} y={59 + i * 74} seat={Number(seat)} r={25} /><text x={490} y={60 + i * 74} fontSize={30} fontWeight={900} fill="#2b1a0d" textAnchor="end" dominantBaseline="central">{points}</text><text x={204} y={60 + i * 74} fontSize={26} fontWeight={800} fill="#2b1a0d" dominantBaseline="central">{i + 1}</text></g>)}</Scene>,
  },
] };
export default guide;
