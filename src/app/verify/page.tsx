import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { VerifyGate } from "./VerifyGate";

export default async function VerifyPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { verifyStatus: true },
  });

  // Already approved — send to the right place
  if (profile?.verifyStatus === "APPROVED") {
    redirect("/feed");
  }

  // No profile yet (new user after registration) — check if they already have a profile or not
  const hasProfile = !!profile;

  return <VerifyGate hasProfile={hasProfile} />;
}
