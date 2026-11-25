"use client";
import { useState } from "react";
import { GameDialog } from "../shared/game-dialog";
import { Settings2 } from "lucide-react";
import { useGameClient } from "../shared/room-provider";
import type { GameRoom } from "../shared/types";

export function RoomOptions({
  room,
  open: controlledOpen,
  onOpenChange,
  label = "방 설정",
  mode = "room",
  hideTrigger = false,
}: {
  room: GameRoom;
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  label?: string;
  mode?: "room" | "game";
  hideTrigger?: boolean;
}) {
  const { client, viewerId, pending, status } = useGameClient();
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen,
    setOpen = onOpenChange ?? setLocalOpen;
  const [error, setError] = useState("");
  const host = viewerId === room.hostId,
    gomoku = room.gameType === "gomoku";
  return (
    <div className="room-options">
      {!hideTrigger && (
        <button
          className="secondary-button"
          onClick={() => {
            setOpen(!open);
            setError("");
          }}
        >
          <Settings2 size={20} />
          {label}
        </button>
      )}
      {open && (
        <GameDialog
          title={
            mode === "room" ? "방 설정" : gomoku ? "오목 설정" : "홀덤 설정"
          }
          onClose={() => setOpen(false)}
          className="lounge-dialog"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              try {
                await client.configureRoom(
                  mode === "room"
                    ? {
                        name: String(data.get("name")).trim(),
                        maxPlayers: Number(data.get("maxPlayers")),
                        password: String(data.get("password") ?? ""),
                      }
                    : {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        gomokuTurnSeconds: Number(
                          data.get("gomokuTurnSeconds"),
                        ),
                        gomokuAllowUndo: data.get("gomokuAllowUndo") === "on",
                      },
                );
                setOpen(false);
                setError("");
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "설정을 저장하지 못했어요.",
                );
              }
            }}
          >
            <fieldset
              disabled={
                !host ||
                pending ||
                status !== "connected" ||
                room.status !== "watting"
              }
            >
              {mode === "room" ? (
                <>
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
                  <label>
                    비밀번호{" "}
                    <small>
                      {room.hasPassword
                        ? "비밀번호가 있는 방"
                        : "잠금이 없는 방"}
                    </small>
                    <input
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      maxLength={32}
                      placeholder="비워 두면 잠금이 없는 방"
                    />
                  </label>
                  <p>
                    입력하면 비밀번호가 있는 방으로 저장됩니다. 비워 두고
                    저장하면 기존 잠금도 해제됩니다.
                  </p>
                </>
              ) : gomoku ? (
                <>
                  <label>
                    한 수 제한 시간
                    <select
                      name="gomokuTurnSeconds"
                      defaultValue={room.gomokuTurnSeconds ?? 60}
                    >
                      {[15, 30, 60, 90, 120, 180, 300].map((seconds) => (
                        <option key={seconds} value={seconds}>
                          {seconds < 60
                            ? `${seconds}초`
                            : seconds % 60 === 0
                              ? `${seconds / 60}분`
                              : `${Math.floor(seconds / 60)}분 ${seconds % 60}초`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="room-option-check">
                    <input
                      type="checkbox"
                      name="gomokuAllowUndo"
                      defaultChecked={room.gomokuAllowUndo ?? false}
                    />
                    무르기 허용
                  </label>
                  <p>
                    상대가 수락하면 요청자의 마지막 수까지 되돌립니다. 요청
                    중에도 착수 시간은 흐릅니다.
                  </p>
                </>
              ) : (
                <dl className="arena-settings">
                  <div>
                    <dt>시작 골드</dt>
                    <dd>1,000 G</dd>
                  </div>
                  <div>
                    <dt>라운드</dt>
                    <dd>10</dd>
                  </div>
                  <div>
                    <dt>참가 인원</dt>
                    <dd>2~7명</dd>
                  </div>
                  <div>
                    <dt>베팅</dt>
                    <dd>자유 금액 · 올인 · 사이드 팟</dd>
                  </div>
                </dl>
              )}
              {host && (mode === "room" || gomoku) && (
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
        </GameDialog>
      )}
    </div>
  );
}
