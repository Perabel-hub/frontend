"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { GameRoom, GameType } from "../shared/types";
import { useGameClient } from "../shared/room-provider";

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
  const [boardSize, setBoardSize] = useState(15);
  const [name, setName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    try {
      const room = await client.create({
        name,
        maxPlayers,
        gameType,
        password,
        boardSize,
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
        <h2 id="pb-create-title">새 게임방 만들기</h2>
        <fieldset className="pb-game-select" disabled={pending}>
          <legend>게임 선택</legend>
          {(["gomoku", "poker"] as const).map((type) => (
            <label key={type} data-selected={gameType === type}>
              <input
                type="radio"
                name="gameType"
                value={type}
                checked={gameType === type}
                onChange={() => setGameType(type)}
              />
              <strong>{type === "gomoku" ? "오목" : "7홀덤"}</strong>
              <small>
                {type === "gomoku"
                  ? "다섯 돌을 연결하세요"
                  : "2~7인 · 카드 게임"}
              </small>
            </label>
          ))}
        </fieldset>
        <label htmlFor="pb-room-name">방 이름</label>
        <input
          id="pb-room-name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={20}
          placeholder="함께 즐겨요"
          disabled={pending}
        />
        <label htmlFor="pb-room-password">
          비밀번호 <small>선택</small>
        </label>
        <input
          id="pb-room-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={32}
          placeholder="비워두면 공개 방"
          disabled={pending}
        />
        {gameType === "gomoku" && (
          <>
            <label htmlFor="pb-board-size">오목판 크기</label>
            <select
              id="pb-board-size"
              value={boardSize}
              onChange={(e) => setBoardSize(Number(e.target.value))}
              disabled={pending}
            >
              {[13, 15, 19].map((size) => (
                <option key={size} value={size}>
                  {size} × {size}
                </option>
              ))}
            </select>
          </>
        )}
        <label htmlFor="pb-room-capacity">방 정원</label>
        <select
          id="pb-room-capacity"
          name="maxPlayers"
          value={maxPlayers}
          onChange={(event) => setMaxPlayers(Number(event.target.value))}
          disabled={pending}
        >
          {Array.from({ length: 15 }, (_, index) => index + 2).map((count) => (
            <option key={count} value={count}>
              {count}명
            </option>
          ))}
        </select>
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
            {pending ? "방 만드는 중…" : "방 만들고 입장"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
