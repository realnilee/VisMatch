"use client";

import { useState, useCallback } from "react";
import { Search, Shield, ShieldOff, Trash2, Crown, Star, X, ChevronLeft, ChevronRight } from "lucide-react";

type User = {
  id: string;
  email: string;
  role: string;
  isBlocked: boolean;
  createdAt: string | Date;
  profile: { displayName: string; username: string; avatarUrl: string | null; isOnline: boolean } | null;
  subscription: { plan: string; isActive: boolean; endDate: string | Date } | null;
};

const PLAN_COLORS: Record<string, string> = {
  FREE: "#6b7280", LITE: "#60a5fa", PLUS: "#a78bfa", VIP: "#f59e0b",
};

export function AdminUsersClient({ initialUsers, total }: { initialUsers: User[]; total: number }) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [blockedFilter, setBlockedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(total);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const pageSize = 20;
  const totalPages = Math.ceil(totalCount / pageSize);

  const fetchUsers = useCallback(async (s: string, p: string, b: string, pg: number) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (s) params.set("search", s);
    if (p) params.set("plan", p);
    if (b) params.set("blocked", b);
    params.set("page", String(pg));
    const res = await fetch(`/api/admin/users?${params}`);
    const data = await res.json();
    setUsers(data.users);
    setTotalCount(data.total);
    setLoading(false);
  }, []);

  async function doAction(userId: string, action: string) {
    await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action }),
    });
    fetchUsers(search, planFilter, blockedFilter, page);
  }

  function handleSearch(val: string) {
    setSearch(val); setPage(1);
    fetchUsers(val, planFilter, blockedFilter, 1);
  }

  function handlePlan(val: string) {
    setPlanFilter(val); setPage(1);
    fetchUsers(search, val, blockedFilter, 1);
  }

  function handleBlocked(val: string) {
    setBlockedFilter(val); setPage(1);
    fetchUsers(search, planFilter, val, 1);
  }

  function handlePage(pg: number) {
    setPage(pg);
    fetchUsers(search, planFilter, blockedFilter, pg);
  }

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-white mb-1">Пользователи</h1>
      <p className="text-gray-500 text-sm mb-6">Всего: {totalCount.toLocaleString("ru-RU")}</p>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Email, имя, @username"
            className="pl-8 pr-4 py-2 rounded-xl text-sm bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-gray-600 outline-none focus:border-fuchsia-500/40 w-64"
          />
        </div>
        <select value={planFilter} onChange={(e) => handlePlan(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm bg-white/[0.04] border border-white/[0.08] text-gray-300 outline-none">
          <option value="">Все планы</option>
          <option value="FREE">FREE</option>
          <option value="LITE">LITE</option>
          <option value="PLUS">PLUS</option>
          <option value="VIP">VIP</option>
        </select>
        <select value={blockedFilter} onChange={(e) => handleBlocked(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm bg-white/[0.04] border border-white/[0.08] text-gray-300 outline-none">
          <option value="">Все статусы</option>
          <option value="false">Активные</option>
          <option value="true">Заблокированные</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Пользователь</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Email</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">План</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Статус</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Регистрация</th>
              <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Действия</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-600">Загрузка...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-600">Не найдено</td></tr>
            ) : users.map((u) => {
              const plan = u.subscription?.plan ?? "FREE";
              return (
                <tr key={u.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                  className={u.isBlocked ? "opacity-50" : ""}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold"
                        style={{ background: "rgba(217,70,239,0.2)", color: "#f0abfc" }}>
                        {u.profile?.avatarUrl
                          ? <img src={u.profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                          : (u.profile?.displayName?.[0] ?? u.email[0]).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-white font-medium text-xs leading-none mb-0.5">
                          {u.profile?.displayName ?? "—"}
                          {u.role === "ADMIN" && <span className="ml-1 text-[9px] text-yellow-400 font-bold">ADMIN</span>}
                        </p>
                        <p className="text-gray-600 text-[10px]">@{u.profile?.username ?? "—"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                      style={{ color: PLAN_COLORS[plan] ?? "#6b7280", background: `${PLAN_COLORS[plan]}18` }}>
                      {plan}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${u.isBlocked ? "text-red-400" : "text-green-400"}`}
                      style={{ background: u.isBlocked ? "rgba(239,68,68,0.1)" : "rgba(74,222,128,0.1)" }}>
                      {u.isBlocked ? "Заблокирован" : "Активен"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {new Date(u.createdAt).toLocaleDateString("ru-RU")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {u.isBlocked ? (
                        <ActionBtn icon={ShieldOff} label="Разблокировать" color="#4ade80" onClick={() => doAction(u.id, "unblock")} />
                      ) : (
                        <ActionBtn icon={Shield} label="Заблокировать" color="#f87171" onClick={() => doAction(u.id, "block")} />
                      )}
                      <ActionBtn icon={Star} label="PLUS" color="#a78bfa" onClick={() => doAction(u.id, "grant_plus")} />
                      <ActionBtn icon={Crown} label="VIP" color="#f59e0b" onClick={() => doAction(u.id, "grant_vip")} />
                      <ActionBtn icon={X} label="Снять подписку" color="#6b7280" onClick={() => doAction(u.id, "revoke_sub")} />
                      <ActionBtn icon={Trash2} label="Удалить" color="#ef4444" onClick={() => setConfirmDelete(u.id)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-5">
          <button onClick={() => handlePage(page - 1)} disabled={page === 1}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
            <ChevronLeft size={16} className="text-gray-400" />
          </button>
          <span className="text-sm text-gray-500">{page} / {totalPages}</span>
          <button onClick={() => handlePage(page + 1)} disabled={page === totalPages}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: "rgba(0,0,0,0.8)" }}
          onClick={() => setConfirmDelete(null)}>
          <div className="rounded-2xl p-6 w-80 text-center" onClick={(e) => e.stopPropagation()}
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}>
            <Trash2 size={24} className="text-red-400 mx-auto mb-3" />
            <p className="text-white font-bold mb-1">Удалить аккаунт?</p>
            <p className="text-gray-500 text-sm mb-5">Это необратимо. Все данные будут удалены.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 rounded-xl text-sm text-gray-400 border border-white/10">
                Отмена
              </button>
              <button onClick={() => { doAction(confirmDelete, "delete"); setConfirmDelete(null); }}
                className="flex-1 py-2.5 rounded-xl text-sm text-white font-medium"
                style={{ background: "rgba(239,68,68,0.85)" }}>
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionBtn({ icon: Icon, label, color, onClick }: {
  icon: React.ElementType; label: string; color: string; onClick: () => void;
}) {
  return (
    <button title={label} onClick={onClick}
      className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95"
      style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
      <Icon size={11} style={{ color }} />
    </button>
  );
}
