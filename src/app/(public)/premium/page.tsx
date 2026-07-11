import { auth } from "@/auth";
import { PremiumClient } from "./PremiumClient";

export const metadata = {
  title: "Премиум — VisMatch",
  description: "Выберите тариф Plus или VIP и получите доступ к суперлайкам, Boost профиля, рулетке и другим премиальным функциям.",
};

export default async function PremiumPage() {
  const session = await auth();
  return <PremiumClient isLoggedIn={!!session?.user?.id} />;
}
