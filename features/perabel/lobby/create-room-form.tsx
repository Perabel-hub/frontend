"use client";

import { GameCategories } from "@/features/perabel/shared/game-categories";
import { useTranslation } from "@/features/i18n/language-provider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DoorOpen } from "lucide-react";
import { minPlayers, type GameRoom, type GameType } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { GamePreview } from '@/features/perabel/shared/game-preview';
import { dialogPhoto } from "@/features/perabel/shared/game-dialog";

export function CreateRoomForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (room: GameRoom) => void;
}) {
  const t = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const { client, pending, status } = useGameClient();
  const [gameType, setGameType] = useState<GameType>("gomoku");
  const [capacity, setCapacity] = useState(16);
  const [password, setPassword] = useState("");
  const [suggestion] = useState(() => {
    const names = ["느긋하게 한 판", "오늘도 즐거운 대국", "나무 그늘 아래", "차 한 잔과 보드게임", "함께 두는 한 수", "달빛 보드게임", "반가운 한 판", "여유로운 오후"];
    return names[Math.floor(Math.random() * names.length)];
  });
  const [customName, setCustomName] = useState<string>();
  const name = customName ?? t(suggestion);
  const initialFocusDone = useRef(true);
  useEffect(() => {
    const element = dialog.current;
    initialFocusDone.current = false;
    element?.showModal();
    element?.querySelector("h2")?.focus();
    initialFocusDone.current = true;
    return () => element?.close();
  }, []);

  function chooseGame(type: GameType) {
    setGameType(type);
    setCapacity(value => Math.max(value, minPlayers(type)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    try {
      const room = await client.create({
        name,
        // Room capacity includes spectators; game seats are limited by the server.
        maxPlayers: capacity,
        gameType,
        password,
      });
      if (room) onCreated(room);
    } catch { /* GameProvider displays command errors. */ }
  }

  return (
    <dialog
      ref={dialog}
      className="game-dialog pb-create-dialog"
      aria-labelledby="pb-create-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <form onSubmit={submit} className="pb-create-form game-dialog-sheet">
        <div className="game-dialog-heading" data-dismissible={false} data-icon data-photo={gameType} style={dialogPhoto(gameType)}>
          <span className="game-dialog-icon" aria-hidden="true"><DoorOpen /></span>
          <h2 id="pb-create-title" tabIndex={-1}>{t("새 게임방 만들기")}</h2>
        </div>
        <div className="game-dialog-body">
        <label htmlFor="pb-room-name">{t("제목")}</label>
        <input
          id="pb-room-name"
          name="name"
          value={name}
          onFocus={() => {
            if (initialFocusDone.current && customName === undefined) {
              setCustomName("");
            }
          }}
          onChange={(event) => setCustomName(event.target.value)}
          required
          maxLength={20}
          placeholder={t("함께 즐겨요")}
          disabled={pending}
        />
        <label htmlFor="pb-room-password">{t("비밀번호")}</label>
        <input
          id="pb-room-password"
          name="password"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={32}
          placeholder={t("비워 두면 공개방")}
          disabled={pending}
        />
        <label htmlFor="pb-room-capacity">{t("방 정원")} <output htmlFor="pb-room-capacity">{capacity}</output></label>
        <input id="pb-room-capacity" type="range" min={minPlayers(gameType)} max={16} step={1} value={capacity}
          disabled={pending} onChange={(e) => setCapacity(Number(e.target.value))} />
        <fieldset className="pb-game-select" disabled={pending}>
          <legend>{t("게임 선택")}</legend>
          <GameCategories selected={gameType} onBrowse={chooseGame}>
            {games => (
              <div className="pb-game-grid">
                {games.map(type => (
                  <label key={type} data-selected={gameType === type}>
                    <input type="radio" name="gameType" value={type}
                      checked={gameType === type} onChange={() => chooseGame(type)} />
                    <GamePreview type={type} />
                  </label>
                ))}
              </div>
            )}
          </GameCategories>
        </fieldset>
        <div className="pb-form-actions dialog-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={pending}
            onClick={onClose}
          >{t("취소")}
          </button>
          <button
            type="submit"
            className="primary-button"
            disabled={pending || status !== "connected" || !name.trim()}
          >
            {pending ? t("만드는 중…") : t("방 만들기")}
          </button>
        </div>
        </div>
      </form>
    </dialog>
  );
}
