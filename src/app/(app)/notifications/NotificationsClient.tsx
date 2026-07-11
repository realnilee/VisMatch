"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bell, Heart, Star, MessageCircle, Users, CheckCheck, ArrowLeft, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useNotificationPusher, type IncomingNotification } from "@/hooks/useNotificationPusher";

type NotifItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  link: string | null;
  fromUserId: string | null;
  createdAt: string;
};

function typeIcon(type: string, size = 16) {
  switch (type) {
    case "LIKE":        return <Heart size={size} className="text-fuchsia-400" fill="currentColor" />;
    case "SUPERLIKE":   return <Star size={size} className="text-yellow-400" fill="currentColor" />;
    case "MATCH":       return <Users size={size} className="text-green-400" />;
    case "NEW_MESSAGE": return <MessageCircle size={size} className="text-blue-400" />;
    default:            return <Bell size={size} className="text-gray-400" />;
  }
}

function typeColor(type: string): string {
  switch (type) {
    case "LIKE":        return "rgba(217,70,239,0.1)";
    case "SUPERLIKE":   return "rgba(250,204,21,0.1)";
    case "MATCH":       return "rgba(74,222,128,0.1)";
    case "NEW_MESSAGE": return "rgba(96,165,250,0.1)";
    default:            return "rgba(255,255,255,0.05)";
  }
}

function typeBorder(type: string): string {
  switch (type) {
    case "LIKE":        return "rgba(217,70,239,0.2)";
    case "SUPERLIKE":   return "rgba(250,204,21,0.2)";
    case "MATCH":       return "rgba(74,222,128,0.2)";
    case "NEW_MESSAGE": return "rgba(96,165,250,0.2)";
    default:            return "rgba(255,255,255,0.08)";
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1) return "только что";
  if (diffMin < 60) return `${diffMin} мин назад`;
  if (diffMin < 1440) return `сегодня в ${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return `вчера в ${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  }
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

type Props = { initialNotifications: NotifItem[]; userId: string };

export function NotificationsClient({ initialNotifications, userId }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<NotifItem[]>(initialNotifications);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialNotifications.length === 50);
  const [cursor, setCursor] = useState<string | null>(
    initialNotifications.length > 0 ? initialNotifications[initialNotifications.length - 1].id : null
  );
  // Track IDs that were just added via Pusher for entrance animation
  const newIdsRef = useRef<Set<string>>(new Set());

  useNotificationPusher({
    userId,
    onNotification: (n: IncomingNotification) => {
      const id = `new-${Date.now()}`;
      newIdsRef.current.add(id);
      setItems((prev) => [
        {
          id,
          type: n.type,
          title: n.title,
          body: n.body,
          isRead: false,
          link: n.link,
          fromUserId: n.fromUserId,
          createdAt: n.createdAt,
        },
        ...prev,
      ]);
    },
  });

  const handleClick = useCallback(async (item: NotifItem) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => n.id === item.id ? { ...n, isRead: true } : n));
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
    }
    if (item.link) router.push(item.link);
  }, [router]);

  const handleMarkAll = useCallback(() => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => {});
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || !cursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/notifications?limit=20&cursor=${cursor}`);
      const data = await res.json();
      setItems((prev) => [...prev, ...(data.notifications ?? [])]);
      setHasMore(data.hasMore ?? false);
      setCursor(data.nextCursor ?? null);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, cursor]);

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-lg mx-auto px-4 py-6 pb-20 sm:pb-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.back()}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              aria-label="Назад"
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/[0.07] active:bg-white/[0.12] transition-colors text-gray-400"
            >
              <ArrowLeft size={18} />
            </motion.button>
            <h1 className="text-xl font-bold text-white">Уведомления</h1>
            {unreadCount > 0 && (
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                {unreadCount}
              </span>
            )}
          </div>
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.button
                key="mark-all"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                onClick={handleMarkAll}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-1.5 text-xs text-fuchsia-400 hover:text-fuchsia-300 active:text-fuchsia-200 transition-colors px-3 py-1.5 rounded-xl"
                style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.2)" }}
              >
                <CheckCheck size={13} />
                Все прочитаны
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Empty state */}
        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-20 text-center"
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <Bell size={24} className="text-gray-700" />
            </div>
            <div>
              <p className="text-white font-semibold">Уведомлений пока нет</p>
              <p className="text-gray-600 text-sm mt-1">Лайкай анкеты — уведомления появятся здесь</p>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {items.map((item, i) => {
                const isNew = newIdsRef.current.has(item.id);
                return (
                  <motion.button
                    key={item.id}
                    layout
                    initial={isNew ? { opacity: 0, y: -10, scale: 0.97 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.97 }}
                    transition={{ delay: isNew ? 0 : i * 0.025, duration: 0.18, ease: "easeOut" }}
                    onClick={() => handleClick(item)}
                    className="w-full text-left rounded-2xl p-4 flex items-start gap-3 active:scale-[0.985]"
                    style={{
                      background: item.isRead ? "rgba(255,255,255,0.03)" : typeColor(item.type),
                      border: `1px solid ${item.isRead ? "rgba(255,255,255,0.06)" : typeBorder(item.type)}`,
                    }}
                    whileHover={{
                      background: item.isRead ? "rgba(255,255,255,0.05)" : undefined,
                      scale: 1.005,
                    }}
                    whileTap={{ scale: 0.985 }}
                  >
                    {/* Icon circle */}
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    >
                      {typeIcon(item.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold leading-snug ${item.isRead ? "text-gray-300" : "text-white"}`}>
                        {item.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{item.body}</p>
                      <p className="text-[11px] text-gray-700 mt-1.5">{formatTime(item.createdAt)}</p>
                    </div>

                    {/* Unread dot */}
                    {!item.isRead && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                        style={{ background: "#D946EF" }}
                      />
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>

            {/* Load more */}
            {hasMore && (
              <motion.button
                onClick={loadMore}
                disabled={loadingMore}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3 rounded-2xl text-sm text-gray-500 hover:text-gray-300 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                {loadingMore ? (
                  <><Loader2 size={13} className="animate-spin" /> Загружаем…</>
                ) : (
                  "Загрузить ещё"
                )}
              </motion.button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
