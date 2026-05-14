import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";
import { Heart, Video, MessageCircle, User } from "lucide-react";

const NAV = [
  { href: "/feed", icon: Heart, label: "Лента" },
  { href: "/roulette", icon: Video, label: "Рулетка" },
  { href: "/matches", icon: MessageCircle, label: "Матчи" },
  { href: "/profile", icon: User, label: "Профиль" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#0A0A14" }}>
      {/* Top Navbar */}
      <header className="vm-glass sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between h-14">
          <Link href="/feed" className="flex items-center gap-2">
            <LogoIcon size={26} />
            <span className="text-sm font-bold">
              <span className="text-white">Vis</span>
              <span className="vm-gradient-text">Match</span>
            </span>
          </Link>
          <nav className="hidden sm:flex items-center gap-5">
            {NAV.map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
              >
                <Icon size={14} />
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/premium" className="vm-gradient-btn text-white text-xs font-semibold px-4 py-1.5 rounded-full">
            Премиум
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 vm-glass border-t border-white/5 flex">
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="flex-1 flex flex-col items-center gap-1 py-2.5 text-gray-500 hover:text-fuchsia-400 transition-colors"
          >
            <Icon size={20} />
            <span className="text-[10px]">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
