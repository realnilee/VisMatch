import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Users, Image, FileText, ChevronLeft, ShieldCheck } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as { role?: string }).role !== "ADMIN") redirect("/feed");

  const NAV = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Пользователи", icon: Users },
    { href: "/admin/photos", label: "Фото", icon: Image },
    { href: "/admin/logs", label: "Логи ошибок", icon: FileText },
  ];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "#07070F", color: "#e5e7eb" }}>
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-white/[0.06] flex flex-col">
        <div className="px-5 py-5 border-b border-white/[0.06] flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
            <ShieldCheck size={14} className="text-white" />
          </div>
          <div>
            <p className="text-xs text-fuchsia-400 font-bold tracking-widest uppercase leading-none">VisMatch</p>
            <p className="text-white font-semibold text-sm leading-tight">Админ-панель</p>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/[0.05] transition-colors"
            >
              <Icon size={15} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="px-3 pb-5">
          <Link
            href="/feed"
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs text-gray-600 hover:text-gray-300 transition-colors"
          >
            <ChevronLeft size={13} />
            Вернуться в приложение
          </Link>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
