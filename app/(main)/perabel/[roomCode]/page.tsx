import { Translated } from "@/features/i18n/translated";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

async function RoomShortcut({ params }: { params: Promise<{ roomCode: string }> }) {
  const { roomCode } = await params;
  const code = roomCode.trim().toUpperCase();
  if (!/^(?:[1-9]\d{0,18}|[A-Z0-9]{6})$/.test(code)) notFound();
  return redirect(`/rooms/${encodeURIComponent(code)}`);
}

export default function RoomShortcutPage(props: { params: Promise<{ roomCode: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="pb-page" role="status">
          <Translated text="게임방으로 이동 중입니다." />
        </main>
      }
    >
      <RoomShortcut {...props} />
    </Suspense>
  );
}
