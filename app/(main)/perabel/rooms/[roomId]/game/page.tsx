import { PerabelRoom } from "@/features/perabel/perabel-room";

export default async function GamePage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <PerabelRoom roomId={roomId} game />;
}
