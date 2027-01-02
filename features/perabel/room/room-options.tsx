"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { useId, useRef, useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { Settings2 } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { TurnTimeSlider } from "@/features/perabel/room/turn-time-slider";
import { GameOptionFields } from "@/features/perabel/room/game-option-fields";
import { readOptionForm } from "@/features/perabel/shared/game-options";
import { maxPlayers, minPlayers, type GameRoom } from "@/features/perabel/shared/types";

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
  const t = useTranslation();
  const { client, viewerId, pending, status } = useGameClient();
  const [localOpen, setLocalOpen] = useState(false);
  const [password, setPassword] = useState<string>();
  const [revealing, setRevealing] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [capacity, setCapacity] = useState<number>();
  const capacityId = useId();
  const revealVersion = useRef(0);
  const open = controlledOpen ?? localOpen,
    setDialogOpen = onOpenChange ?? setLocalOpen;
  function setOpen(value: boolean) {
    revealVersion.current += 1;
    setRevealing(false);
    setPassword(undefined);
    setPasswordError("");
    setCapacity(undefined);
    setDialogOpen(value);
  }
  async function revealPassword() {
    const version = ++revealVersion.current;
    setRevealing(true);
    setPasswordError("");
    try {
      const saved = await client.revealRoomPassword();
      if (version === revealVersion.current) setPassword(saved);
    } catch {
      if (version === revealVersion.current) setPasswordError(t("방 비밀번호를 확인하지 못했어요."));
    } finally {
      if (version === revealVersion.current) setRevealing(false);
    }
  }
  const host = viewerId === room.hostId,
    type = room.gameType ?? "gomoku",
    table = maxPlayers(type) > 2,
    gomoku = type === "gomoku";
  const fields = <>
          {room.status !== "watting" && <p role="status">{t("게임 중에는 설정을 확인할 수 있어요. 변경하려면 대기실로 돌아가 주세요.")}</p>}
          <form
            aria-label={mode === "room" ? t("방 설정") : t("게임 설정")}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!host || pending || revealing || status !== "connected" || room.status !== "watting") return;
              const data = new FormData(e.currentTarget);
              try {
                await client.configureRoom(
                  mode === "room"
                    ? {
                        name: String(data.get("name")).trim(),
                        maxPlayers: Number(data.get("maxPlayers")),
                        ...(!room.hasPassword || password !== undefined ? { password: String(data.get("password") ?? "") } : {}),
                      }
                    : table ? {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        gameOptions: { ...readOptionForm(type, data), turnSeconds: Number(data.get("turnSeconds")) },
                      } : type === 'go' ? {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        gameOptions: readOptionForm(type, data),
                        boardSize: Number(data.get('boardSize')),
                        goHandicap: Number(data.get('goHandicap')),
                        goKomi: Number(data.get('goKomi')),
                        goTurnSeconds: Number(data.get('goTurnSeconds')),
                      } : gomoku ? {
                        name: room.name,
                        maxPlayers: room.maxPlayer,
                        gameOptions: readOptionForm(type, data),
                        gomokuTurnSeconds: Number(
                          data.get("gomokuTurnSeconds"),
                        ),
                        gomokuAllowUndo: data.get("gomokuAllowUndo") === "on",
                        gomokuForbidDoubleThree: data.get("gomokuForbidDoubleThree") === "on",
                        boardSize: Number(data.get("boardSize")),
                      } : {name: room.name, maxPlayers: room.maxPlayer, gameOptions: readOptionForm(type, data), boardTurnSeconds: Number(data.get("boardTurnSeconds"))},
                );
                setOpen(false);
              } catch { /* GameProvider displays command errors. */ }
            }}
          >
            <fieldset
              data-readonly={!host}
              disabled={
                !host ||
                pending ||
                status !== "connected" ||
                room.status !== "watting"
              }
            >
              {mode === "room" ? (
                <>
                  <label>{t("방 이름")}
                    <input
                      name="name"
                      defaultValue={room.name}
                      maxLength={20}
                      required
                    />
                  </label>
                  <label htmlFor={capacityId}>{t("방 정원")} <output htmlFor={capacityId}>{capacity ?? room.maxPlayer}</output>
                    <input id={capacityId} name="maxPlayers" type="range" min={minPlayers(type)} max={16} step={1}
                      value={capacity ?? room.maxPlayer} onChange={(e) => setCapacity(Number(e.target.value))} />
                  </label>
                  <label>{t("비밀번호")}{" "}
                    <small>
                      {room.hasPassword
                        ? t("비밀번호가 있는 방")
                        : t("잠금이 없는 방")}
                    </small>
                    <input
                      name="password"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={password ?? ""}
                      onChange={(e) => setPassword(e.target.value)}
                      maxLength={32}
                      placeholder={t("비워 두면 잠금이 없는 방")}
                    />
                  </label>
                  {host && room.hasPassword && (
                    <div className="room-password-actions">
                      <button type="button" className="secondary-button" disabled={revealing} onClick={() => void revealPassword()}>{t("저장된 비밀번호 보기")}</button>
                      <button type="button" className="secondary-button" disabled={revealing} onClick={() => setPassword("")}>{t("잠금 해제")}</button>
                    </div>
                  )}
                  {passwordError && <p role="alert">{passwordError}</p>}
                  {room.hasPassword && password === "" && <p>{t("저장하면 방 잠금이 해제됩니다.")}</p>}
                </>
              ) : table ? (
                <div className="gomoku-time-card"><TurnTimeSlider name="turnSeconds" defaultValue={Number(room.gameOptions?.turnSeconds ?? 60)} /></div>
              ) : gomoku ? (
                <div className="gomoku-settings-fields">
                  <div className="gomoku-time-card">
                    <TurnTimeSlider defaultValue={room.gomokuTurnSeconds ?? 60} />
                  </div>
                  <label className="gomoku-setting-size">{t("오목판 크기")}
                    <select name="boardSize" defaultValue={room.boardSize ?? 15}>
                      {[9, 13, 15, 19].map((size) => <option key={size} value={size}>{size} × {size}</option>)}
                    </select>
                  </label>
                  <div className="gomoku-switch-group">
                    <label className="gomoku-setting-switch">
                      <span>{t("3·3 금수")}</span>
                      <input type="checkbox" role="switch" name="gomokuForbidDoubleThree" defaultChecked={room.gomokuForbidDoubleThree ?? true} />
                    </label>
                    <label className="gomoku-setting-switch">
                      <span>{t("3·4 연결 표시")}<small>{t("연습용이에요. 이어진 돌 3개나 4개를 모두에게 표시해요.")}</small></span>
                      <input type="checkbox" role="switch" name="option-rows" defaultChecked={room.gameOptions?.rows === true} />
                    </label>
                    <label className="gomoku-setting-switch">
                      <span>{t("무르기 허용")}</span>
                      <input type="checkbox" role="switch" name="gomokuAllowUndo" defaultChecked={room.gomokuAllowUndo ?? false} />
                    </label>
                  </div>
                </div>
              ) : type === 'go' ? (
                <><div className="gomoku-time-card"><TurnTimeSlider name="goTurnSeconds" defaultValue={room.goTurnSeconds ?? 0} /></div><label>{t("바둑판 크기")}<select name="boardSize" defaultValue={room.boardSize === 15 ? 19 : room.boardSize ?? 19}>
                  {[9,13,19].map(size=><option key={size} value={size}>{size} × {size}</option>)}
                </select></label>
                <label>{t("접바둑")}<select name="goHandicap" defaultValue={room.goHandicap ?? 0}>{[0,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{t(n ? `${n}점 (접바둑)` : "없음")}</option>)}</select></label>
                <label>{t("덤 (집)")}<input name="goKomi" type="number" min={0} max={15} step={0.5} defaultValue={room.goKomi ?? 6.5} required /></label>
</>
              ) : (
                <div className="gomoku-time-card"><TurnTimeSlider name="boardTurnSeconds" defaultValue={room.boardTurnSeconds ?? 60} /></div>
              )}
              {mode === "game" && <GameOptionFields type={type} options={room.gameOptions} />}
              {host && (
                <div className="dialog-actions"><button type="submit" className="primary-button" disabled={revealing}>{t("저장")}</button></div>
              )}
            </fieldset>
          </form>
  </>;
  return (
    <div className={`room-options${inline ? " lounge-inline-options" : ""}`}>
      {inline ? fields : <>
        {!hideTrigger && <button type="button" className="secondary-button" onClick={() => setOpen(!open)}><Settings2 size={20} />{t(label)}</button>}
        {open && <GameDialog icon={<Settings2 />} photo={mode === "game" ? type : undefined} title={mode === "room" ? t("방 설정") : `${t(gameDetails(room.gameType).label)} ${t("설정")}`} onClose={() => setOpen(false)} className="lounge-dialog">{fields}</GameDialog>}
      </>}
    </div>
  );
}
