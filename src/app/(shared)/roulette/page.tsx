import { auth } from "@/auth";
import { RouletteClient } from "@/app/(app)/roulette/RouletteClient";
import { GuestRouletteLobby } from "@/components/roulette/GuestRouletteLobby";

export default async function RoulettePage() {
  const session = await auth();

  if (!session?.user?.id) {
    return <GuestRouletteLobby />;
  }

  return (
    <RouletteClient
      currentUserId={session.user.id}
      livekitUrl={process.env.LIVEKIT_URL ?? ""}
    />
  );
}
