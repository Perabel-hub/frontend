'use client';
import { useState } from 'react';
import { Flag, RotateCcw, Check, SkipForward } from 'lucide-react';
import type { BoardView, GameRoom } from '@/features/perabel/shared/types';
import { memberName } from '@/features/perabel/shared/types';
import { gameDetails } from '@/features/perabel/shared/game-catalog';
import { useGameClient } from '@/features/perabel/shared/room-provider';
import { RoomChat } from '@/features/perabel/room/room-chat';
import { GameDialog } from '@/features/perabel/shared/game-dialog';
import '@/features/perabel/games/board/board-game.css';
const chessPieces: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const janggiPieces: Record<string, string> = { K: '楚', A: '士', E: '象', N: '馬', R: '車', C: '包', P: '卒', k: '漢', a: '士', e: '象', n: '馬', r: '車', c: '砲', p: '兵' };
export function BoardGame({ room, game: g }: {
    room: GameRoom;
    game: BoardView;
}) {
    const { client, viewerId, pending, status } = useGameClient();
    const [selection, setSelection] = useState<{
        id: string;
        move: number;
        from: number;
    } | null>(null);
    const [promotion, setPromotion] = useState<{
        from: number;
        to: number;
    } | null>(null);
    const [resigning, setResigning] = useState(false);
    const [error, setError] = useState('');
    const ownSide = g.players.indexOf(viewerId), player = ownSide >= 0 && room.players.includes(viewerId);
    const paused = Object.keys(room.disconnected ?? {}).length > 0;
    const canMove = player && g.phase === 'playing' && g.turnId === viewerId && !pending && status === 'connected' && !paused;
    const scoring = player && g.phase === 'scoring' && !pending && status === 'connected' && !paused;
    const selected = selection?.id === g.id && selection.move === g.moves.length ? selection.from : null;
    const pieces = g.type === 'chess' || g.type === 'janggi';
    const destinations = new Set(g.legalMoves.filter(m => !pieces || m.from === selected).map(m => m.to));
    const detail = gameDetails(g.type);
    const flipped = pieces && ownSide === 1;
    const cells = Array.from({ length: g.board.length }, (_, i) => flipped ? g.board.length - 1 - i : i);
    const coordinate = (i: number) => `${'ABCDEFGHJKLMNOPQRST'[i % g.width]}${g.height - Math.floor(i / g.width)}`;
    async function move(data: {
        from?: number;
        to?: number;
        pass?: boolean;
        promotion?: string;
        action?: string;
    }) {
        setError('');
        try {
            await client.boardMove(g.id, g.moves.length, data);
            setSelection(null);
            setPromotion(null);
        }
        catch (cause) {
            setError(cause instanceof Error ? cause.message : '착수하지 못했어요.');
        }
    }
    function click(i: number) {
        if (scoring && g.board[i]) {
            void move({ action: 'dead', to: i });
            return;
        }
        if (!canMove)
            return;
        if (!pieces) {
            if (destinations.has(i))
                void move({ to: i });
            return;
        }
        if (selected !== null && destinations.has(i)) {
            if (g.legalMoves.some(m => m.from === selected && m.to === i && m.promotion))
                setPromotion({ from: selected, to: i });
            else
                void move({ from: selected, to: i });
        }
        else if (g.legalMoves.some(m => m.from === i))
            setSelection({ id: g.id, move: g.moves.length, from: i });
        else
            setSelection(null);
    }
    return <section className="board-match" data-game={g.type}>
    <div className="board-match-main">
      <div className="board-match-heading"><div><span className="board-eyebrow">PERABEL · {detail.label}</span><h1>{g.phase === 'finished' ? g.result : g.phase === 'scoring' ? '사석 확인 및 계가' : paused ? '재접속을 기다리는 중' : g.turnId === viewerId ? '내 차례입니다' : `${memberName(room, g.turnId)} 차례`}</h1></div><span>{g.moves.length}수 {g.check ? '· 체크 / 장군' : ''}</span></div>
      <div className="board-player-strip">{g.players.map((id, i) => <div key={id} data-active={g.phase === 'playing' && g.turnId === id}><span className={`board-side side-${i}`}>{g.type === 'chess' ? (i ? '흑' : '백') : g.type === 'janggi' ? (i ? '한' : '초') : (i ? '백' : '흑')}</span><strong>{memberName(room, id)}</strong>{id === viewerId && <small>나</small>}{g.winnerId === id && <b>승리</b>}</div>)}</div>
      <div className={`board-surface ${pieces ? 'piece-board' : 'stone-board'} ${g.type}`} style={{ gridTemplateColumns: `repeat(${g.width},1fr)`, aspectRatio: `${g.width}/${g.height}` }} role="group" aria-label={`${detail.label} 게임판`}>
        {g.type === 'janggi' && <svg className="board-palaces" viewBox="0 0 9 10" preserveAspectRatio="none" aria-hidden="true"><path d="M3.5 .5L5.5 2.5M5.5 .5L3.5 2.5M3.5 7.5L5.5 9.5M5.5 7.5L3.5 9.5"/></svg>}
        {cells.map(i => {
            const p = g.board[i], x = i % g.width, y = Math.floor(i / g.width), last = g.moves.at(-1)?.to === i, dead = g.deadStones?.includes(i);
            const label = g.type === 'chess' ? chessPieces[p] : g.type === 'janggi' ? janggiPieces[p] : '';
            return <button key={i} type="button" className={`board-cell ${(x + y) % 2 ? 'dark' : 'light'}`} data-selected={selected === i} data-legal={canMove && destinations.has(i)} data-last={last} disabled={!(canMove || scoring)} onClick={() => click(i)} aria-label={`${coordinate(i)} ${label ?? p ?? '빈 칸'}`} aria-pressed={selected === i}>
            {!pieces && <span className="board-intersection" aria-hidden="true"/>}
            {p && <span className={`board-piece ${pieces ? (p === p.toUpperCase() ? 'first' : 'second') : (p === 'b' ? 'black' : 'white')}`} data-dead={dead}>{label}</span>}
            {!p && canMove && destinations.has(i) && <span className="board-legal-dot"/>}
            {((flipped ? y === 0 : y === g.height - 1)) && <small className="board-file">{'ABCDEFGHJKLMNOPQRST'[x]}</small>}
          </button>;
        })}
      </div>
      <div className="board-match-actions">
        {g.phase === 'finished' ? <button className="primary-button" disabled={pending || status !== 'connected'} onClick={() => void client.returnToRoom().catch(() => { })}><RotateCcw size={16}/>대기방으로</button> : <>
          {g.legalMoves.some(m => m.pass) && <button className="secondary-button" disabled={!canMove} onClick={() => void move({ pass: true })}><SkipForward size={16}/>{g.type === 'go' ? '패스' : '한 수 쉼'}</button>}
          {scoring && <><button className="primary-button" disabled={g.scoringApproved?.includes(viewerId)} onClick={() => void move({ action: 'approve' })}><Check size={16}/>{g.scoringApproved?.includes(viewerId) ? '상대 동의 대기' : '계가 동의'}</button><button className="secondary-button" onClick={() => void move({ action: 'resume' })}>대국 계속</button></>}
          {player && <button className="secondary-button" disabled={pending || status !== 'connected'} onClick={() => setResigning(true)}><Flag size={16}/>기권</button>}
        </>}
        {!player && <span className="board-spectator-label">관전 중</span>}
      </div>
      {g.score && <p className="board-score">{g.type === 'go' ? '면적' : '돌 수'} · 흑 {g.score[0]} / 백 {g.score[1]}{g.type === 'go' ? ' · 백 덤 6.5집 포함' : ''}</p>}
      {g.phase === 'scoring' && <p className="board-rule-note">사석인 돌 무리를 누르면 표시가 바뀝니다. 양쪽 모두 동의하면 종료됩니다. 의견이 다르면 대국을 계속하세요.</p>}
      {error && <p className="pb-alert" role="alert">{error}</p>}
      <details className="board-rules"><summary>게임 규칙</summary><p>{detail.rules}</p><p>착수 시간 제한 없음{g.type === 'janggi' ? ' · 초기 배치는 고정이며 포진 선택은 지원하지 않습니다.' : ''}</p></details>
    </div>
    <aside className="board-match-aside"><RoomChat room={room}/><div className="board-move-history"><h2>착수 기록</h2><ol>{g.moves.map((m, i) => <li key={i}>{i + 1}. {m.pass ? '패스' : `${m.from === undefined ? '' : `${coordinate(m.from)} → `}${coordinate(m.to!)}${m.promotion ? ` (${m.promotion.toUpperCase()})` : ''}`}</li>)}</ol></div></aside>
    {promotion && <GameDialog title="승격할 기물 선택" onClose={() => setPromotion(null)}><div className="board-promotion">{['q', 'r', 'b', 'n'].map(p => <button className="secondary-button" key={p} disabled={pending} onClick={() => void move({ ...promotion, promotion: p })}>{chessPieces[ownSide === 0 ? p.toUpperCase() : p]}</button>)}</div></GameDialog>}
    {resigning && <GameDialog title="기권하시겠어요?" onClose={() => setResigning(false)}><p>기권하면 상대방의 승리로 대국이 종료됩니다.</p><button className="primary-button" disabled={pending} onClick={() => void client.boardResign(g.id).then(() => setResigning(false)).catch(() => setResigning(false))}>기권하기</button></GameDialog>}
  </section>;
}
