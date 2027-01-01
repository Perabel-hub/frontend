import { Arrow, Card, Cards, Mark, Person, Scene, Speech, Tag, type Guide } from "@/features/perabel/guide/picture";
import { JOKER, mightyArt as art } from "@/features/perabel/games/mighty/mighty-art";

/** Suits are spades, diamonds, hearts and clubs. */
const of = (suit: number, rank: number) => suit * 13 + rank - 2;
const guide: Guide = { pages: [
  {
    title: ["점수 카드 스무 장을 노려요", "Twenty cards count", "得点カード二十枚を狙う"],
    text: ["다섯 명이 열 장씩 받고 세 장은 바닥에 남겨요. 무늬마다 A, K, Q, J, 10이 점수 카드이고 모두 스무 장이에요.", "Five players get ten cards each and three stay on the table. The A, K, Q, J and 10 of each suit are worth one point: 20 in all.", "五人に十枚ずつ配り、三枚は場に残します。各マークのA、K、Q、J、10が得点カードで、全部で二十枚です。"],
    Picture: () => <Scene cloth="teal"><Cards x={320} y={162} faces={[14, 13, 12, 11, 10].map((n) => of(2, n))} art={art} w={106} step={116} /><Tag x={320} y={286} say={["5장 × 4무늬 = 20점", "5 cards × 4 suits = 20", "5枚 × 4マーク = 20点"]} tone="gold" size={25} /></Scene>,
  },
  {
    title: ["공약을 가장 높게 부르면 주공", "The highest bid leads", "一番高く宣言した人が主公"],
    text: ["따낼 점수 카드 수와 으뜸 무늬(기루다)를 차례로 불러요. 가장 높게 부른 사람이 주공이 돼요. 같은 수라면 으뜸 무늬가 없는 노기루다가 더 높아요.", "In turn, name how many point cards you will take and a trump suit. The highest bidder becomes the declarer. With equal numbers, no trump is higher.", "取る得点カードの枚数と切り札のマーク（ギルダ）を順に宣言します。一番高い人が主公です。同じ枚数なら切り札なしのほうが上です。"],
    Picture: () => <Scene cloth="teal"><Person x={120} y={226} seat={0} r={42} /><Speech x={120} y={122} say="♠ 13" /><Person x={320} y={226} seat={1} r={42} /><Speech x={320} y={122} say="♥ 14" /><Person x={520} y={226} seat={2} r={42} crown /><Speech x={520} y={104} say="♦ 15" tone="#ffd257" /><Tag x={520} y={302} say={["주공", "Declarer", "主公"]} tone="gold" /></Scene>,
  },
  {
    title: ["숨은 프렌드를 정해요", "Choose a hidden friend", "隠れたフレンドを決める"],
    text: ["주공은 바닥의 세 장을 받고 세 장을 버린 뒤 카드 하나를 말해요. 그 카드를 가진 사람이 몰래 내 편이에요. 으뜸 무늬를 바꾸려면 공약을 2 올려야 해요.", "The declarer picks up the three cards, lays three away and names one card. Whoever holds it is secretly on their side. Changing the trump raises the bid by 2.", "主公は場の三枚を取って三枚を捨て、カードを一枚指定します。それを持つ人がひそかに味方です。切り札を変えるには宣言を2上げます。"],
    Picture: () => <Scene cloth="teal"><Person x={110} y={190} seat={2} r={42} crown /><Speech x={110} y={76} say="♥ A?" /><Arrow from={[170, 190]} to={[262, 190]} dashed /><Card x={330} y={180} art={art} face={of(2, 14)} w={116} glow /><Arrow from={[400, 190]} to={[478, 190]} dashed /><Person x={540} y={190} seat={3} r={42} /><Tag x={540} y={272} say={["프렌드", "Friend", "フレンド"]} tone="gold" /></Scene>,
  },
  {
    title: ["처음 낸 무늬를 따라 내요", "Follow the suit", "最初のマークに合わせる"],
    text: ["처음 낸 무늬가 있으면 같은 무늬를 내야 하고, 가장 높은 카드가 이겨요. 그 무늬가 없을 때 낸 으뜸 무늬는 다른 무늬를 모두 이겨요.", "Play the suit that was led if you can; its highest card wins. If you have none, a trump beats every other suit.", "最初に出たマークを持っていれば同じマークを出し、一番強いカードが勝ちます。持っていないときに出した切り札は、ほかのマークすべてに勝ちます。"],
    Picture: () => <Scene cloth="teal"><Cards x={210} y={176} faces={[of(3, 9), of(3, 13), of(3, 6)]} art={art} w={108} step={92} /><Tag x={384} y={176} say="&lt;" tone="gold" size={34} /><Card x={500} y={170} art={art} face={of(2, 4)} w={118} glow /><Tag x={500} y={298} say={["으뜸 무늬", "Trump", "切り札"]} tone="gold" /></Scene>,
  },
  {
    title: ["가장 센 카드, 마이티", "The Mighty beats all", "最強のカード、マイティ"],
    text: ["스페이드 A가 마이티이고 언제든지 낼 수 있어요. 스페이드가 으뜸 무늬이면 다이아몬드 A가 마이티가 돼요.", "The ace of spades is the Mighty and may be played at any time. If spades are trump, it is the ace of diamonds instead.", "スペードのAがマイティで、いつでも出せます。スペードが切り札のときは、ダイヤのAがマイティになります。"],
    Picture: () => <Scene cloth="teal"><Card x={220} y={160} art={art} face={of(0, 14)} w={146} glow /><Arrow from={[310, 160]} to={[392, 160]} dashed /><Card x={470} y={160} art={art} face={of(1, 14)} w={118} /><Tag x={470} y={284} say={["♠가 으뜸일 때", "When ♠ is trump", "♠が切り札のとき"]} size={21} /><Tag x={220} y={298} say={["마이티", "Mighty", "マイティ"]} tone="gold" /></Scene>,
  },
  {
    title: ["조커는 두 번째로 세요", "The Joker comes second", "ジョーカーは二番目に強い"],
    text: ["첫 판과 마지막 판에는 힘이 없어요. 클로버 3으로 시작하며 조커를 부르면 조커가 힘을 잃어요. 클로버가 으뜸이면 스페이드 3이 그 일을 해요.", "It has no power in the first and last trick. Leading the three of clubs to call the Joker makes it lose its power; if clubs are trump, the three of spades does that.", "最初と最後の回では力がありません。クラブの3から始めてジョーカーを呼ぶと、ジョーカーは力を失います。クラブが切り札ならスペードの3がその役です。"],
    Picture: () => <Scene cloth="teal"><Card x={180} y={170} art={art} face={JOKER} w={140} glow /><Arrow from={[372, 170]} to={[272, 170]} tone="#ff8a6b" /><Card x={456} y={170} art={art} face={of(3, 3)} w={124} /><Mark x={236} y={86} size={24} /></Scene>,
  },
  {
    title: ["공약을 지키면 승리", "Keep the promise to win", "宣言を守れば勝ち"],
    text: ["주공과 프렌드가 공약만큼 점수 카드를 모으면 이겨요. 나머지 세 사람은 힘을 합쳐 막으면 이겨요. 정한 판 수가 끝나면 점수가 가장 높은 사람이 승리해요.", "Declarer and friend win by collecting as many point cards as promised; the other three win by stopping them. After the set number of hands, the highest score wins.", "主公とフレンドが宣言した枚数の得点カードを集めれば勝ちです。残りの三人は力を合わせて防げば勝ちです。決めた回数が終わり、点数が一番高い人の優勝です。"],
    Picture: () => <Scene cloth="teal"><Person x={120} y={120} seat={2} r={42} crown /><Person x={216} y={120} seat={3} r={42} /><Tag x={168} y={216} say="≥ 15" tone="gold" size={34} /><Tag x={320} y={120} say="VS" tone="dark" size={28} /><Person x={424} y={120} seat={0} r={36} /><Person x={504} y={120} seat={1} r={36} /><Person x={584} y={120} seat={4} r={36} /><Tag x={504} y={216} say="≥ 6" size={34} /><Tag x={320} y={292} say={["공약 15장일 때", "With a bid of 15", "宣言が15枚のとき"]} tone="dark" size={22} /></Scene>,
  },
] };
export default guide;
