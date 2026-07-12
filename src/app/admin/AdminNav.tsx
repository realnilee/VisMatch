"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, Image, FileText, ChevronLeft,
  ShieldCheck, BadgeCheck, Flag, BarChart2, Gift, Coins, Bot, TrendingUp, Menu, X,
} from "lucide-react";

const ICONS: Record<string, React.ElementType> = {
  "/admin":                       LayoutDashboard,
  "/admin/users":                 Users,
  "/admin/photos":                Image,
  "/admin/reports":               Flag,
  "/admin/logs":                  FileText,
  "/admin/verification":          BadgeCheck,
  "/admin/verification-requests": BadgeCheck,
  "/admin/analytics":             BarChart2,
  "/admin/gifts":                 Gift,
  "/admin/coins":                 Coins,
  "/admin/bots":                  Bot,
  "/admin/revenue":               TrendingUp,
};

type NavItem = {
  href: string;
  label: string;
  badge: number | null;
};

export function AdminNav({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const NavLinks = () => (
    <>
      <div className="px-5 py-5 border-b border-white/[0.06] flex items-center gap-2.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
        >
          <ShieldCheck size={14} className="text-white" />
        </div>
        <div>
          <p className="text-xs text-fuchsia-400 font-bold tracking-widest uppercase leading-none">VisMatch</p>
          <p className="text-white font-semibold text-sm leading-tight">Админ-панель</p>
        </div>
        {/* Close button — mobile only */}
        <button
          className="ml-auto md:hidden text-gray-500 hover:text-white"
          onClick={() => setOpen(false)}
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, badge }) => {
          const Icon = ICONS[href] ?? LayoutDashboard;
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors"
              style={{
                color: active ? "#f0abfc" : "#9ca3af",
                background: active ? "rgba(217,70,239,0.12)" : "transparent",
              }}
            >
              <Icon size={15} />
              <span className="flex-1">{label}</span>
              {badge != null && (
                <span
                  className="min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-[10px] font-bold text-white px-1"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                >
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-5">
        <Link
          href="/feed"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs text-gray-600 hover:text-gray-300 transition-colors"
        >
          <ChevronLeft size={13} />
          Вернуться в приложение
        </Link>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div
        className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]"
        style={{ background: "#0d0d1a" }}
      >
        <button
          onClick={() => setOpen(true)}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2">
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
          >
            <ShieldCheck size={12} className="text-white" />
          </div>
          <span className="text-white font-semibold text-sm">Админ-панель</span>
        </div>
      </div>

      {/* Mobile drawer overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          onClick={() => setOpen(false)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          {/* Drawer */}
          <aside
            className="relative w-64 h-full flex flex-col border-r border-white/[0.06]"
            style={{ background: "#0d0d1a" }}
            onClick={(e) => e.stopPropagation()}
          >
            <NavLinks />
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside
        className="hidden md:flex w-56 shrink-0 border-r border-white/[0.06] flex-col"
        style={{ background: "transparent" }}
      >
        <NavLinks />
      </aside>
    </>
  );
}
