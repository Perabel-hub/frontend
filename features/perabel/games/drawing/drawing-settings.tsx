"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Settings, X } from "lucide-react";
import { useGameClient } from "../../shared/room-provider";
import { defaultDrawingSettings, type GameRoom } from "../../shared/types";

export function DrawingSettingsDialog({ room }: { room: GameRoom }) {
  const titleId = useId();
  const { viewerId, status, pending, client } = useGameClient();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const settings = room.drawingSettings ?? defaultDrawingSettings;
  const editable =
    room.hostId === viewerId &&
    room.status === "watting" &&
    status === "connected";
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <>
      <button
        className="pb-settings-button"
        onClick={() => setOpen(true)}
        aria-label="그림 게임 설정"
      >
        <Settings size={17} />
        <span>설정</span>
      </button>
      <dialog
        ref={dialog}
        className="pb-settings-dialog"
        onCancel={() => setOpen(false)}
        aria-labelledby={titleId}
      >
        <header>
          <h2 id={titleId}>그림 게임 설정</h2>
          <button
            className="pb-icon-button"
            aria-label="설정 닫기"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </header>
        <form
          key={JSON.stringify(settings)}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!editable || pending) return;
            const data = new FormData(e.currentTarget);
            try {
              await client.configureDrawing({
                rounds: Number(data.get("rounds")),
                drawSeconds: Number(data.get("drawSeconds")),
                wordSeconds: Number(data.get("wordSeconds")),
              });
              setOpen(false);
            } catch {
              /* Shared error banner. */
            }
          }}
        >
          {(
            [
              ["rounds", "라운드 수", 1, 10, "라운드"],
              ["drawSeconds", "그리기 시간", 15, 180, "초"],
              ["wordSeconds", "제시어 입력 시간", 5, 60, "초"],
            ] as const
          ).map(([key, label, min, max, unit]) => (
            <label key={key}>
              {label}
              <div>
                {editable ? (
                  <input
                    name={key}
                    type="number"
                    min={min}
                    max={max}
                    required
                    defaultValue={settings[key]}
                    disabled={pending}
                  />
                ) : (
                  <strong>{settings[key]}</strong>
                )}
                <span>{unit}</span>
              </div>
            </label>
          ))}
          <p>
            한 라운드에 모든 참가자가 한 번씩 그립니다. 제시어는 매 차례
            출제자가 직접 입력하며, 시간이 지나면 그 차례를 건너뜁니다.
          </p>
          {editable ? (
            <>
              <p>설정을 변경하면 모두의 준비가 초기화됩니다.</p>
              <button className="primary-button" disabled={pending}>
                설정 저장
              </button>
            </>
          ) : (
            <p>방장이 대기방에서 변경할 수 있습니다.</p>
          )}
        </form>
      </dialog>
    </>
  );
}
