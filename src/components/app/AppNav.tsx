"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Video, MessageCircle, User, ShieldCheck } from "lucide-react";

const NAV = [
  { href: "/feed",     icon: Heart,         label: "Лента" },
  { href: "/roulette", icon: Video,         label: "Рулетка" },
  { href: "/matches",  icon: MessageCircle, label: "Мэтчи" },
  { href: "/profile",  icon: User,          label: "Профиль" },
];

export function AppNavLinks({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/feed" ? pathname === "/feed" : pathname.startsWith(href);

  return (
    <>
      {/* Desktop nav links */}
      <nav className="hidden sm:flex items-center gap-1">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 text-[13px] px-3 py-1.5 rounded-lg transition-all ${
                active
                  ? "text-white bg-white/[0.07]"
                  : "text-gray-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Icon size={14} className={active ? "text-fuchsia-400" : ""} />
              {label}
              {active && (
                <span className="w-1 h-1 rounded-full shrink-0" style={{ background: "#D946EF" }} />
              )}
            </Link>
          );
        })}
        {isAdmin && (
          <Link href="/admin"
            className="flex items-center gap-1.5 text-[13px] px-3 py-1.5 rounded-lg transition-all text-yellow-400 hover:bg-yellow-400/[0.08]">
            <ShieldCheck size={14} />
            Админ
          </Link>
        )}
      </nav>

      {/* Mobile bottom nav — hidden on chat pages so it doesn't cover the input */}
      <nav className={`sm:hidden fixed bottom-0 left-0 right-0 z-40 vm-glass border-t border-white/[0.06] flex transition-transform duration-200 ${
        /^\/matches\/.+/.test(pathname) ? "translate-y-full pointer-events-none" : ""
      }`}>
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors relative ${
                active ? "text-fuchsia-400" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                  style={{ background: "linear-gradient(90deg,#D946EF,#8B5CF6)" }}
                />
              )}
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
        {isAdmin && (
          <Link
            href="/admin"
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors relative ${
              pathname.startsWith("/admin") ? "text-yellow-400" : "text-yellow-600 hover:text-yellow-400"
            }`}
          >
            {pathname.startsWith("/admin") && (
              <span
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                style={{ background: "linear-gradient(90deg,#f59e0b,#ef4444)" }}
              />
            )}
            <ShieldCheck size={20} strokeWidth={pathname.startsWith("/admin") ? 2.2 : 1.8} />
            <span className="text-[10px] font-medium">Админ</span>
          </Link>
        )}
      </nav>
    </>
  );
}

// Keep AppNav as re-export for backward compat — used by existing imports
export { AppNavLinks as AppNav };
