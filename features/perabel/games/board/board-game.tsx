'use client';
import { PieceScene } from "@/features/perabel/games/board/piece-scene";
import { StoneScene } from "@/features/perabel/games/stones/stone-scene";
import { useState } from 'react';
import { Check, SkipForward } from 'lucide-react';
import type { BoardView, GameRoom } from '@/features/perabel/shared/types';
import { memberName } from '@/features/perabel/shared/types';
import { gameDetails } from '@/features/perabel/shared/game-catalog';
import { useGameClient } from '@/features/perabel/shared/room-provider';
import { MatchRoomShell } from '@/features/perabel/shared/match-room-shell';
import { GameDialog } from '@/features/perabel/shared/game-dialog';
import { GameResultDialog } from '@/features/perabel/shared/game-result-dialog';
import '@/features/perabel/games/board/board-game.css';
const chessPieces: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const janggiPieces: Record<string, string> = { K: '楚', A: '士', E: '象', N: '馬', R: '車', C: '包', P: '卒', k: '漢', a: '士', e: '象', n: '馬', r: '車', c: '砲', p: '兵' };
const chessNames: Record<string, string> = { k: '킹', q: '퀸', r: '룩', b: '비숍', n: '나이트', p: '폰' };
const janggiNames: Record<string, string> = { k: '왕', a: '사', e: '상', n: '마', r: '차', c: '포', p: '졸' };
export function BoardGame({ room, game: g }: {
    room: GameRoom;
    game: BoardView;
}) {
    const { client, viewerId, pending, status } = useGameClient();
    const [overhead, setOverhead] = useState(false);
    const [selection, setSelection] = useState<{
        id: string;
        move: number;
        from: number;
    } | null>(null);
    const [promotion, setPromotion] = useState<{
        from: number;
        to: number;
    } | null>(null);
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
    const turnState = g.phase === 'finished' ? 'finished' : g.phase === 'scoring' ? 'scoring'
        : paused || status !== 'connected' ? 'paused' : !player ? 'spectating' : g.turnId === viewerId ? 'mine' : 'opponent';
    const starInset = g.width === 9 ? 2 : 3;
    const starPoints = [starInset, Math.floor(g.width / 2), g.width - starInset - 1];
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
    return <MatchRoomShell room={room} players={g.players} playerLabels={g.type === 'chess' ? ['백', '흑'] : g.type === 'janggi' ? ['초', '한'] : ['흑', '백']} turnId={g.turnId} finished={g.phase === 'finished'}
      summary={<><strong>{g.moves.length}수</strong><span>{g.check ? '체크 / 장군' : g.phase === 'scoring' ? '사석 확인 · 계가' : g.phase === 'finished' ? '대국 종료' : '대국 진행 중'}</span></>}
      canResign={player && g.phase !== 'finished' && !pending && status === 'connected' && !paused}
      onResign={() => client.boardResign(g.id)}
      history={<div className="board-move-history"><ol>{[...g.moves].map((m, i) => <li key={i}>{i + 1}. {m.pass ? '패스' : `${m.from === undefined ? '' : `${coordinate(m.from)} → `}${coordinate(m.to!)}${m.promotion ? ` (${m.promotion.toUpperCase()})` : ''}`}</li>)}</ol>{!g.moves.length && <p>아직 둔 수가 없어요.</p>}</div>}>
    <section className="board-match" data-game={g.type} data-overhead={overhead} data-turn={turnState}>
    <div className="board-match-main">
      <div className="board-match-heading"><div><span className="board-eyebrow">PERABEL · {detail.label}</span><h1>{g.phase === 'finished' ? g.result : g.phase === 'scoring' ? '사석 확인 및 계가' : paused ? '재접속을 기다리는 중' : g.turnId === viewerId ? '내 차례입니다' : `${memberName(room, g.turnId)} 차례`}</h1></div><span>{g.moves.length}수 {g.check ? '· 체크 / 장군' : ''}</span></div>
      {g.type === "go" && (
        <button type="button" className="gm-camera" aria-pressed={!overhead} onClick={() => setOverhead(!overhead)}>
          <span aria-hidden="true" /> 3D 시점
        </button>
      )}
      <div className="board-table">
      <div className="board-coordinate-files" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${g.width},1fr)` }}>{cells.slice(0, g.width).map(i => <span key={i}>{'ABCDEFGHJKLMNOPQRST'[i % g.width]}</span>)}</div>
      <div className="board-coordinate-ranks" aria-hidden="true" style={{ gridTemplateRows: `repeat(${g.height},1fr)` }}>{Array.from({ length: g.height }, (_, y) => <span key={y}>{flipped ? y + 1 : g.height - y}</span>)}</div>
      <div data-white={g.type === "go" && ownSide === 1} className={`board-surface ${pieces ? 'piece-board' : 'stone-board'} ${g.type}`} style={{ gridTemplateColumns: `repeat(${g.width},minmax(0,1fr))`, aspectRatio: `${g.width}/${g.height}` }} role="group" aria-label={`${detail.label} 게임판`}>
        {(g.type === 'go' || g.type === 'janggi') && <svg className="board-lines" viewBox={`0 0 ${g.width} ${g.height}`} preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: g.height }, (_, i) => <line key={`h${i}`} x1=".5" y1={i + .5} x2={g.width - .5} y2={i + .5} />)}
          {Array.from({ length: g.width }, (_, i) => <line key={`v${i}`} x1={i + .5} y1=".5" x2={i + .5} y2={g.height - .5} />)}
          {g.type === 'go' && starPoints.flatMap(y => starPoints.map(x => <circle key={`${x}-${y}`} cx={x + .5} cy={y + .5} r=".075" />))}
        </svg>}
        {g.type === 'janggi' && <svg className="board-palaces" viewBox="0 0 9 10" preserveAspectRatio="none" aria-hidden="true"><path d="M3.5 .5L5.5 2.5M5.5 .5L3.5 2.5M3.5 7.5L5.5 9.5M5.5 7.5L3.5 9.5"/></svg>}
        {g.type === "go" && <StoneScene overhead={overhead} key={g.id} size={g.width} board={g.board} moves={g.moves.length} last={g.moves.at(-1)?.to} dead={g.deadStones} />}
        {g.type !== "go" && <PieceScene key={g.id} game={g} flipped={flipped} />}
        {cells.map(i => {
            const p = g.board[i], x = i % g.width, y = Math.floor(i / g.width), last = g.moves.at(-1)?.to === i, dead = g.deadStones?.includes(i);
            // Use the solid silhouette for both sides so ivory pieces have a visible body.
            const label = g.type === 'chess' ? chessPieces[p.toLowerCase()] : g.type === 'janggi' ? janggiPieces[p] : '';
            const pieceName = g.type === 'chess' ? chessNames[p.toLowerCase()] ?? ''
                : g.type === 'janggi' ? janggiNames[p.toLowerCase()] ?? '' : p === 'b' ? '흑돌' : p === 'w' ? '백돌' : '';
            const sideName = g.type === 'janggi' ? (p === p.toUpperCase() ? '초' : '한') : (p === p.toUpperCase() ? '백' : '흑');
            return <button key={i} type="button" className={`board-cell ${(x + y) % 2 ? 'dark' : 'light'}`} data-selected={selected === i} data-legal={canMove && destinations.has(i)} data-last={last} disabled={!(canMove || scoring)} onClick={() => click(i)} aria-label={`${coordinate(i)} ${p ? pieces ? `${sideName} ${pieceName}` : pieceName : '빈 칸'}`} aria-pressed={selected === i}>
            {!pieces && <span className="board-intersection" aria-hidden="true"/>}
            {p && <span className={`board-piece ${pieces ? (p === p.toUpperCase() ? 'first' : 'second') : (p === 'b' ? 'black' : 'white')}`} data-kind={p.toLowerCase()} data-dead={dead} aria-hidden="true">{label}</span>}
            {!p && canMove && destinations.has(i) && <span className="board-legal-dot"/>}
            {((flipped ? y === 0 : y === g.height - 1)) && <small className="board-file">{'ABCDEFGHJKLMNOPQRST'[x]}</small>}
          </button>;
        })}
      </div>
      <div className="board-turn-caption" role="status" aria-live="polite"><i aria-hidden="true" />{g.phase === 'finished' ? '대국 종료' : g.phase === 'scoring' ? '사석 확인 · 계가 중' : paused || status !== 'connected' ? '연결 복구 대기' : !player ? '관전 중' : g.turnId === viewerId ? '내 차례 · 착수해 주세요' : '상대 차례 · 판을 살펴보세요'}</div>
      </div>
      <div className="board-match-actions">
        {g.phase !== 'finished' && <>
          {g.legalMoves.some(m => m.pass) && <button className="secondary-button" disabled={!canMove} onClick={() => void move({ pass: true })}><SkipForward size={16}/>{g.type === 'go' ? '패스' : '한 수 쉼'}</button>}
          {scoring && <><button className="primary-button" disabled={g.scoringApproved?.includes(viewerId)} onClick={() => void move({ action: 'approve' })}><Check size={16}/>{g.scoringApproved?.includes(viewerId) ? '상대 동의 대기' : '계가 동의'}</button><button className="secondary-button" onClick={() => void move({ action: 'resume' })}>대국 계속</button></>}
        </>}
        {!player && <span className="board-spectator-label">관전 중</span>}
      </div>
      {g.score && <p className="board-score">{g.type === 'go' ? '면적' : '돌 수'} · 흑 {g.score[0]} / 백 {g.score[1]}{g.type === 'go' ? ' · 백 덤 6.5집 포함' : ''}</p>}
      {g.phase === 'scoring' && <p className="board-rule-note">사석인 돌 무리를 누르면 표시가 바뀝니다. 양쪽 모두 동의하면 종료됩니다. 의견이 다르면 대국을 계속하세요.</p>}
      {error && <p className="pb-alert" role="alert">{error}</p>}
      <details className="board-rules"><summary>게임 규칙</summary><p>{detail.rules}</p><p>착수 시간 제한 없음{g.type === 'janggi' ? ' · 초기 배치는 고정이며 포진 선택은 지원하지 않습니다.' : ''}</p></details>
    </div>
    {promotion && canMove && <GameDialog title="승격할 기물 선택" onClose={() => setPromotion(null)}><div className="board-promotion">{['q', 'r', 'b', 'n'].map(p => <button className="secondary-button" key={p} disabled={pending} onClick={() => void move({ ...promotion, promotion: p })}>{chessPieces[ownSide === 0 ? p.toUpperCase() : p]}</button>)}</div></GameDialog>}
    <GameResultDialog gameId={g.id} finished={g.phase === 'finished' && status === 'connected'} players={g.players} winnerIds={g.winnerId ? [g.winnerId] : []} result={g.result} room={room} viewerId={viewerId} canReturn={!pending && status === 'connected'} onReturn={client.returnToRoom}>
      {g.score && <div className="game-result-summary">흑 {g.score[0]} · 백 {g.score[1]}{g.type === 'go' ? ' (덤 포함)' : ' 돌'}<br />총 {g.moves.length}수</div>}
    </GameResultDialog>
  </section>
  </MatchRoomShell>;
}
