"use client";

import { useState } from "react";
import { Flag, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

type ReportRow = {
  id: string;
  reason: string;
  comment: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  reporter: { id: string; profile: { displayName: string; username: string; avatarUrl: string | null } | null };
  target: { id: string; isBlocked: boolean; profile: { displayName: string; username: string; avatarUrl: string | null; trustScore: number | null } | null };
};

const REASON_LABELS: Record<string, string> = {
  fake_profile: "Фейк",
  underage: "Несовершеннолетний",
  spam: "Спам",
  harassment: "Оскорбления",
  scam: "Мошенничество",
  inappropriate_photo: "Неприем. фото",
  other: "Другое",
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Открыта",
  IN_REVIEW: "На рассмотрении",
  RESOLVED: "Решена",
  REJECTED: "Отклонена",
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: "rgba(217,70,239,0.25)",
  IN_REVIEW: "rgba(251,191,36,0.25)",
  RESOLVED: "rgba(74,222,128,0.2)",
  REJECTED: "rgba(239,68,68,0.2)",
};

type Props = {
  initialReports: ReportRow[];
  initialTotal: number;
  initialPages: number;
  initialStatus: string;
};

export function ReportsClient({ initialReports, initialTotal, initialPages, initialStatus }: Props) {
  const [reports, setReports] = useState<ReportRow[]>(initialReports);
  const [total, setTotal] = useState(initialTotal);
  const [pages, setPages] = useState(initialPages);
  const [filterStatus, setFilterStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function fetchPage(status: string, p: number) {
    const params = new URLSearchParams({ page: String(p) });
    if (status) params.set("status", status);
    const res = await fetch(`/api/admin/reports?${params}`);
    const data = await res.json();
    setReports(data.reports ?? []);
    setTotal(data.total ?? 0);
    setPages(data.pages ?? 1);
    setPage(p);
  }

  async function handleStatusChange(newStatus: string) {
    setFilterStatus(newStatus);
    await fetchPage(newStatus, 1);
  }

  async function handleAction(reportId: string, action: "IN_REVIEW" | "RESOLVED" | "REJECTED") {
    setLoadingId(reportId);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, status: action }),
      });
      if (res.ok) await fetchPage(filterStatus, page);
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {["", "OPEN", "IN_REVIEW", "RESOLVED", "REJECTED"].map((s) => (
          <button
            key={s}
            onClick={() => handleStatusChange(s)}
            className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            style={
              filterStatus === s
                ? { background: "linear-gradient(135deg,rgba(217,70,239,0.35),rgba(139,92,246,0.35))", border: "1px solid rgba(217,70,239,0.5)", color: "#f0abfc" }
                : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af" }
            }
          >
            {s ? STATUS_LABELS[s] : "Все"} {s === filterStatus ? `· ${total}` : ""}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="vm-card rounded-2xl overflow-hidden">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-600">
            <Flag size={28} />
            <p className="text-sm">Жалоб нет</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  {["Жалобщик", "На кого", "Причина", "Комментарий", "Статус", "Дата", "Действия"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[11px] text-gray-500 uppercase tracking-wider font-medium whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr
                    key={r.id}
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    className="hover:bg-white/2 transition-colors"
                  >
                    {/* Reporter */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a href={`/users/${r.reporter.id}`} target="_blank" rel="noreferrer"
                        className="text-white hover:text-fuchsia-400 transition-colors font-medium text-xs">
                        {r.reporter.profile?.displayName ?? r.reporter.id}
                      </a>
                    </td>

                    {/* Target */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a href={`/users/${r.target.id}`} target="_blank" rel="noreferrer"
                        className="text-white hover:text-fuchsia-400 transition-colors font-medium text-xs">
                        {r.target.profile?.displayName ?? r.target.id}
                      </a>
                      {r.target.profile?.trustScore != null && (
                        <span className="ml-1.5 text-[10px] text-gray-500">TS:{r.target.profile.trustScore}</span>
                      )}
                      {r.target.isBlocked && (
                        <span className="ml-1.5 text-[10px] text-red-400">заблок.</span>
                      )}
                    </td>

                    {/* Reason */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs text-gray-300">{REASON_LABELS[r.reason] ?? r.reason}</span>
                    </td>

                    {/* Comment */}
                    <td className="px-4 py-3 max-w-[200px]">
                      <p className="text-xs text-gray-500 truncate">{r.comment ?? "—"}</p>
                    </td>

                    {/* Status badge */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{ background: STATUS_COLORS[r.status] ?? "rgba(255,255,255,0.08)", color: "#e5e7eb" }}
                      >
                        {STATUS_LABELS[r.status] ?? r.status}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[11px] text-gray-500">
                        {new Date(r.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {loadingId === r.id ? (
                        <Loader2 size={14} className="text-gray-500 animate-spin" />
                      ) : r.status === "OPEN" || r.status === "IN_REVIEW" ? (
                        <div className="flex items-center gap-1.5">
                          {r.status === "OPEN" && (
                            <button
                              onClick={() => handleAction(r.id, "IN_REVIEW")}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
                              style={{ background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.3)", color: "#fbbf24" }}
                            >
                              Рассмотреть
                            </button>
                          )}
                          <button
                            onClick={() => handleAction(r.id, "RESOLVED")}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
                            style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80" }}
                          >
                            Решена
                          </button>
                          <button
                            onClick={() => handleAction(r.id, "REJECTED")}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
                            style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" }}
                          >
                            Отклонить
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => fetchPage(filterStatus, page - 1)}
            disabled={page <= 1}
            className="w-8 h-8 flex items-center justify-center rounded-full disabled:opacity-30 transition-colors hover:bg-white/5"
          >
            <ChevronLeft size={16} className="text-gray-400" />
          </button>
          <span className="text-sm text-gray-400">{page} / {pages}</span>
          <button
            onClick={() => fetchPage(filterStatus, page + 1)}
            disabled={page >= pages}
            className="w-8 h-8 flex items-center justify-center rounded-full disabled:opacity-30 transition-colors hover:bg-white/5"
          >
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      )}
    </div>
  );
}
