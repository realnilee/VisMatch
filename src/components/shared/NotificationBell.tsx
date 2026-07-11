"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Bell, Heart, Star, MessageCircle, Users, X, CheckCheck, ChevronDown, ChevronUp, Gift } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useNotificationPusher, type IncomingNotification } from "@/hooks/useNotificationPusher";
import { NotificationSkeleton } from "@/components/ui/Skeleton";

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

type GroupItem = {
  kind: "group";
  id: string;
  groupType: "LIKE" | "SUPERLIKE";
  count: number;
  items: NotifItem[];
  anyUnread: boolean;
};

type DisplayItem = NotifItem | GroupItem;

function isGroup(item: DisplayItem): item is GroupItem {
  return (item as GroupItem).kind === "group";
}

function typeIcon(type: string, size = 14) {
  switch (type) {
    case "LIKE":        return <Heart size={size} className="text-fuchsia-400" fill="currentColor" />;
    case "SUPERLIKE":   return <Star  size={size} className="text-yellow-400" fill="currentColor" />;
    case "MATCH":       return <Users size={size} className="text-green-400" />;
    case "NEW_MESSAGE":    return <MessageCircle size={size} className="text-blue-400" />;
    case "GIFT_RECEIVED":  return <Gift size={size} className="text-fuchsia-400" />;
    default:               return <Bell  size={size} className="text-gray-400" />;
  }
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ч`;
  return `${Math.floor(h / 24)} д`;
}

function groupNotifications(items: NotifItem[]): DisplayItem[] {
  const likes      = items.filter(n => n.type === "LIKE");
  const superLikes = items.filter(n => n.type === "SUPERLIKE");
  const others     = items.filter(n => n.type !== "LIKE" && n.type !== "SUPERLIKE");

  const result: DisplayItem[] = [];

  if (superLikes.length >= 2) {
    result.push({ kind: "group", id: "group-superlike", groupType: "SUPERLIKE", count: superLikes.length, items: superLikes, anyUnread: superLikes.some(n => !n.isRead) });
  } else {
    result.push(...superLikes);
  }

  if (likes.length >= 3) {
    result.push({ kind: "group", id: "group-like", groupType: "LIKE", count: likes.length, items: likes, anyUnread: likes.some(n => !n.isRead) });
  } else {
    result.push(...likes);
  }

  result.push(...others);
  return result;
}

type Props = { userId: string; initialUnreadCount: number };

export function NotificationBell({ userId, initialUnreadCount }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotifItem[]>([]);
  const [unread, setUnread] = useState(initialUnreadCount);
  const [badgePop, setBadgePop] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const panelRef = useRef<HTMLDivElement>(null);
  const loadSeqRef = useRef(0);

  const displayItems = useMemo(() => groupNotifications(items), [items]);

  const loadNotifs = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setFetchError(false);
    try {
      const res = await fetch("/api/notifications?limit=15");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (loadSeqRef.current !== seq) return;
      setItems(data.notifications ?? []);
      setUnread(data.unreadCount ?? 0);
      setLoaded(true);
    } catch {
      if (loadSeqRef.current !== seq) return;
      setFetchError(true);
      setLoaded(true);
    }
  }, []);

  const handleOpen = useCallback(() => {
    setOpen((v) => {
      if (!v && !loaded) loadNotifs();
      return !v;
    });
  }, [loaded, loadNotifs]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useNotificationPusher({
    userId,
    onNotification: (n: IncomingNotification) => {
      setUnread((c) => c + 1);
      setBadgePop(true);
      setTimeout(() => setBadgePop(false), 500);
      setItems((prev) => [
        {
          id: `temp-${Date.now()}`,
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

  const markReadIds = useCallback((ids: string[]) => {
    setItems((prev) => prev.map((n) => ids.includes(n.id) ? { ...n, isRead: true } : n));
    setUnread((c) => Math.max(0, c - ids.length));
  }, []);

  const handleClick = useCallback(async (item: NotifItem) => {
    setOpen(false);
    if (!item.isRead) {
      markReadIds([item.id]);
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
    }
    if (item.link) router.push(item.link);
  }, [router, markReadIds]);

  const handleGroupClick = useCallback((group: GroupItem) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group.id)) next.delete(group.id);
      else next.add(group.id);
      return next;
    });
    if (group.anyUnread) {
      const ids = group.items.filter(n => !n.isRead).map(n => n.id);
      if (ids.length) {
        markReadIds(ids);
        fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) }).catch(() => {});
      }
    }
  }, [markReadIds]);

  const handleMarkAll = useCallback(() => {
    loadSeqRef.current++;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) }).catch(() => {});
  }, []);

  const badge = unread > 9 ? "9+" : unread > 0 ? String(unread) : null;

  return (
    <div className="relative" ref={panelRef}>
      <motion.button
        onClick={handleOpen}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        className="relative w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-white/[0.07] active:bg-white/[0.1]"
        aria-label="Уведомления"
      >
        <Bell size={18} className={unread > 0 ? "text-fuchsia-400" : "text-gray-400"} strokeWidth={unread > 0 ? 2.2 : 1.8} />
        <AnimatePresence initial={false}>
          {badge && (
            <motion.span
              key={badge}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-1${badgePop ? " vm-badge-pop" : ""}`}
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
            >
              {badge}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 sm:w-80 top-[68px] sm:top-full sm:mt-2 rounded-2xl overflow-hidden shadow-2xl z-[60]"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 16px 48px rgba(0,0,0,0.6)", maxHeight: "calc(100dvh - 84px)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
              <span className="text-white text-sm font-semibold">Уведомления</span>
              <div className="flex items-center gap-2">
                <AnimatePresence>
                  {unread > 0 && (
                    <motion.button key="mark-all" initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                      onClick={handleMarkAll}
                      className="text-[11px] text-fuchsia-400 hover:text-fuchsia-300 transition-colors flex items-center gap-1">
                      <CheckCheck size={11} /> Все прочитаны
                    </motion.button>
                  )}
                </AnimatePresence>
                <button onClick={() => setOpen(false)} className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/[0.08] transition-colors">
                  <X size={12} className="text-gray-500" />
                </button>
              </div>
            </div>

            {/* List */}
            <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: "min(360px, calc(100dvh - 180px))" }}>
              {!loaded ? (
                <div className="py-2">
                  {[0, 1, 2].map((i) => <NotificationSkeleton key={i} />)}
                </div>
              ) : fetchError ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center px-4">
                  <Bell size={24} className="text-gray-700" />
                  <p className="text-gray-500 text-sm">Не удалось загрузить уведомления</p>
                  <button onClick={() => { setLoaded(false); loadNotifs(); }} className="text-xs text-fuchsia-400 hover:text-fuchsia-300">Попробовать снова</button>
                </div>
              ) : displayItems.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Bell size={24} className="text-gray-700" />
                  <p className="text-gray-600 text-sm">Уведомлений пока нет</p>
                </div>
              ) : (
                displayItems.map((item, i) => {
                  if (isGroup(item)) {
                    const expanded = expandedGroups.has(item.id);
                    const count = item.count;
                    const label = item.groupType === "LIKE"
                      ? `${count} ${count === 1 ? "человек" : count < 5 ? "человека" : "человек"} лайкнули вас`
                      : `${count} суперлайка от разных людей`;

                    return (
                      <div key={item.id}>
                        <motion.button
                          initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                          onClick={() => handleGroupClick(item)}
                          className="w-full text-left px-4 py-3 flex items-center gap-3 border-b"
                          style={{ borderColor: "rgba(255,255,255,0.04)", background: item.anyUnread ? "rgba(217,70,239,0.06)" : "transparent" }}
                        >
                          <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(255,255,255,0.06)" }}>
                            {typeIcon(item.groupType)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs font-semibold leading-snug ${item.anyUnread ? "text-white" : "text-gray-300"}`}>{label}</p>
                            <p className="text-[10px] text-gray-600 mt-0.5">{timeAgo(item.items[0].createdAt)}</p>
                          </div>
                          {item.anyUnread && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "#D946EF" }} />}
                          {expanded ? <ChevronUp size={13} className="text-gray-600 shrink-0" /> : <ChevronDown size={13} className="text-gray-600 shrink-0" />}
                        </motion.button>

                        <AnimatePresence>
                          {expanded && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                              {item.items.map((sub) => (
                                <motion.button key={sub.id} onClick={() => handleClick(sub)}
                                  className="w-full text-left px-4 py-2.5 pl-14 flex items-start gap-3 border-b"
                                  style={{ borderColor: "rgba(255,255,255,0.03)", background: "rgba(255,255,255,0.015)" }}
                                  whileHover={{ background: "rgba(255,255,255,0.04)" }}>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs text-gray-300 leading-snug truncate">{sub.body}</p>
                                    <p className="text-[10px] text-gray-600 mt-0.5">{timeAgo(sub.createdAt)}</p>
                                  </div>
                                </motion.button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  }

                  return (
                    <motion.button
                      key={item.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03, duration: 0.15 }}
                      onClick={() => handleClick(item)}
                      className="w-full text-left px-4 py-3 flex items-start gap-3 border-b last:border-0"
                      style={{ borderColor: "rgba(255,255,255,0.04)", background: item.isRead ? "transparent" : "rgba(217,70,239,0.04)" }}
                      whileHover={{ background: item.isRead ? "rgba(255,255,255,0.03)" : "rgba(217,70,239,0.07)" }}
                      whileTap={{ scale: 0.99 }}
                    >
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: "rgba(255,255,255,0.06)" }}>
                        {typeIcon(item.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-semibold leading-snug ${item.isRead ? "text-gray-300" : "text-white"}`}>{item.title}</p>
                        <p className="text-[11px] text-gray-500 leading-snug mt-0.5 line-clamp-2">{item.body}</p>
                        <p className="text-[10px] text-gray-700 mt-1">{timeAgo(item.createdAt)}</p>
                      </div>
                      {!item.isRead && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: "#D946EF" }} />
                      )}
                    </motion.button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <button
              onClick={() => { setOpen(false); router.push("/notifications"); }}
              className="w-full py-3 text-center text-xs text-fuchsia-400 hover:text-fuchsia-300 active:text-fuchsia-200 transition-colors border-t"
              style={{ borderColor: "rgba(255,255,255,0.06)" }}
            >
              Все уведомления →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
