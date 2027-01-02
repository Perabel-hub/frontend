import { Translated } from "@/features/i18n/translated";
import { Suspense } from "react";
import { PerabelRoom } from "@/features/perabel/room/perabel-room";

// This game screen waits for client authentication and the game connection.
export const instant = false;

type Props = { params: Promise<{ roomCode: string }> };

async function ConnectedPage({ params }: Props) {
  const { roomCode } = await params;
  return <PerabelRoom roomCode={roomCode} game />;
}

export default function GamePage(props: Props) {
  return (
    <Suspense
      fallback={
        <main className="pb-page" role="status">
          <Translated text="게임방을 불러오는 중입니다." />
        </main>
      }
    >
      <ConnectedPage {...props} />
    </Suspense>
  );
}
