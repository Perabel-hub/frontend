import { redirect } from "next/navigation";
import { Suspense } from "react";
async function Legacy({ params }: { params: Promise<{ roomCode: string }> }) {
  const { roomCode } = await params;
  return redirect(`/rooms/${encodeURIComponent(roomCode)}/game`);
}
export default function Page(props: { params: Promise<{ roomCode: string }> }) {
  return (
    <Suspense>
      <Legacy {...props} />
    </Suspense>
  );
}
