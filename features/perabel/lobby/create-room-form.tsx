"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { GameRoom, GameType } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { GAME_CATEGORIES } from '@/features/perabel/shared/game-catalog';
import { GamePreview } from '@/features/perabel/shared/game-preview';

export function CreateRoomForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (room: GameRoom) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { client, pending, status } = useGameClient();
  const [gameType, setGameType] = useState<GameType>("gomoku");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(() => {
    const names = ["느긋하게 한 판", "오늘도 즐거운 대국", "나무 그늘 아래", "차 한 잔과 보드게임", "함께 두는 한 수", "달빛 보드게임", "반가운 한 판", "여유로운 오후"];
    return names[Math.floor(Math.random() * names.length)];
  });
  const defaultName = useRef(true);
  const initialFocusDone = useRef(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    initialFocusDone.current = false;
    element?.showModal();
    element?.querySelector("h2")?.focus();
    initialFocusDone.current = true;
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    try {
      const room = await client.create({
        name,
        // Room capacity includes spectators; game seats are limited by the server.
        maxPlayers: 16,
        gameType,
        password,
      });
      if (room) onCreated(room);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "방을 만들지 못했습니다.",
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="pb-create-dialog"
      aria-labelledby="pb-create-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <form onSubmit={submit} className="pb-create-form">
        <h2 id="pb-create-title" tabIndex={-1}>새 게임방 만들기</h2>
        <label htmlFor="pb-room-name">제목</label>
        <input
          id="pb-room-name"
          name="name"
          value={name}
          onFocus={() => {
            if (initialFocusDone.current && defaultName.current) {
              defaultName.current = false;
              setName("");
            }
          }}
          onChange={(event) => { defaultName.current = false; setName(event.target.value); }}
          required
          maxLength={20}
          placeholder="함께 즐겨요"
          disabled={pending}
        />
        <label htmlFor="pb-room-password">비밀번호</label>
        <input
          id="pb-room-password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={32}
          placeholder="비워 두면 공개방"
          disabled={pending}
        />
        <fieldset className="pb-game-select" disabled={pending}>
          <legend>게임 선택</legend>
          {GAME_CATEGORIES.map(category => (
            <section className="pb-game-category" key={category.id} aria-label={category.label}>
              <h3>{category.label}</h3>
              <div className="pb-game-grid">
                {category.games.map(type => (
                  <label key={type} data-selected={gameType === type}>
                    <input type="radio" name="gameType" value={type}
                      checked={gameType === type} onChange={() => setGameType(type)} />
                    <GamePreview type={type} />
                  </label>
                ))}
              </div>
            </section>
          ))}
        </fieldset>
        {error && (
          <p className="pb-alert" role="alert">
            {error}
          </p>
        )}
        <div className="pb-form-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={pending}
            onClick={onClose}
          >
            취소
          </button>
          <button
            type="submit"
            className="primary-button"
            disabled={pending || status !== "connected" || !name.trim()}
          >
            {pending ? "만드는 중…" : "방 만들기"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
