import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LayoutDashboard, Users, Image, FileText, BadgeCheck, Flag, BarChart2, Gift, Coins, Bot, TrendingUp } from "lucide-react";
import { db } from "@/lib/db";
import { AdminNav } from "./AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id;
  if (!userId) redirect("/login");

  // Always verify admin role from DB — JWT role can be stale (e.g. role granted after last login)
  const [dbUser, openReports, pendingVerif] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { role: true } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.verificationRequest.count({ where: { status: "PENDING" } }),
  ]);

  if (!dbUser || dbUser.role !== "ADMIN") redirect("/feed");

  const NAV = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, badge: null },
    { href: "/admin/users", label: "Пользователи", icon: Users, badge: null },
    { href: "/admin/photos", label: "Фото", icon: Image, badge: null },
    { href: "/admin/reports", label: "Жалобы", icon: Flag, badge: openReports > 0 ? openReports : null },
    { href: "/admin/logs", label: "Логи ошибок", icon: FileText, badge: null },
    { href: "/admin/verification", label: "Верификация", icon: BadgeCheck, badge: null },
    { href: "/admin/verification-requests", label: "Заявки на галочку", icon: BadgeCheck, badge: pendingVerif > 0 ? pendingVerif : null },
    { href: "/admin/analytics",   label: "Аналитика",   icon: BarChart2,  badge: null },
    { href: "/admin/gifts",       label: "Подарки",      icon: Gift,       badge: null },
    { href: "/admin/coins",       label: "Монеты",       icon: Coins,      badge: null },
    { href: "/admin/bots",        label: "Боты",         icon: Bot,        badge: null },
    { href: "/admin/revenue",     label: "Revenue",      icon: TrendingUp, badge: null },
  ];

  return (
    <div className="min-h-screen md:flex" style={{ backgroundColor: "#07070F", color: "#e5e7eb" }}>
      <AdminNav nav={NAV} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
