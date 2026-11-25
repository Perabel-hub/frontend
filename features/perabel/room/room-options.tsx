"use client";
import { useState } from "react";
import { Settings2 } from "lucide-react";
import { useGameClient } from "../shared/room-provider";
import type { GameRoom } from "../shared/types";

export function RoomOptions({ room }: { room: GameRoom }) {
  const { client, viewerId, pending, status } = useGameClient();
  const [open, setOpen] = useState(false);
  const [passwordMode, setPasswordMode] = useState("keep");
  const [error, setError] = useState("");
  const host = viewerId === room.hostId;
  return (
    <div className="room-options">
      <button
        className="secondary-button"
        onClick={() => {
          setOpen(!open);
          setError("");
        }}
      >
        <Settings2 size={15} />방 설정
      </button>
      {open && (
        <form
          key={`${room.name}:${room.maxPlayer}:${room.boardSize}:${room.hasPassword}`}
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            try {
              await client.configureRoom({
                name: String(data.get("name")),
                maxPlayers: Number(data.get("maxPlayers")),
                boardSize: Number(
                  data.get("boardSize") ?? room.boardSize ?? 15,
                ),
                ...(passwordMode === "keep"
                  ? {}
                  : {
                      password:
                        passwordMode === "remove"
                          ? ""
                          : String(data.get("password")),
                    }),
              });
              setOpen(false);
              setPasswordMode("keep");
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : "설정을 저장하지 못했어요.",
              );
            }
          }}
        >
          <fieldset disabled={!host || pending || status !== "connected"}>
            <label>
              방 이름
              <input
                name="name"
                defaultValue={room.name}
                maxLength={20}
                required
              />
            </label>
            <label>
              방 정원
              <input
                name="maxPlayers"
                type="number"
                min={2}
                max={16}
                defaultValue={room.maxPlayer}
                required
              />
            </label>
            {room.gameType === "gomoku" && (
              <label>
                오목판 크기
                <select name="boardSize" defaultValue={room.boardSize ?? 15}>
                  {[13, 15, 19].map((size) => (
                    <option key={size} value={size}>
                      {size} × {size}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              비밀번호
              <select
                value={passwordMode}
                onChange={(e) => setPasswordMode(e.target.value)}
              >
                <option value="keep">
                  {room.hasPassword ? "현재 비밀번호 유지" : "공개 방 유지"}
                </option>
                <option value="change">
                  {room.hasPassword ? "새 비밀번호 설정" : "비밀번호 설정"}
                </option>
                {room.hasPassword && (
                  <option value="remove">비밀번호 해제</option>
                )}
              </select>
            </label>
            {passwordMode === "change" && (
              <label>
                새 비밀번호
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={1}
                  maxLength={32}
                  required
                />
              </label>
            )}
            {host && (
              <button type="submit" className="primary-button">
                저장
              </button>
            )}
          </fieldset>
          {error && (
            <p className="pb-alert" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
