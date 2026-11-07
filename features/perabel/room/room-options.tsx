"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import type { GameRoom } from "../shared/types";
export function RoomOptions({ room }: { room: GameRoom }) {
  const { client, viewerId, pending } = useGameClient();
  const [open, setOpen] = useState(false);
  return (
    <div className="room-options">
      <Button variant="outline" onClick={() => setOpen(!open)}>
        방 설정
      </Button>
      {open && (
        <form
          key={`${room.name}:${room.maxPlayer}`}
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            try {
              await client.configureRoom({
                name: String(data.get("name")),
                maxPlayers: Number(data.get("maxPlayers")),
              });
              setOpen(false);
            } catch {}
          }}
        >
          <label>
            방 이름
            <input
              name="name"
              defaultValue={room.name}
              maxLength={20}
              required
              disabled={viewerId !== room.hostId}
            />
          </label>
          <label>
            최대 인원 (관전 포함)
            <input
              name="maxPlayers"
              type="number"
              min={2}
              max={16}
              defaultValue={room.maxPlayer}
              required
              disabled={viewerId !== room.hostId}
            />
          </label>
          {viewerId === room.hostId && (
            <Button type="submit" disabled={pending}>
              저장
            </Button>
          )}
        </form>
      )}
    </div>
  );
}
