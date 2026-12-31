import { useState } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useRoomProfile } from "@/features/perabel/room/room-profile";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { matchPaused, memberName, type GameRoom, type TableGameView } from "@/features/perabel/shared/types";

export type TableGameProps<View = unknown, Hand = unknown> = { room: GameRoom; game: TableGameView<View, Hand> };
export type TableMove = { type: string; [key: string]: unknown };

/** What every game on the shared table needs: who sits where, whose turn it is, what is selected and how to act. */
export function useTableGame<View, Hand>({ room, game }: TableGameProps<View, Hand>, { keep = false }: { keep?: boolean } = {}) {
  const t = useTranslation();
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const seat = game.players.indexOf(viewerId);
  const connected = status === "connected", paused = matchPaused(room);
  const player = seat >= 0 && room.players.includes(viewerId) && !game.absent.includes(viewerId);
  const ready = player && game.phase === "playing" && connected && !paused && !pending;
  const mine = player && game.phase === "playing" && game.turnIds.includes(viewerId);
  const count = game.players.length, home = Math.max(0, seat);
  // A choice belongs to one stage of one turn; the next one starts without it.
  // Games in which one may act out of turn keep it from one turn to the next.
  const moment = keep ? game.stage : `${game.stage}/${mine}`;
  const [choice, setChoice] = useState<{ moment: string; picks: number[] }>({ moment, picks: [] });
  const picks = choice.moment === moment ? choice.picks : [];
  const choose = (next: number[]) => setChoice({ moment, picks: next });
  // A spectator may see every hand when the host allowed it, one of them large below the table.
  const hand = player || seat >= 0 ? game.hand : null, hands = seat < 0 ? game.hands : undefined;
  const [watched, watch] = useState(0);
  async function send(action: TableMove) {
    try {
      await client.tableAction(game.id, game.step, action);
      choose([]);
      return true;
    } catch {
      // The room shows what went wrong.
      return false;
    }
  }
  return {
    room, game, view: game.view, hand, client, viewerId, status, connected, pending, paused, t,
    /** Every hand by seat for a spectator who may see them, and the one shown below the table: the viewer's own or the watched one. */
    hands, watched, watch, front: hand ?? hands?.[watched] ?? null,
    seat, player, count, stage: game.stage,
    /** The viewer may act at this moment; `ready` also allows what does not need a turn. */
    active: mine && ready, mine, ready,
    picks, choose,
    toggle(pick: number, limit = Infinity) {
      if (picks.includes(pick)) choose(picks.filter((other) => other !== pick));
      else choose(limit === 1 ? [pick] : picks.length < limit ? [...picks, pick] : picks);
    },
    send,
    name: (at: number) => memberName(room, game.players[at], viewerId, profile.name),
    photo: (at: number) => (game.players[at] === viewerId ? profile.photo : room.memberProfiles?.[game.players[at]]?.photo) ?? "",
    /** How many places after the viewer a seat is. Spectators look from the first seat. */
    rel: (at: number) => (at - home + count) % count,
    seats: game.players.map((_, at) => at),
    turn: (at: number) => game.phase === "playing" && game.turnIds.includes(game.players[at]),
  };
}
export type TableMatchState<View = unknown, Hand = unknown> = ReturnType<typeof useTableGame<View, Hand>>;
