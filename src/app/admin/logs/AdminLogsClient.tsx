"use client";

import { useState } from "react";
import { Search, Trash2, ChevronDown, ChevronRight } from "lucide-react";

type Log = {
  id: string; message: string; route: string | null;
  statusCode: number | null; createdAt: string | Date; stack: string | null;
  user: { email: string; profile: { username: string } | null } | null;
};

export function AdminLogsClient({ initialLogs, total }: { initialLogs: Log[]; total: number }) {
  const [logs, setLogs] = useState<Log[]>(initialLogs);
  const [search, setSearch] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(total);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const pageSize = 30;
  const totalPages = Math.ceil(totalCount / pageSize);

  async function fetchLogs(s: string, r: string, pg: number) {
    const params = new URLSearchParams();
    if (s) params.set("search", s);
    if (r) params.set("route", r);
    params.set("page", String(pg));
    const res = await fetch(`/api/admin/logs?${params}`);
    const data = await res.json();
    setLogs(data.logs);
    setTotalCount(data.total);
  }

  async function deleteLog(logId: string) {
    await fetch("/api/admin/logs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId }),
    });
    fetchLogs(search, routeFilter, page);
  }

  async function clearAll() {
    if (!confirm("Удалить все логи?")) return;
    await fetch("/api/admin/logs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logId: "all" }),
    });
    fetchLogs("", "", 1);
    setSearch(""); setRouteFilter(""); setPage(1);
  }

  const statusColor = (code: number | null) => {
    if (!code) return "#6b7280";
    if (code >= 500) return "#f87171";
    if (code >= 400) return "#fb923c";
    return "#4ade80";
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold text-white">Логи ошибок</h1>
        {totalCount > 0 && (
          <button onClick={clearAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-red-400 hover:bg-red-500/10 transition-colors border border-red-500/20">
            <Trash2 size={11} /> Очистить все
          </button>
        )}
      </div>
      <p className="text-gray-500 text-sm mb-6">Записей: {totalCount}</p>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); fetchLogs(e.target.value, routeFilter, 1); }}
            placeholder="Поиск по сообщению"
            className="pl-8 pr-4 py-2 rounded-xl text-sm bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-gray-600 outline-none focus:border-fuchsia-500/40 w-60" />
        </div>
        <input value={routeFilter} onChange={(e) => { setRouteFilter(e.target.value); setPage(1); fetchLogs(search, e.target.value, 1); }}
          placeholder="Фильтр по маршруту"
          className="px-4 py-2 rounded-xl text-sm bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-gray-600 outline-none focus:border-fuchsia-500/40 w-48" />
      </div>

      {/* Logs list */}
      <div className="space-y-2">
        {logs.length === 0 ? (
          <div className="text-center py-16 text-gray-600">Ошибок не найдено</div>
        ) : logs.map((log) => (
          <div key={log.id} className="rounded-xl overflow-hidden"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            {/* Header row */}
            <div className="flex items-center gap-3 px-4 py-3">
              <button onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
                {expandedId === log.id
                  ? <ChevronDown size={14} />
                  : <ChevronRight size={14} />}
              </button>

              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded shrink-0"
                style={{ color: statusColor(log.statusCode), background: `${statusColor(log.statusCode)}18` }}>
                {log.statusCode ?? "?"}
              </span>

              <span className="text-xs text-gray-300 font-mono truncate flex-1">{log.message}</span>

              <div className="flex items-center gap-3 shrink-0">
                {log.route && <span className="text-[10px] text-gray-600 font-mono">{log.route}</span>}
                {log.user && <span className="text-[10px] text-gray-600">{log.user.email}</span>}
                <span className="text-[10px] text-gray-700">
                  {new Date(log.createdAt).toLocaleString("ru-RU")}
                </span>
                <button onClick={() => deleteLog(log.id)}
                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-red-500/10 transition-colors">
                  <Trash2 size={10} className="text-red-500" />
                </button>
              </div>
            </div>

            {/* Stack trace */}
            {expandedId === log.id && log.stack && (
              <div className="px-4 pb-3 pt-0 border-t border-white/[0.04]">
                <pre className="text-[10px] text-gray-500 font-mono whitespace-pre-wrap overflow-x-auto max-h-48 overflow-y-auto leading-relaxed">
                  {log.stack}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-5">
          <button onClick={() => { setPage(page - 1); fetchLogs(search, routeFilter, page - 1); }} disabled={page === 1}
            className="px-3 py-1.5 rounded-lg text-sm text-gray-400 disabled:opacity-30 hover:bg-white/5">
            ← Назад
          </button>
          <span className="text-sm text-gray-500">{page} / {totalPages}</span>
          <button onClick={() => { setPage(page + 1); fetchLogs(search, routeFilter, page + 1); }} disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg text-sm text-gray-400 disabled:opacity-30 hover:bg-white/5">
            Вперёд →
          </button>
        </div>
      )}
    </div>
  );
}
