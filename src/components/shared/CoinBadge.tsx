"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useCoinBalance } from "@/hooks/useCoinBalance";

type Props = { initialBalance: number; userId: string };

export function CoinBadge({ initialBalance, userId }: Props) {
  const { balance } = useCoinBalance(initialBalance, userId);
  const display = balance >= 10000 ? `${Math.floor(balance / 1000)}k` : balance.toLocaleString("ru-RU");

  return (
    <Link
      href="/coins"
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors"
      style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.18)" }}
    >
      <span className="text-sm leading-none">🪙</span>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={balance}
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 8, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="text-xs font-bold text-fuchsia-300 tabular-nums"
        >
          {display}
        </motion.span>
      </AnimatePresence>
    </Link>
  );
}
