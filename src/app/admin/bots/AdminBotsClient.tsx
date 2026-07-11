"use client";

import { useState, useTransition } from "react";
import { Bot, UserX, Loader2, Users, CheckCircle, Search, BotOff } from "lucide-react";
import { toggleBotStatus, markAllBulkAsBots, searchUsers } from "@/server/actions/adminBots";

type BotUser = {
  id: string;
  email: string;
  displayName: string;
  username: string;
  gender: string;
  avatarUrl: string | null;
  city: string | null;
};

type SearchResult = {
  id: string;
  email: string;
  isBot: boolean;
  displayName: string;
  username: string;
  gender: string;
  avatarUrl: string | null;
  city: string | null;
};

export function AdminBotsClient({ bots: initialBots, bulkNotBotCount }: {
  bots: BotUser[];
  bulkNotBotCount: number;
}) {
  const [bots, setBots] = useState(initialBots);
  const [bulkLeft, setBulkLeft] = useState(bulkNotBotCount);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, startSearch] = useTransition();

  const showMsg = (text: string, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleSearch = (q: string) => {
    setQuery(q);
    if (q.trim().length < 2) { setSearchResults([]); return; }
    startSearch(async () => {
      const res = await searchUsers(q.trim());
      if (res.ok) {
        setSearchResults(res.users.map((u) => ({
          id: u.id,
          email: u.email,
          isBot: u.isBot,
          displayName: u.profile?.displayName ?? "—",
          username: u.profile?.username ?? "—",
          gender: u.profile?.gender ?? "—",
          avatarUrl: u.profile?.avatarUrl ?? null,
          city: u.profile?.city ?? null,
        })));
      }
    });
  };

  const handleToggle = (user: SearchResult | BotUser, currentIsBot: boolean) => {
    startTransition(async () => {
      const res = await toggleBotStatus(user.id, !currentIsBot);
      if (res.ok) {
        if (!currentIsBot) {
          // Adding as bot
          setBots((prev) => [...prev, { ...user }]);
          setSearchResults((prev) => prev.map((u) => u.id === user.id ? { ...u, isBot: true } : u));
          showMsg(`${user.displayName} назначен(а) ботом`);
        } else {
          // Removing bot
          setBots((prev) => prev.filter((b) => b.id !== user.id));
          setSearchResults((prev) => prev.map((u) => u.id === user.id ? { ...u, isBot: false } : u));
          showMsg(`Бот ${user.displayName} отключён`);
        }
      } else {
        showMsg(res.error ?? "Ошибка", false);
      }
    });
  };

  const handleMarkAll = () => {
    startTransition(async () => {
      const res = await markAllBulkAsBots();
      if (res.ok) {
        showMsg(`Отмечено ${res.count} пользователей как боты. Обновите страницу.`);
        setBulkLeft(0);
      } else {
        showMsg(res.error ?? "Ошибка", false);
      }
    });
  };

  return (
    <div className="space-y-5">
      {/* Search box */}
      <div className="rounded-2xl p-4 space-y-3"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Найти пользователя</p>
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
          {searching && <Loader2 size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-600 animate-spin" />}
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Имя или @username..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm text-white placeholder:text-gray-600 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
            {searchResults.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-2.5"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                {u.avatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={u.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                  : <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                      style={{ background: "rgba(217,70,239,0.2)", color: "#f0abfc" }}>{u.displayName[0]}</div>
                }
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs font-medium truncate">{u.displayName}</p>
                  <p className="text-gray-500 text-[10px]">@{u.username} · {u.gender} · {u.city ?? "—"}</p>
                </div>
                {u.isBot && (
                  <span className="text-[10px] text-fuchsia-400 font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(217,70,239,0.15)" }}>БОТ</span>
                )}
                <button
                  onClick={() => handleToggle(u, u.isBot)}
                  disabled={pending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                  style={u.isBot
                    ? { background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)" }
                    : { background: "rgba(217,70,239,0.15)", color: "#e879f9", border: "1px solid rgba(217,70,239,0.3)" }
                  }
                >
                  {u.isBot ? <><BotOff size={12} /> Убрать</> : <><Bot size={12} /> Назначить ботом</>}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {msg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
          style={{
            background: msg.ok ? "rgba(74,222,128,0.08)" : "rgba(239,68,68,0.08)",
            border: `1px solid ${msg.ok ? "rgba(74,222,128,0.2)" : "rgba(239,68,68,0.2)"}`,
            color: msg.ok ? "#86efac" : "#fca5a5",
          }}>
          <CheckCircle size={14} className="shrink-0" />
          {msg.text}
        </div>
      )}

      {/* Bots list */}
      <div className="rounded-2xl overflow-hidden"
        style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="px-5 py-3 flex items-center gap-2"
          style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <Bot size={14} className="text-fuchsia-400" />
          <p className="text-sm font-semibold text-white">Активные боты ({bots.length})</p>
        </div>

        {bots.length === 0 ? (
          <div className="px-5 py-8 text-center text-gray-600 text-sm">
            Ботов нет. Назначьте bulk-пользователей или добавьте вручную.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                {["Пользователь", "Пол", "Город", "Email", ""].map((h) => (
                  <th key={h} className="text-left px-5 py-2.5 text-xs text-gray-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bots.map((bot) => (
                <tr key={bot.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      {bot.avatarUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={bot.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                        : <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                            style={{ background: "rgba(217,70,239,0.2)", color: "#f0abfc" }}>
                            {bot.displayName[0]}
                          </div>
                      }
                      <div>
                        <p className="text-white text-xs font-medium">{bot.displayName}</p>
                        <p className="text-gray-600 text-[10px]">@{bot.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{bot.gender}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{bot.city ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600 text-xs truncate max-w-[160px]">{bot.email}</td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => handleToggle(bot, true)}
                      disabled={pending}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-red-400 transition-all"
                      style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}
                    >
                      <UserX size={12} /> Отключить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
