"use client";

import Image from "next/image";
import { Google_Sans } from "next/font/google";
import { safeDestination } from "@/features/auth/redirect";
import styles from "@/features/auth/google-login-button.module.css";

const googleSans = Google_Sans({
  weight: "500",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
});

type GoogleLoginButtonProps = {
  next?: string;
  disabled?: boolean;
  pending?: boolean;
  onStart?: () => void;
};

// Branding: https://developers.google.com/identity/branding-guidelines
// Keep the existing authorization-code flow through our server route.
export function GoogleLoginButton({
  next,
  disabled = false,
  pending = false,
  onStart,
}: GoogleLoginButtonProps) {
  const unavailable = disabled || pending;

  return (
    <a
      className={`${styles.button} ${googleSans.className}`}
      /* Keep the destination until the browser runs the native click action. */
      href={disabled ? undefined : `/api/auth/google?next=${encodeURIComponent(safeDestination(next))}`}
      role="link"
      tabIndex={unavailable ? -1 : 0}
      aria-disabled={unavailable}
      aria-busy={pending}
      onClick={(event) => {
        if (unavailable) {
          event.preventDefault();
          return;
        }
        // Opening another tab must not leave this page in its pending state.
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
          onStart?.();
      }}
    >
      <span className={styles.state} aria-hidden="true" />
      <span className={styles.content}>
        <Image
          className={styles.logo}
          src="https://developers.google.com/static/identity/images/g-logo.png"
          alt=""
          width={20}
          height={20}
          unoptimized
          aria-hidden="true"
        />
        <span className={styles.label}>Google 계정으로 로그인</span>
      </span>
    </a>
  );
}
