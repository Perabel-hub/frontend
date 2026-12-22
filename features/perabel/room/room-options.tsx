"use client";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { Settings2 } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { TurnTimeSlider } from "@/features/perabel/room/turn-time-slider";
import type { GameRoom } from "@/features/perabel/shared/types";

export function RoomOptions({
  room,
  open: controlledOpen,
  onOpenChange,
  label = "방 설정",
  mode = "room",
  hideTrigger = false,
  inline = false,
}: {
  room: GameRoom;
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  label?: string;
  mode?: "room" | "game";
  hideTrigger?: boolean;
  inline?: boolean;
}) {
  const { client, viewerId, pending, status } = useGameClient();
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen,
    setOpen = onOpenChange ?? setLocalOpen;
  const host = viewerId === room.hostId,
    gomoku = room.gameType === "gomoku";
  const fields = <>
          {room.status !== "watting" && <p role="status">게임 중에는 설정을 확인할 수 있어요. 변경하려면 대기실로 돌아가 주세요.</p>}
          <form
            aria-label={mode === "room" ? "방 설정" : "게임 설정"}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              try {
                await client.configureRoom(
                  mode === "room"
                    ? {
                        name: String(data.get("name")).trim(),
                        maxPlayers: Number(data.get("maxPlayers")),
                        password: String(data.get("password") ?? ""),
                      }
                    : room.gameType === 'go' ? {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        boardSize: Number(data.get('boardSize')),
                        goHandicap: Number(data.get('goHandicap')),
                        goKomi: Number(data.get('goKomi')),
                        goTurnSeconds: Number(data.get('goTurnSeconds')),
                      } : {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        gomokuTurnSeconds: Number(
                          data.get("gomokuTurnSeconds"),
                        ),
                        gomokuAllowUndo: data.get("gomokuAllowUndo") === "on",
                        gomokuForbidDoubleThree: data.get("gomokuForbidDoubleThree") === "on",
                        boardSize: Number(data.get("boardSize")),
                      },
                );
                if (inline) {
                  const password = form.elements.namedItem("password") as HTMLInputElement | null;
                  if (password) password.value = "";
                }
                setOpen(false);
              } catch { /* GameProvider displays command errors. */ }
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
                <div className="gomoku-settings-fields">
                  <div className="gomoku-time-card">
                    <TurnTimeSlider defaultValue={room.gomokuTurnSeconds ?? 60} />
                  </div>
                  <label className="gomoku-setting-size">
                    오목판 크기
                    <select name="boardSize" defaultValue={room.boardSize ?? 15}>
                      {[9, 13, 15, 19].map((size) => <option key={size} value={size}>{size} × {size}</option>)}
                    </select>
                  </label>
                  <div className="gomoku-switch-group">
                    <label className="gomoku-setting-switch">
                      <span>3·3 금수</span>
                      <input type="checkbox" role="switch" name="gomokuForbidDoubleThree" defaultChecked={room.gomokuForbidDoubleThree ?? true} />
                    </label>
                    <label className="gomoku-setting-switch">
                      <span>무르기 허용</span>
                      <input type="checkbox" role="switch" name="gomokuAllowUndo" defaultChecked={room.gomokuAllowUndo ?? false} />
                    </label>
                  </div>
                </div>
              ) : room.gameType === 'go' ? (
                <><label>바둑판 크기<select name="boardSize" defaultValue={room.boardSize === 15 ? 19 : room.boardSize ?? 19}>
                  {[9,13,19].map(size=><option key={size} value={size}>{size} × {size}</option>)}
                </select></label>
                <label>접바둑<select name="goHandicap" defaultValue={room.goHandicap ?? 0}>{[0,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{n ? `${n}점` : '없음'}</option>)}</select></label>
                <label>덤 (집)<input name="goKomi" type="number" min={0} max={15} step={0.5} defaultValue={room.goKomi ?? 6.5} required /></label>
                <label>한 수 제한 시간<select name="goTurnSeconds" defaultValue={room.goTurnSeconds ?? 0}>{[0,15,30,60,90,120,150,180].map(n => <option key={n} value={n}>{n ? `${n}초` : '무제한'}</option>)}</select></label></>
              ) : (
                <div className="board-rule-note"><p>{gameDetails(room.gameType).rules}</p><p>대국 인원 2명 · 착수 시간 제한 없음</p></div>
              )}
              {host && (mode === "room" || gomoku || room.gameType === 'go') && (
                <button type="submit" className="primary-button">
                  저장
                </button>
              )}
            </fieldset>
          </form>
  </>;
  return (
    <div className={`room-options${inline ? " lounge-inline-options" : ""}`}>
      {inline ? fields : <>
        {!hideTrigger && <button type="button" className="secondary-button" onClick={() => setOpen(!open)}><Settings2 size={20} />{label}</button>}
        {open && <GameDialog title={mode === "room" ? "방 설정" : `${gameDetails(room.gameType).label} 설정`} onClose={() => setOpen(false)} className="lounge-dialog">{fields}</GameDialog>}
      </>}
    </div>
  );
}
