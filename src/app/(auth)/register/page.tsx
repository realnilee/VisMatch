import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { RegisterForm } from "./RegisterForm";

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user?.id) {
    // Уже залогинен — проверяем есть ли профиль
    const profile = await db.profile.findUnique({ where: { userId: session.user.id } });
    if (profile) {
      redirect("/feed");
    } else {
      redirect("/onboarding");
    }
  }

  return <RegisterForm />;
}
