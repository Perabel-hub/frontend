import type { GameType, MemberProfile, RoomSettingsInput } from "@/features/perabel/shared/types";

export function createRoomCommands(
  gameAction: (event: string, payload?: unknown) => Promise<void>,
  request: (event: string, payload?: unknown) => Promise<unknown>,
) {
  return {
    boardMove: (id: string, moveNumber: number, move: {from?:number;to?:number;pass?:boolean;promotion?:string;action?:string}) =>
      gameAction("board:move", { id, moveNumber, ...move }),
    boardResign: (id: string) => gameAction("board:resign", { id }),
    selectGame: (gameType: GameType) => gameAction("room:game", { gameType }),
    gomokuMove: (id: string, x: number, y: number, moveNumber: number) =>
      gameAction("gomoku:move", { id, x, y, moveNumber }),
    gomokuResign: (id: string) => gameAction("gomoku:resign", { id }),
    gomokuUndo: (
      id: string,
      moveNumber: number,
      action: "request" | "accept" | "reject",
    ) => gameAction("gomoku:undo", { id, moveNumber, action }),
    gomokuDraw: (id: string, moveNumber: number, action: "request" | "accept" | "reject", requestId?: string) =>
      gameAction("gomoku:draw", { id, moveNumber, action, requestId }),
    configureRoom: (settings: RoomSettingsInput) =>
      gameAction("room:settings", { settings }),
    pokerAction: (
      id: string,
      action: "fold" | "call" | "raise",
      amount?: number,
    ) =>
      gameAction("poker:action", {
        id,
        action,
        ...(amount === undefined ? {} : { amount }),
      }),
    updateProfile: (profile: MemberProfile) =>
      request("room:profile", { profile }),
    changeSeat: (seat: 1 | 2, playerId?: string) =>
      gameAction("room:seat", { seat, ...(playerId ? { playerId } : {}) }),
    changeRole: (role: "player" | "spectator", playerId?: string, seat?: 1 | 2) =>
      gameAction("room:role", { role, ...(seat ? { seat } : {}), ...(playerId ? { playerId } : {}) }),
    transferHost: (playerId: string) => gameAction("room:host", { playerId }),
    kick: (playerId: string) => gameAction("room:kick", { playerId }),
    ready: (ready: boolean) => gameAction("room:ready", { ready }),
    startGame: () => gameAction("game:start"),
    stopGame: () => gameAction("game:stop"),
    resetGame: () => gameAction("game:reset"),
    returnToRoom: () => gameAction("game:return"),
  };
}
