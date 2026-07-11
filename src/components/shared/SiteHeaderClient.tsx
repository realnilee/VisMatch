"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Menu, X, Heart, Video, MessageCircle, User,
  ShieldCheck, Crown, LogIn, UserPlus,
} from "lucide-react";
import { LogoIcon } from "@/components/landing/LogoIcon";
import { NotificationBell } from "@/components/shared/NotificationBell";
import { CoinBadge } from "@/components/shared/CoinBadge";
import { GiftReceivedModal } from "@/components/shared/GiftReceivedModal";

type Plan = "FREE" | "PLUS" | "VIP";

type Props = {
  isGuest: boolean;
  isAdmin: boolean;
  avatarUrl: string | null;
  displayName: string;
  plan: Plan;
  hasActiveSub: boolean;
  userId: string | null;
  initialUnreadCount: number;
  coinBalance: number;
};

const APP_NAV = [
  { href: "/feed",     icon: Heart,          label: "Лента" },
  { href: "/roulette", icon: Video,          label: "Рулетка" },
  { href: "/matches",  icon: MessageCircle,  label: "Мэтчи" },
  { href: "/profile",  icon: User,           label: "Профиль" },
];

export function SiteHeaderClient({ isGuest, isAdmin, avatarUrl, displayName, plan, hasActiveSub, userId, initialUnreadCount, coinBalance }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const isActive = (href: string) =>
    href === "/feed" ? pathname === "/feed" : pathname.startsWith(href);

  // Hide header entirely inside /admin (admin has its own layout)
  if (pathname.startsWith("/admin")) return null;

  // On auth pages — minimal header (just logo)
  const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/logout";

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled || !isGuest ? "vm-glass" : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between h-16">

          {/* Logo */}
          <Link href={isGuest ? "/" : "/feed"} className="flex items-center gap-2.5 shrink-0">
            <LogoIcon size={28} />
            <span className="text-[17px] font-bold tracking-tight select-none">
              <span className="text-white">Vis</span>
              <span className="vm-gradient-text">Match</span>
            </span>
          </Link>

          {/* Desktop center nav — shown for logged-in users on non-auth pages */}
          {!isGuest && !isAuthPage && (
            <nav className="hidden sm:flex items-center gap-1">
              {APP_NAV.map(({ href, icon: Icon, label }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-1.5 text-[13px] px-3 py-1.5 rounded-lg transition-all ${
                      active ? "text-white bg-white/[0.07]" : "text-gray-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <Icon size={14} className={active ? "text-fuchsia-400" : ""} />
                    {label}
                    {active && <span className="w-1 h-1 rounded-full shrink-0" style={{ background: "#D946EF" }} />}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 text-[13px] px-3 py-1.5 rounded-lg transition-all text-yellow-400 hover:bg-yellow-400/[0.08]"
                >
                  <ShieldCheck size={14} />
                  Админка
                </Link>
              )}
            </nav>
          )}

          {/* Desktop right side */}
          <div className="hidden sm:flex items-center gap-2">
            {isGuest ? (
              /* Guest buttons */
              <>
                <Link
                  href="/premium"
                  className="flex items-center gap-1.5 text-[13px] text-gray-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/[0.04]"
                >
                  <Crown size={13} className="text-fuchsia-400" />
                  Премиум
                </Link>
                <Link
                  href="/login"
                  className="text-[13px] text-gray-300 hover:text-white transition-colors px-3 py-1.5"
                >
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="vm-gradient-btn text-white text-[13px] font-semibold px-5 py-2 rounded-full"
                >
                  Регистрация
                </Link>
              </>
            ) : (
              /* Logged-in user */
              <>
                {/* Coin balance */}
                {userId && <CoinBadge initialBalance={coinBalance} userId={userId} />}
                {/* Premium button — hide if has active sub */}
                {!hasActiveSub && (
                  <Link
                    href="/premium"
                    className="vm-gradient-btn text-white text-[13px] font-semibold px-4 py-2 rounded-full shrink-0"
                  >
                    Премиум
                  </Link>
                )}
                {/* Notification bell */}
                {userId && (
                  <NotificationBell userId={userId} initialUnreadCount={initialUnreadCount} />
                )}
                {/* Avatar */}
                <Link href="/profile" className="flex items-center gap-2 group">
                  <UserAvatar avatarUrl={avatarUrl} displayName={displayName} plan={plan} />
                </Link>
              </>
            )}
          </div>

          {/* Mobile right: coins + bell + hamburger */}
          <div className="sm:hidden flex items-center gap-1">
            {!isGuest && userId && (
              <>
                <CoinBadge initialBalance={coinBalance} userId={userId} />
                <NotificationBell userId={userId} initialUnreadCount={initialUnreadCount} />
              </>
            )}
            <button
              className="text-gray-400 hover:text-white p-1.5 transition-colors"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Меню"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="sm:hidden vm-glass border-t border-white/[0.05] overflow-hidden"
            >
              <div className="px-5 py-4 flex flex-col gap-1">
                {isGuest ? (
                  /* Guest mobile */
                  <>
                    <MobileLink href="/feed" label="Лента" sub="Смотри анкеты" />
                    <MobileLink href="/roulette" label="Рулетка" sub="Видео-знакомства" />
                    <MobileLink href="/premium" label="Премиум" sub="Планы и цены" />
                    <MobileLink href="/about" label="О нас" />
                    <MobileLink href="/support" label="Поддержка" />
                    <div className="flex gap-3 pt-3">
                      <Link
                        href="/login"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-sm text-gray-300 transition-colors"
                        style={{ border: "1px solid rgba(255,255,255,0.12)" }}
                      >
                        <LogIn size={13} />
                        Войти
                      </Link>
                      <Link
                        href="/register"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 vm-gradient-btn rounded-full text-sm font-semibold text-white"
                      >
                        <UserPlus size={13} />
                        Регистрация
                      </Link>
                    </div>
                  </>
                ) : (
                  /* Logged-in mobile — no duplicate of bottom nav */
                  <>
                    {/* Account actions */}
                    {!hasActiveSub && (
                      <Link
                        href="/premium"
                        className="mb-2 w-full py-3 vm-gradient-btn rounded-xl text-white text-sm font-semibold text-center"
                      >
                        Премиум
                      </Link>
                    )}
                    <MobileLink href="/shop"   label="Магазин монет" sub="Купить монеты" />
                    <MobileLink href="/wallet" label="Кошелёк"        sub="История платежей" />
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="flex items-center gap-3 py-2.5 text-sm text-yellow-400 border-b border-white/[0.05]"
                      >
                        <ShieldCheck size={16} />
                        Админка
                      </Link>
                    )}

                    {/* General links from footer */}
                    <div className="mt-2 pt-2 border-t border-white/[0.06]">
                      <MobileLink href="/about"     label="О нас"               />
                      <MobileLink href="/support"   label="Поддержка"           />
                      <MobileLink href="/community" label="Правила сообщества"  />
                    </div>

                    {/* Legal links — compact row */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-3 mt-1 border-t border-white/[0.04]">
                      {([
                        ["Соглашение", "/terms"],
                        ["Конфиденциальность", "/privacy"],
                        ["Оферта", "/offer"],
                        ["Возврат", "/refund"],
                        ["Реквизиты", "/legal"],
                      ] as const).map(([label, href]) => (
                        <Link
                          key={href}
                          href={href}
                          className="text-[11px] text-gray-600 hover:text-gray-400 transition-colors"
                        >
                          {label}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Spacer so content isn't hidden under fixed header */}
      <div className="h-16 shrink-0" />

      {/* Mobile bottom nav for logged-in users */}
      {!isGuest && !isAuthPage && (
        <nav
          aria-label="Основная навигация"
          className={`sm:hidden fixed bottom-0 left-0 right-0 z-40 flex transition-transform duration-200 ${
            /^\/matches\/.+/.test(pathname) ? "translate-y-full pointer-events-none" : ""
          }`}
          style={{
            background: "rgba(14,14,28,0.96)",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          {APP_NAV.map(({ href, icon: Icon, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors relative ${
                  active ? "text-fuchsia-400" : "text-gray-400 hover:text-gray-200"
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
                pathname.startsWith("/admin") ? "text-yellow-400" : "text-yellow-500 hover:text-yellow-400"
              }`}
            >
              {pathname.startsWith("/admin") && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                  style={{ background: "linear-gradient(90deg,#f59e0b,#ef4444)" }} />
              )}
              <ShieldCheck size={20} strokeWidth={1.8} />
              <span className="text-[10px] font-medium">Админ</span>
            </Link>
          )}
        </nav>
      )}
      {/* Gift received realtime modal */}
      {userId && <GiftReceivedModal userId={userId} />}
    </>
  );
}

function UserAvatar({ avatarUrl, displayName, plan }: { avatarUrl: string | null; displayName: string; plan: Plan }) {
  const isVip = plan === "VIP";
  const isPlus = plan === "PLUS";
  const ring = isVip || isPlus;
  const size = 32;
  const pad = ring ? 2 : 0;
  const outer = size + pad * 2;
  const initial = displayName?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="relative shrink-0" style={{ width: outer, height: outer }}>
      {ring && (
        <div
          className={`absolute inset-0 rounded-full${isVip ? " vm-vip-ring" : " vm-plus-ring"}`}
          style={isVip
            ? { background: "linear-gradient(135deg, #f59e0b, #ef4444, #D946EF)" }
            : { background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}
        />
      )}
      <div
        className="absolute rounded-full overflow-hidden flex items-center justify-center"
        style={{
          top: pad, left: pad, width: size, height: size,
          background: "linear-gradient(135deg, rgba(217,70,239,0.4), rgba(139,92,246,0.4))",
          border: "1.5px solid #0A0A14",
        }}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
        ) : (
          <span className="font-bold text-xs" style={{ color: "#f0abfc" }}>{initial}</span>
        )}
      </div>
    </div>
  );
}

function MobileLink({ href, label, sub }: { href: string; label: string; sub?: string }) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(href));
  return (
    <Link
      href={href}
      className={`flex items-center justify-between py-2.5 text-sm border-b border-white/[0.05] last:border-0 transition-colors ${
        active ? "text-fuchsia-400" : "text-gray-300 hover:text-white"
      }`}
    >
      <span>{label}</span>
      {sub && <span className="text-xs text-gray-600">{sub}</span>}
    </Link>
  );
}
