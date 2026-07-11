import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { RegisterForm } from "./RegisterForm";

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user?.id) {
    const profile = await db.profile.findUnique({
      where: { userId: session.user.id },
      select: { verifyStatus: true },
    });

    // Fully set up → feed
    if (profile?.verifyStatus === "APPROVED") redirect("/feed");
    // Has profile but not verified → verify from profile page
    if (profile) redirect("/profile");
    // No profile yet → verify first (the /verify page)
    redirect("/verify");
  }

  return <RegisterForm />;
}
