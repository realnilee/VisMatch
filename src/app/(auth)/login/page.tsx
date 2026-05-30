import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) {
    const profile = await db.profile.findUnique({ where: { userId: session.user.id } });
    if (profile) redirect("/feed");
    // User exists but has no profile — don't redirect, show login form
    // so they can log in with a different account or see the login page
  }
  return <LoginForm />;
}
