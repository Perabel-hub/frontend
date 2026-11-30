"use client";

import { useState } from "react";
import { Settings2, SlidersHorizontal } from "lucide-react";
import { RoomOptions } from "@/features/perabel/room/room-options";
import type { GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/shared/in-game-room-settings.css";

export function InGameSettingsDialog({ room, mode, onClose }: { room: GameRoom; mode: "room" | "game"; onClose: () => void }) {
  return <span className="in-game-settings-dialog">
    <RoomOptions room={room} mode={mode} open hideTrigger onOpenChange={(value) => { if (!value) onClose(); }} />
  </span>;
}

export function InGameRoomSettings({ room }: { room: GameRoom }) {
  const [mode, setMode] = useState<"room" | "game" | null>(null);
  function open(next: "room" | "game") {
    setMode(next);
  }
  return <>
    <button type="button" onClick={() => open("room")}><Settings2 size={21} aria-hidden="true" /><span>방 설정</span></button>
    <button type="button" onClick={() => open("game")}><SlidersHorizontal size={21} aria-hidden="true" /><span>게임 설정</span></button>
    {mode && <InGameSettingsDialog room={room} mode={mode} onClose={() => setMode(null)} />}
  </>;
}
