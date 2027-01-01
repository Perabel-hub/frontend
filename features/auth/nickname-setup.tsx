"use client";
import { AuthPolicyNotice } from "@/features/legal/auth-policy-notice";
import { useTranslation } from "@/features/i18n/language-provider";
import { useRef, useState } from "react";
import { ProfilePhotoPicker } from "@/features/perabel/room/room-profile";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { saveAccountNickname } from "@/features/auth/account-profile";
import { LogoutButton } from "@/features/auth/logout-button";
import { GameDialog, WarningDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/auth/nickname-setup.css";

export function NicknameSetup() {
  const { ready, authenticated, userId, nickname, photo, setNickname } =
    useAuthSession();
  if (!ready || !authenticated || !userId || nickname?.trim()) return null;
  return <NicknameForm key={userId} userId={userId} initialPhoto={photo || ""} onSaved={setNickname} />;
}

function NicknameForm({
  userId,
  initialPhoto,
  onSaved,
}: {
  userId: string;
  initialPhoto: string;
  onSaved: (id: string, name: string, photo?: string) => boolean;
}) {
  const t = useTranslation();
  const [value, setValue] = useState("");
  const [photo, setPhoto] = useState(initialPhoto);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || reading || !value.trim()) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const result = await saveAccountNickname(value.trim(), photo !== initialPhoto ? photo : undefined);
      if (result.userId !== userId || !onSaved(result.userId, result.nickname, result.photo))
        throw new Error("계정이 변경됐어요. 다시 로그인해 주세요.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "닉네임을 저장하지 못했어요.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <GameDialog
      title={t("닉네임을 정해주세요")}
      dismissible={false}
      onClose={() => {}}
      className="nickname-setup"
    >
      <ProfilePhotoPicker
        viewerId={userId}
        profile={{ name: value, photo }}
        disabled={pending || reading}
        reading={reading}
        setReading={setReading}
        setError={setError}
        onChange={setPhoto}
      />
      <form onSubmit={(event) => void save(event)}>
        <label htmlFor="first-nickname">{t("닉네임")}</label>
        <input
          id="first-nickname"
          name="nickname"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t("1~16자로 입력해 주세요")}
          minLength={1}
          maxLength={16}
          autoComplete="nickname"
          autoFocus
          required
          disabled={pending}
        />
        {error && (
          <WarningDialog key={error} message={error} onClose={() => setError("")} />
        )}
        <AuthPolicyNotice />
        <div className="nickname-setup-actions dialog-actions">
          <LogoutButton />
          <button
            type="submit"
            className="primary-button"
            disabled={pending || reading || !value.trim()}
          >
            {pending ? t("저장 중…") : t("확인")}
          </button>
        </div>
      </form>
    </GameDialog>
  );
}
