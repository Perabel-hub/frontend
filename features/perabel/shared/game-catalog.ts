import { Crown, Grid3X3, CircleDot, Spade, Swords } from 'lucide-react';
import type { GameType } from '@/features/perabel/shared/types';
export const GAME_CATEGORIES: { id: string; label: string; games: readonly GameType[] }[] = [
    { id: 'classic', label: '클래식', games: ['gomoku', 'chess', 'janggi', 'go', 'othello', 'poker'] },
];
export const GAME_TYPES: GameType[] = GAME_CATEGORIES.flatMap(category => category.games);
export function gamePlayerCount(type: GameType) {
    const limit = gameDetails(type).playerLimit;
    return limit === 2 ? '2인' : `2~${limit}인`;
}
export const GAME_DETAILS = {
    gomoku: { label: '오목', description: '2인 · 다섯 돌을 연결하는 대국', icon: Grid3X3, tone: 'green', playerLimit: 2, rules: '다섯 돌 연결 · 금수와 착수 시간 설정 가능' },
    chess: { label: '체스', description: '2인 · 킹을 향한 전략 대결', icon: Crown, tone: 'amber', playerLimit: 2, rules: '체크메이트 · 캐슬링 · 앙파상 · 승격 · 반복 및 50수 무승부' },
    janggi: { label: '장기', description: '2인 · 초와 한의 수 싸움', icon: Swords, tone: 'green', playerLimit: 2, rules: '초 선공 · 고정 마상 배치 · 외통 · 빅장 · 한 수 쉼 · 3회 반복 무승부' },
    go: { label: '바둑', description: '2인 · 돌과 집을 만드는 대국', icon: CircleDot, tone: 'amber', playerLimit: 2, rules: '중국식 면적 계가 · 백 덤 6.5집 · 자충 금지 · 동형 반복 금지 · 두 번 패스 후 사석 합의' },
    othello: { label: '오셀로', description: '2인 · 돌을 뒤집는 역전 승부', icon: CircleDot, tone: 'green', playerLimit: 2, rules: '8 × 8 · 흑 선공 · 둘 곳이 없으면 자동 패스 · 양쪽 모두 둘 수 없으면 종료' },
    poker: { label: '7홀덤', description: '2~7인 · 함께 즐기는 카드 게임', icon: Spade, tone: 'amber', playerLimit: 7, rules: '텍사스 홀덤 · 시작 골드 1,000 G · 총 10라운드' },
} satisfies Record<GameType, {
    label: string;
    description: string;
    icon: typeof Crown;
    tone: string;
    playerLimit: number;
    rules: string;
}>;
export function gameDetails(type: GameType = 'poker') { return GAME_DETAILS[type]; }
