"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { LogoIcon } from "./LogoIcon";

// Public nav links — only routes that exist for unauthenticated users
const NAV_LINKS = [
  { href: "/premium", label: "Премиум" },
  { href: "/about",   label: "О нас" },
  { href: "/support", label: "Поддержка" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? "vm-glass" : "bg-transparent"
      }`}
    >
      {/* Same h-16 / max-w-7xl / px as AppNav for visual consistency */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between h-16">

        {/* Logo → / for public pages */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <LogoIcon size={28} />
          <span className="text-[17px] font-bold tracking-tight select-none">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className="text-[13px] text-gray-400 hover:text-white transition-colors duration-200"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Auth buttons */}
        <div className="hidden md:flex items-center gap-2">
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
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-gray-400 hover:text-white p-1.5"
          onClick={() => setOpen((v) => !v)}
          aria-label="Меню"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden vm-glass border-t border-white/[0.05] px-5 py-4 flex flex-col gap-1"
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                className="text-gray-300 hover:text-white py-2.5 text-sm border-b border-white/[0.05] last:border-0 transition-colors"
              >
                {l.label}
              </Link>
            ))}
            <div className="flex gap-3 pt-3">
              <Link
                href="/login"
                className="flex-1 text-center py-2.5 rounded-full text-sm text-gray-300 transition-colors"
                style={{ border: "1px solid rgba(255,255,255,0.12)" }}
              >
                Войти
              </Link>
              <Link
                href="/register"
                className="flex-1 text-center py-2.5 vm-gradient-btn rounded-full text-sm font-semibold text-white"
              >
                Регистрация
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
