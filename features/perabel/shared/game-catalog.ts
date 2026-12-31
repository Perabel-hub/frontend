import { Anchor, BrickWall, Club, CircleDot, Crown, Dices, Grid3X3, Images, Layers, Milestone, Swords, WalletCards } from 'lucide-react';
import { maxPlayers, playerCounts, type GameType } from '@/features/perabel/shared/types';
/** Games that are put away for now. Their code stays; take a game off this list here and in the backend to offer it again. */
export const PUT_AWAY_GAMES: readonly GameType[] = ['dixit'];
export const GAME_CATEGORIES: { id: string; label: string; games: readonly GameType[] }[] = ([
    { id: 'classic', label: '클래식', games: ['gomoku', 'go', 'janggi', 'chess', 'othello', 'quoridor', 'yutnori'] },
    { id: 'cards', label: '카드', games: ['skullking', 'tichu', 'mighty'] },
    { id: 'dice', label: '주사위', games: ['yacht'] },
    { id: 'tiles', label: '타일', games: ['mahjong'] },
    { id: 'party', label: '파티', games: ['dixit'] },
] satisfies { id: string; label: string; games: GameType[] }[])
    .map(category => ({ ...category, games: category.games.filter(type => !PUT_AWAY_GAMES.includes(type)) }))
    .filter(category => category.games.length);
export const GAME_TYPES: GameType[] = GAME_CATEGORIES.flatMap(category => category.games);
export function gamePlayerCount(type: GameType) {
    const counts = playerCounts(type), limit = maxPlayers(type);
    if (counts.length === 1) return `${limit}인`;
    // Some games skip a number, such as three players in Quoridor.
    return counts.length === limit - counts[0] + 1 ? `${counts[0]}~${limit}인` : counts.map(count => `${count}인`).join(' · ');
}
/** One colour for each seat, on the table and in the waiting room. */
export const SEAT_COLORS = ['#c8452f', '#2f6fb4', '#e0a526', '#3c8f5a', '#8455ab', '#d9762b', '#3aa3a3', '#b9507f'] as const;
export const seatColor = (seat: number) => SEAT_COLORS[seat % SEAT_COLORS.length];
export const GAME_DETAILS = {
    gomoku: { label: '오목', description: '2인 · 다섯 돌을 연결하는 대국', icon: Grid3X3, tone: 'green', rules: '다섯 돌 연결 · 금수와 착수 시간 설정 가능' },
    chess: { label: '체스', description: '2인 · 상대 킹을 잡으면 승리', icon: Crown, tone: 'amber', rules: '킹 포획 · 캐슬링 · 앙파상 · 승격 · 반복 및 50수 무승부' },
    janggi: { label: '장기', description: '2인 · 초와 한의 수 싸움', icon: Swords, tone: 'green', rules: '초 선공 · 마·상 포진 선택 · 외통 · 빅장 · 한 수 쉼 · 3회 반복 무승부' },
    go: { label: '바둑', description: '2인 · 돌과 집을 만드는 대국', icon: CircleDot, tone: 'amber', rules: '중국식 면적 계가 · 백 덤 6.5집 · 자충 금지 · 동형 반복 금지 · 두 번 패스 후 사석 합의' },
    othello: { label: '오셀로', description: '2인 · 돌을 뒤집는 역전 승부', icon: CircleDot, tone: 'green', rules: '8 × 8 · 흑 선공 · 둘 곳이 없으면 자동 패스 · 양쪽 모두 둘 수 없으면 종료' },
    quoridor: { label: '쿼리도', description: '길을 막으며 반대편으로 달리기', icon: BrickWall, tone: 'amber', rules: '말을 옮기거나 벽 놓기 · 완전히 가두기 금지 · 반대편 도착' },
    yutnori: { label: '윷놀이', description: '윷가락을 던져 말을 내는 놀이', icon: Milestone, tone: 'green', rules: '윷과 모, 잡으면 한 번 더 · 업기 · 모든 말이 나면 승리' },
    skullking: { label: '스컬킹', description: '이길 횟수를 맞히는 해적 카드', icon: Anchor, tone: 'amber', rules: '승수 예측 · 무늬 따라 내기 · 해적, 인어, 스컬킹' },
    tichu: { label: '티츄', description: '2 대 2 · 카드를 먼저 비우기', icon: Layers, tone: 'green', rules: '카드 교환 · 같은 종류의 더 높은 조합 · 폭탄 · 티츄 선언' },
    mighty: { label: '마이티', description: '숨은 프렌드와 함께하는 공약 승부', icon: Club, tone: 'green', rules: '공약 · 기루다 · 프렌드 · 점수 카드 20장' },
    yacht: { label: '야추', description: '주사위 다섯 개로 족보 채우기', icon: Dices, tone: 'amber', rules: '주사위 다시 굴리기 · 족보 한 칸씩 채우기 · 총점 승부' },
    mahjong: { label: '마작', description: '리치 마작 · 네 면을 모으는 대국', icon: WalletCards, tone: 'green', rules: '리치 마작 · 도라 · 울기 · 역이 있어야 화료' },
    dixit: { label: '딕싯', description: '그림에 어울리는 이야기 찾기', icon: Images, tone: 'amber', rules: '이야기꾼의 힌트 · 비슷한 그림 내기 · 투표' },
} satisfies Record<GameType, {
    label: string;
    description: string;
    icon: typeof Crown;
    tone: string;
    rules: string;
}>;
export function gameDetails(type: GameType = 'gomoku') { return GAME_DETAILS[type]; }
