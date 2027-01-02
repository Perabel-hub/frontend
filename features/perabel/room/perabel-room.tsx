"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import "@/features/perabel/lobby/lobby.css";
import { RoomLounge } from "@/features/perabel/room/room-lounge";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import dynamic from "next/dynamic";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { EffectsContext } from "@/features/perabel/effects/effects-context";
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import type { GameRoom, GameType } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";

function GameLoading() {
  const t = useTranslation();
  return <p role="status" aria-live="polite">{t("게임 화면을 불러오는 중이에요.")}</p>;
}

const GomokuGame = dynamic(
  () => import("@/features/perabel/games/gomoku/gomoku-game").then((module) => module.GomokuGame),
  { loading: GameLoading },
);
const boardGames = {
  chess: dynamic(
    () => import("@/features/perabel/games/chess/chess-game").then((module) => module.ChessGame),
    { loading: GameLoading },
  ),
  janggi: dynamic(
    () => import("@/features/perabel/games/janggi/janggi-game").then((module) => module.JanggiGame),
    { loading: GameLoading },
  ),
  go: dynamic(
    () => import("@/features/perabel/games/go/go-game").then((module) => module.GoGame),
    { loading: GameLoading },
  ),
  othello: dynamic(
    () => import("@/features/perabel/games/othello/othello-game").then((module) => module.OthelloGame),
    { loading: GameLoading },
  ),
};

/** Every game reads its own `view` and `hand`; the room only passes them on. */
type TableGameScreen = ComponentType<TableGameProps>;
const tableGames: Partial<Record<GameType, ComponentType<TableGameProps>>> = {
  yacht: dynamic(
    () => import("@/features/perabel/games/yacht/yacht-game").then((module) => module.YachtGame as TableGameScreen),
    { loading: GameLoading },
  ),
  skullking: dynamic(
    () => import("@/features/perabel/games/skullking/skullking-game").then(async (module) => { await module.prepareSkullKing(); return module.SkullKingGame as TableGameScreen; }),
    { loading: GameLoading },
  ),
  tichu: dynamic(
    () => import("@/features/perabel/games/tichu/tichu-game").then((module) => module.TichuGame as TableGameScreen),
    { loading: GameLoading },
  ),
  mahjong: dynamic(
    () => import("@/features/perabel/games/mahjong/mahjong-game").then((module) => module.MahjongGame as TableGameScreen),
    { loading: GameLoading },
  ),
  yutnori: dynamic(
    () => import("@/features/perabel/games/yutnori/yutnori-game").then((module) => module.YutnoriGame as TableGameScreen),
    { loading: GameLoading },
  ),
  mighty: dynamic(
    () => import("@/features/perabel/games/mighty/mighty-game").then((module) => module.MightyGame as TableGameScreen),
    { loading: GameLoading },
  ),
  quoridor: dynamic(
    () => import("@/features/perabel/games/quoridor/quoridor-game").then((module) => module.QuoridorGame as TableGameScreen),
    { loading: GameLoading },
  ),
};

/** Only an administrator ever loads the shows. */
const EffectsStage = dynamic(() => import("@/features/perabel/effects/effects-stage").then((module) => module.EffectsStage), { ssr: false, loading: GameLoading });

const matchOf = (room: GameRoom | null) => room?.tableGame ?? room?.boardGame ?? room?.gomoku;
/** The screen of the game that is played in a room. Another `id` starts it afresh. */
function GameScreen({ room, id = matchOf(room)?.id }: { room: GameRoom; id?: string }) {
  const TableGame = room.tableGame && tableGames[room.tableGame.type], BoardGame = room.boardGame && boardGames[room.boardGame.type];
  if (TableGame && room.tableGame) return <TableGame key={id} room={room} game={room.tableGame} />;
  if (BoardGame && room.boardGame) return <BoardGame key={id} room={room} game={room.boardGame} />;
  return room.gameType === "gomoku" && room.gomoku ? <GomokuGame key={id} room={room} game={room.gomoku} /> : <GameLoading />;
}

export function PerabelRoom({
  roomCode,
  game = false,
}: {
  roomCode: string;
  game?: boolean;
}) {
  const t = useTranslation();
  const {
    room: currentRoom,
    viewerId,
    status,
    error,
    pending,
    client,
    goneRoom,
  } = useGameClient();
  const router = useRouter();
  const [copyStatus, setCopyStatus] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  function showCopyStatus(message: string) {
    clearTimeout(copyTimer.current);
    setCopyStatus(message);
    copyTimer.current = setTimeout(() => setCopyStatus(""), 2200);
  }
  const roomPath = `/rooms/${encodeURIComponent(roomCode)}`;
  const connected = status === "connected";
  // The page of a room that is gone is only on its way to the lobby.
  const refused = !!error && goneRoom !== roomCode;
  const room = currentRoom?.roomCode === roomCode ? currentRoom : null;
  const returned = room?.returnedIds?.includes(viewerId) ?? false;
  const { phase } = useEntrance();
  // While the doors are in front, the waiting room stays until the page of the game takes its place.
  const playing = room?.status === "playing" && !returned && (game || !phase);
  const { isAdmin } = useAuthSession(), match = matchOf(room), [staged, setStaged] = useState("");
  // The shows belong to the match during which they were opened, and end with it.
  const showing = playing && !!isAdmin && !!match && staged === match.id;
  const called = !!match && ("turnIds" in match ? match.turnIds.includes(viewerId) : match.turnId === viewerId);
  const openEffects = playing && isAdmin && match && !room?.loading ? () => setStaged(match.id) : null;
  async function leave() {
    try {
      await client.leave();
      router.push("/");
    } catch {}
  }
  return (
    <main
      className={`pb-page pb-room-page ${playing ? `pb-game-page gm-room-page` : "arena-room"}`}
      data-effects={showing || undefined}
    >
      {playing && (
        <PerabelHeader
          tucked
          roomName={room?.name}
          roomCode={room?.roomCode}
          copyStatus={copyStatus}
          onCopy={async () => {
            try {
              await navigator.clipboard.writeText(
                new URL(roomPath, window.location.origin).href,
              );
              showCopyStatus(t("방 링크 복사됨"));
            } catch {
              showCopyStatus(t("복사 실패"));
            }
          }}
        />
      )}
      {!room ? (
        <section className="arena-missing" data-waiting={!refused}>
          {!refused && <LoaderCircle className="arena-missing-spinner" size={44} aria-hidden="true" />}
          <h1 role={refused ? undefined : "status"}>{refused ? t("방에 입장하지 못했어요") : connected ? t("입장 중") : t("서버에 다시 연결하고 있어요.")}</h1>
          {connected && refused && (
            <form
              className="room-password-entry"
              onSubmit={(e) => {
                e.preventDefault();
                void client.join(roomCode, joinPassword).catch(() => {});
              }}
            >
              <label>{t("방 비밀번호")}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  maxLength={32}
                />
              </label>
              <button className="primary-button" disabled={pending}>{t("입장하기")}
              </button>
            </form>
          )}
          <Link href="/">{t("방 찾기로")}</Link>
        </section>
      ) : playing ? (
        <EffectsContext.Provider value={openEffects}>
          {showing ? <EffectsStage room={room} called={called} onClose={() => setStaged("")}>{(shown) => <GameScreen room={shown} id="show" />}</EffectsStage> : <GameScreen room={room} />}
        </EffectsContext.Provider>
      ) : (
        <RoomLounge
          room={room}
          leave={leave}
          copyStatus={copyStatus}
          onCopy={async () => {
            try {
              await navigator.clipboard.writeText(
                new URL(roomPath, window.location.origin).href,
              );
              showCopyStatus(t("방 링크 복사됨"));
            } catch {
              showCopyStatus(t("복사 실패"));
            }
          }}
        />
      )}
    </main>
  );
}
