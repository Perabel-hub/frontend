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
            mode === "room" ? "방 설정" : `${gameDetails(room.gameType).label} 설정`
          }
          onClose={() => setOpen(false)}
          className="lounge-dialog"
        >
          {room.status !== "watting" && <p role="status">게임 중에는 설정을 확인할 수 있어요. 변경하려면 대기실로 돌아가 주세요.</p>}
          <form
            aria-label={mode === "room" ? "방 설정" : "게임 설정"}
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
                    : room.gameType === 'go' ? {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        boardSize: Number(data.get('boardSize')),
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
                    오목판 크기
                    <select name="boardSize" defaultValue={room.boardSize ?? 15}>
                      {[9, 13, 15, 19].map((size) => <option key={size} value={size}>{size} × {size}</option>)}
                    </select>
                  </label>
                  <label className="room-option-check">
                    <input type="checkbox" name="gomokuForbidDoubleThree" defaultChecked={room.gomokuForbidDoubleThree ?? true} />
                    3·3 금수
                  </label>
                  <p>흑돌과 백돌 모두 열린 3을 동시에 두 개 이상 만드는 자리에 둘 수 없습니다.</p>
                  <TurnTimeSlider defaultValue={room.gomokuTurnSeconds ?? 60} />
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
              ) : room.gameType === 'go' ? (
                <><label>바둑판 크기<select name="boardSize" defaultValue={room.boardSize === 15 ? 19 : room.boardSize ?? 19}>
                  {[9,13,19].map(size=><option key={size} value={size}>{size} × {size}</option>)}
                </select></label><p>{gameDetails('go').rules}</p><p>착수 시간 제한 없음</p></>
              ) : room.gameType !== 'poker' ? (
                <div className="board-rule-note"><p>{gameDetails(room.gameType).rules}</p><p>대국 인원 2명 · 착수 시간 제한 없음</p></div>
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
              {host && (mode === "room" || gomoku || room.gameType === 'go') && (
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
