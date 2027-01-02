import type { BotLevel, GameType, MemberProfile, RoomSettingsInput } from "@/features/perabel/shared/types";

export function createRoomCommands(
  gameAction: (event: string, payload?: unknown) => Promise<void>,
  request: (event: string, payload?: unknown) => Promise<unknown>,
) {
  return {
    boardMove: (id: string, moveNumber: number, move: {from?:number;to?:number;pass?:boolean;promotion?:string;action?:string; formation?:number; requestId?:string}) =>
      gameAction("board:move", { id, moveNumber, ...move }),
    boardResign: (id: string) => gameAction("board:resign", { id }),
    tableAction: (id: string, step: number, action: { type: string; [key: string]: unknown }) =>
      gameAction("table:action", { id, step, action }),
    tableResign: (id: string) => gameAction("table:resign", { id }),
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
    revealRoomPassword: async () => {
      const response = await request("room:password");
      if (response && typeof response === "object" && "password" in response && typeof response.password === "string")
        return response.password;
      throw new Error("방 비밀번호를 확인하지 못했어요.");
    },
    configureRoom: (settings: RoomSettingsInput) =>
      gameAction("room:settings", { settings }),
    updateProfile: (profile: MemberProfile) =>
      request("room:profile", { profile }),
    changeSeat: (seat: number, playerId?: string) =>
      gameAction("room:seat", { seat, ...(playerId ? { playerId } : {}) }),
    changeRole: (role: "player" | "spectator", playerId?: string, seat?: number) =>
      gameAction("room:role", { role, ...(seat ? { seat } : {}), ...(playerId ? { playerId } : {}) }),
    /** The host lets two members change places, whether they play or watch. */
    swapMembers: (playerIds: [string, string]) => gameAction("room:swap", { playerIds }),
    transferHost: (playerId: string) => gameAction("room:host", { playerId }),
    /** The host adds one bot, or as many as the game can use. */
    addBots: (level: BotLevel, fill: boolean, seat?: number) => gameAction("room:bots", { level, fill, ...(seat ? { seat } : {}) }),
    kick: (playerId: string) => gameAction("room:kick", { playerId }),
    ready: (ready: boolean) => gameAction("room:ready", { ready }),
    // Everyone here tells the server when their table can be seen, so that the match starts for all at once.
    startGame: () => gameAction("game:start", { together: true }),
    gameLoaded: (id: string) => request("game:loaded", { id }),
    stopGame: () => gameAction("game:stop"),
    resetGame: () => gameAction("game:reset"),
    returnToRoom: () => gameAction("game:return"),
  };
}
