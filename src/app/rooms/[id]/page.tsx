import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { VoiceRoom } from "@/components/voice-room";

export const dynamic = "force-dynamic";

export default async function VoiceRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");
  const { id } = await params;
  return <VoiceRoom roomId={id} />;
}
