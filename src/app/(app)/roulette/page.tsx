import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { RouletteClient } from "./RouletteClient";

export default async function RoulettePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <RouletteClient
      currentUserId={session.user.id}
      livekitUrl={process.env.LIVEKIT_URL ?? ""}
    />
  );
}
