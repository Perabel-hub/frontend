"use client";
import { useLanguage, useTranslation } from "@/features/i18n/language-provider";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import { Camera, ChevronDown, Globe, UserRound } from "lucide-react";
import Link from "next/link";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { LogoutButton } from "@/features/auth/logout-button";
import { saveAccountNickname } from "@/features/auth/account-profile";
import type { MemberProfile } from "@/features/perabel/shared/types";
import { GameDialog, WarningDialog } from "@/features/perabel/shared/game-dialog";
export type RoomProfile = MemberProfile & { bio?: string };
export const RoomIdentity = createContext<{
  viewerId: string;
  profile: RoomProfile;
  profiles?: Record<string, MemberProfile>;
}>({ viewerId: "", profile: { name: "나", photo: "" } });
const fallback = { name: "나", photo: "" };
export function useRoomProfile() {
  const { userId, nickname, photo, bio, setNickname } = useAuthSession();
  const t = useTranslation();
  const profile = {
    name: nickname || t(fallback.name),
    photo: photo || "",
    bio: bio ?? "",
  };
  return {
    profile,
    save: async (value: RoomProfile) => {
      if (!userId) throw new Error("다시 로그인해 주세요.");
      const changed = value.photo !== profile.photo;
      const image = changed ? value.photo : undefined;
      const saved = await saveAccountNickname(
        value.name,
        image,
        value.bio !== profile.bio ? value.bio : undefined,
      );
      if (!setNickname(saved.userId, saved.nickname, saved.photo, saved.bio))
        throw new Error("로그인 계정이 변경되었어요. 다시 확인해 주세요.");
    },
  };
}
export async function compactProfilePhoto(photo: string): Promise<string> {
  if (!photo) return "";
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const side = Math.min(image.width, image.height);
      canvas.width = canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) return reject(new Error("이미지를 처리하지 못했어요."));
      context.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        256,
        256,
      );
      for (const quality of [0.85, 0.7, 0.5, 0.35]) {
        const result = canvas.toDataURL("image/webp", quality);
        if (result.length <= 80000) return resolve(result);
      }
      reject(new Error("사진 크기를 줄여 다시 선택해 주세요."));
    };
    image.onerror = () => reject(new Error("이미지를 열지 못했어요."));
    image.src = photo;
  });
}
export function RoomAvatar({
  id,
  number = 0,
  person,
}: {
  id: string;
  number?: number;
  person?: RoomProfile;
}) {
  const t = useTranslation();
  const { viewerId, profile, profiles } = useContext(RoomIdentity);
  const shown = person ?? (id === viewerId ? profile : profiles?.[id]);
  if (shown?.photo)
    return (
      <span
        className="lounge-avatar"
        style={{ backgroundImage: `url("${shown.photo}")` }}
        role="img"
        aria-label={`${shown.name} ${t("프로필 사진")}`}
      />
    );
  return (
    <span
      className={`lounge-avatar lounge-avatar-${number % 4}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" fill="none">
        <path
          d="M19 35 17 14 34 25M47 25 64 14 62 36"
          fill="white"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M64 43c0 16-10 25-24 25S16 59 16 43c0-15 10-23 24-23s24 8 24 23Z"
          fill="white"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <ellipse cx="29" cy="43" rx="3" ry="4" fill="currentColor" />
        <ellipse cx="51" cy="43" rx="3" ry="4" fill="currentColor" />
        <path
          d="m37 50 3 3 3-3M40 53v4m-7-2c2 4 5 4 7 2 2 2 5 2 7-2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="23" cy="51" r="4" fill="#ffb5c9" />
        <circle cx="57" cy="51" r="4" fill="#ffb5c9" />
        <path
          d="M26 25c3-12 25-12 28 0M16 37h-4v15h6m46-15h4v15h-6"
          stroke="#8b6cf2"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
export function ProfilePhotoPicker({
  viewerId, profile, disabled, reading, setReading, setError, onChange,
}: {
  viewerId: string;
  profile: RoomProfile;
  disabled: boolean;
  reading: boolean;
  setReading: (value: boolean) => void;
  setError: (message: string) => void;
  onChange: (photo: string) => void;
}) {
  const t = useTranslation();
  const fileInput = useRef<HTMLInputElement>(null);
  async function selectPhoto(file?: File) {
    if (!file) return;
    if (
      file.size > 5 * 1024 * 1024 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      setError("5MB 이하의 PNG, JPG, WebP 사진을 선택해 주세요.");
      return;
    }
    setReading(true);
    const url = URL.createObjectURL(file);
    try {
      const photo = await compactProfilePhoto(url);
      onChange(photo);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "사진을 열지 못했어요.",
      );
    } finally {
      URL.revokeObjectURL(url);
      setReading(false);
    }
  }
  return (
    <div className="profile-editor-photo">
      <button
        type="button"
        className="profile-editor-avatar"
        aria-label={t("프로필 사진 변경")}
        aria-busy={reading}
        disabled={disabled}
        onClick={() => fileInput.current?.click()}
      >
        <RoomAvatar id={viewerId} person={profile} />
        <span>
          <Camera size={16} aria-hidden="true" />
        </span>
      </button>
      <input
        hidden
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled}
        onChange={(e) => {
          void selectPhoto(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {profile.photo && (
        <button
          type="button"
          className="profile-editor-remove"
          disabled={disabled}
          onClick={() => onChange("")}
        >{t("기본 사진")}
        </button>
      )}
    </div>
  );
}
export function RoomProfileMenu({
  profile,
  save,
  viewerId,
}: {
  profile: RoomProfile;
  save: (value: RoomProfile) => Promise<void>;
  viewerId: string;
}) {
  const t = useTranslation();
  const { isAdmin } = useAuthSession();
  const [draft, setDraft] = useState<RoomProfile | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const submitting = useRef(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) menu.current?.removeAttribute("open");
    };
    const escape = (event: KeyboardEvent) => {
      // The list of languages closes first.
      if (event.key !== "Escape" || languageOpen) return;
      menu.current?.removeAttribute("open");
      menu.current?.querySelector("summary")?.focus();
    };
    addEventListener("pointerdown", outside, true);
    addEventListener("keydown", escape, true);
    return () => {
      removeEventListener("pointerdown", outside, true);
      removeEventListener("keydown", escape, true);
    };
  }, [open, languageOpen]);
  const dirty =
    draft &&
    (draft.name.trim() !== profile.name ||
      draft.photo !== profile.photo ||
      (draft.bio ?? "").trim() !== (profile.bio ?? ""));

  function reset(value: RoomProfile | null) {
    setDraft(value);
    setError("");
  }
  function closeMenu() {
    menu.current?.removeAttribute("open");
  }

  return (
    <>
      <div className="lounge-profile">
        <button type="button" className="profile-shortcut" aria-label={t("내정보")}
          onClick={() => { closeMenu(); reset(profile); }}>
          <RoomAvatar id={viewerId} />
        </button>
        <details ref={menu} onToggle={(e) => { setOpen(e.currentTarget.open); if (!e.currentTarget.open) setLanguageOpen(false); }}>
          <summary aria-label={t("프로필 메뉴")}>
            <strong>{profile.name}</strong>
            <ChevronDown size={18} />
          </summary>
          <div className="lounge-profile-menu">
            <button
              onClick={() => {
                closeMenu();
                reset(profile);
              }}
            >
              <UserRound size={19} />{t("내정보")}
            </button>
            <LanguageMenu open={languageOpen} setOpen={setLanguageOpen} onSelected={() => {
              closeMenu();
              menu.current?.querySelector("summary")?.focus();
            }} />
            <LogoutButton />
            {isAdmin && (
              <Link href="/admin" className="lounge-admin-link" onClick={closeMenu}>{t("관리자 페이지")}
              </Link>
            )}
          </div>
        </details>
      </div>
      {draft && (
        <GameDialog
          icon={<UserRound />}
          title={t("내정보")}
          onClose={() => {
            if (!saving && !reading) reset(null);
          }}
          className="profile-editor"
          showCloseButton={false}
        >
          <form
            className="lounge-profile-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (reading || submitting.current || !dirty) return;
              const name = draft.name.trim();
              if (!name || name.length > 16) {
                setError("닉네임은 1~16자로 입력해 주세요.");
                return;
              }
              submitting.current = true;
              setSaving(true);
              setError("");
              try {
                await save({
                  name,
                  photo: draft.photo,
                  bio: (draft.bio ?? "").trim(),
                });
                reset(null);
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "프로필을 저장하지 못했어요.",
                );
              } finally {
                submitting.current = false;
                setSaving(false);
              }
            }}
          >
            <ProfilePhotoPicker
              viewerId={viewerId}
              profile={draft}
              disabled={reading || saving}
              reading={reading}
              setReading={setReading}
              setError={setError}
              onChange={(photo) => setDraft((current) => current && { ...current, photo })}
            />
            <div className="profile-editor-fields">
              <label>{t("닉네임")}
                <input
                  name="name"
                  value={draft.name}
                  maxLength={16}
                  required
                  disabled={reading || saving}
                  onChange={(e) => reset({ ...draft, name: e.target.value })}
                />
              </label>
              <label>{t("한 줄 소개")}
                <input
                  name="bio"
                  value={draft.bio ?? ""}
                  placeholder={t("한 줄 소개를 입력하세요")}
                  maxLength={60}
                  disabled={reading || saving}
                  onChange={(e) => reset({ ...draft, bio: e.target.value })}
                />
              </label>
            </div>
            {error && <WarningDialog key={error} message={error} onClose={() => setError("")} />}
              <div className="dialog-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={!dirty || reading || saving}
                  onClick={() => reset(profile)}
                >{t("취소")}
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={!dirty || reading || saving || !draft.name.trim()}
                >
                  {saving ? t("저장 중…") : t("저장")}
                </button>
              </div>
          </form>
        </GameDialog>
      )}
    </>
  );
}

export function LanguageMenu({ open, setOpen, onSelected }: {
  open: boolean;
  setOpen: (value: boolean) => void;
  onSelected: () => void;
}) {
  const t = useTranslation();
  const { locale, setLocale } = useLanguage();
  const openedByHover = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="profile-language"
      // The list stays open when the mouse leaves: the way to an option can cross other menu rows.
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse" || open) return;
        openedByHover.current = true;
        setOpen(true);
      }}
      // Safari reports no target when a clicked button does not take focus.
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } }}>
      <button type="button" ref={trigger} aria-expanded={open} onClick={() => {
        // The first click after hovering keeps the list that hovering just opened.
        setOpen(openedByHover.current || !open);
        openedByHover.current = false;
      }}>
        <Globe size={19} aria-hidden="true" />{t("언어")}
      </button>
      {open && (
        <div className="profile-language-options" aria-label={t("언어 설정")}>
          {([["ko", "한국어"], ["en", "English"], ["ja", "日本語"]] as const).map(([code, name]) => (
            <button type="button" key={code} lang={code} aria-pressed={locale === code} onClick={() => {
              setLocale(code);
              setOpen(false);
              onSelected();
            }}>{name}</button>
          ))}
        </div>
      )}
    </div>
  );
}
