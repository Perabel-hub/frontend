"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { Crown } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { Layer } from "@/features/perabel/games/board/board-show";
import { findThreat } from "@/features/perabel/games/board/threats";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { chessEnding } from "@/features/perabel/games/chess/chess-config";
import { useChessSettings } from "@/features/perabel/games/chess/chess-settings";
import { ChessTable } from "@/features/perabel/games/chess/chess-table";
import { useChessClock, useChessShow, useChessSound, type ChessCall } from "@/features/perabel/games/chess/use-chess-show";
import type { ChessState } from "@/features/perabel/games/chess/scene/chess-scene";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useReducedMotion } from "motion/react";
import "@/features/perabel/games/chess/chess.css";

const chessNames: Record<string, string> = { k: "킹", q: "퀸", r: "룩", b: "비숍", n: "나이트", p: "폰" };
const becomes: Record<string, string> = { q: "퀸으로 승격", r: "룩으로 승격", b: "비숍으로 승격", n: "나이트로 승격" };
const words: Record<ChessCall["kind"], string> = { check: "체크!", double: "더블 체크!", mate: "체크메이트!" };

/** A small plate at the top of the table that says what the board shows. It hides no man. */
function CallPlate({ call }: { call: ChessCall }) {
  const t = useTranslation();
  return <Layer><p key={call.key} className="chess-call" data-kind={call.kind} role="status" style={{ "--wait": `${call.wait}ms` } as CSSProperties}><Crown size={17} aria-hidden="true" />{t(words[call.kind])}</p></Layer>;
}

export function ChessGame(props: BoardGameProps) {
  const t = useTranslation(), match = useBoardMatch(props), { game: g, ownSide, pending, canMove, player, paused, status, viewerId } = match;
  const [promotion, setPromotion] = useState<{ from: number; to: number; move: number } | null>(null);
  const { flipped, selected, destinations, click, play } = usePieceMoves(match, (from, to) => setPromotion({ from, to, move: g.moves.length }));
  const settings = useChessSettings(), calm = !!useReducedMotion() || !settings.motion, sound = useChessSound();
  const threat = useMemo(() => findThreat(g), [g]), show = useChessShow(g, threat?.attackers.length ?? 0, !!threat?.mate, calm);
  useChessClock(g, { running: status === "connected" && !paused, viewerId }, sound);
  const ways = useMemo(() => {
    const all: Record<number, number[]> = {};
    for (const { from, to } of g.legalMoves) if (from !== undefined && to !== undefined) { const own = all[from] ??= []; if (!own.includes(to)) own.push(to); }
    return all;
  }, [g.legalMoves]);
  async function promote(kind: string) {
    if (promotion && promotion.move === g.moves.length && canMove && (await play(promotion.from, promotion.to, kind))) setPromotion(null);
  }
  const ending = chessEnding(g), chess: Omit<ChessState, "board" | "moves" | "last" | "from" | "own" | "canPlace" | "selected"> = {
    mine: player && g.phase === "playing" && g.turnId === viewerId && !paused, ways: canMove ? ways : {},
    check: threat && { king: threat.king, attackers: threat.attackers }, escapes: threat?.mate ? threat.escapes : [],
    ending, winner: g.winnerId ? g.players.indexOf(g.winnerId) as 0 | 1 : null,
    calm, speed: settings.speed, particles: settings.particles, finale: settings.finale, plain: settings.plain, strong: settings.strong,
  };
  return (
    <BoardMatch
      match={match}
      labels={["백", "흑"]}
      pieceNames={chessNames}
      flipped={flipped}
      selected={selected}
      destinations={destinations}
      click={click}
      own={{
        table: ({ state, ...scene }, view3d) => <ChessTable view3d={view3d} scene={{
          flipped: scene.flipped, columns: scene.columns, label: scene.label, describe: scene.describe, onPick: scene.onPick, desk: scene.desk, sound,
          state: { ...chess, board: state.board, moves: state.moves, last: state.last, from: state.from, own: state.own ?? null, canPlace: state.canPlace, selected: canMove ? selected : null },
        }} />,
        shows: show.call && <CallPlate call={show.call} />,
        calls: true, waiting: show.waiting,
        ending: ending === "king" ? "mate" : ending ?? undefined,
      }}
      dialog={promotion && promotion.move === g.moves.length && canMove && (
        <GameDialog title={t("승격할 기물 선택")} icon={<Crown />} className="chess-promotion" settled onClose={() => setPromotion(null)}>
          <div className="chess-promotion-men">
            {["q", "r", "b", "n"].map((kind) => (
              <button key={kind} type="button" aria-label={t(becomes[kind])} disabled={pending} onClick={() => void promote(kind)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/textures/chess/${ownSide === 1 ? "black" : "white"}-${kind}.webp`} alt="" width={240} height={320} />
                <span>{t(chessNames[kind])}</span>
              </button>
            ))}
          </div>
        </GameDialog>
      )}
    />
  );
}
