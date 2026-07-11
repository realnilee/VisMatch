"use client";

import { useState, useTransition } from "react";
import { Search, Coins, Check, AlertCircle, Loader2 } from "lucide-react";
import { adminAddCoins } from "@/server/actions/adminCoins";

type RecentTx = {
  id: string;
  amount: number;
  description: string | null;
  createdAt: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
};

const QUICK_AMOUNTS = [50, 100, 250, 500, 1000, 2500];

export function AdminCoinsClient({ recentTransactions }: { recentTransactions: RecentTx[] }) {
  const [username, setUsername] = useState("");
  const [amount, setAmount] = useState(100);
  const [customAmount, setCustomAmount] = useState("");
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string; displayName?: string } | null>(null);
  const [recent, setRecent] = useState(recentTransactions);
  const [pending, startTransition] = useTransition();

  const finalAmount = customAmount ? parseInt(customAmount) || 0 : amount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || finalAmount <= 0) return;
    setResult(null);

    startTransition(async () => {
      const res = await adminAddCoins({
        username: username.trim().replace(/^@/, ""),
        amount: finalAmount,
        description: reason.trim() || undefined,
      });

      if (res.ok) {
        setResult({ ok: true, message: `+${finalAmount} монет начислено`, displayName: res.displayName });
        setUsername("");
        setReason("");
        setCustomAmount("");
        // Prepend to recent list
        if (res.transaction) {
          setRecent((prev) => [
            {
              id: res.transaction!.id,
              amount: res.transaction!.amount,
              description: res.transaction!.description,
              createdAt: new Date().toISOString(),
              displayName: res.displayName ?? "—",
              username: username.trim().replace(/^@/, ""),
              avatarUrl: res.avatarUrl ?? null,
            },
            ...prev.slice(0, 29),
          ]);
        }
      } else {
        setResult({ ok: false, message: res.error ?? "Ошибка" });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl p-5 space-y-4"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>

        {/* Username search */}
        <div>
          <label className="text-xs text-gray-500 uppercase tracking-wider block mb-2">Логин пользователя</label>
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
            <input
              type="text"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setResult(null); }}
              placeholder="@username или username"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm text-white placeholder:text-gray-600 outline-none"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.5)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              required
            />
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="text-xs text-gray-500 uppercase tracking-wider block mb-2">Количество монет</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {QUICK_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => { setAmount(a); setCustomAmount(""); }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                style={(!customAmount && amount === a)
                  ? { background: "linear-gradient(135deg,#D946EF,#8B5CF6)", color: "#fff" }
                  : { background: "rgba(255,255,255,0.05)", color: "#9ca3af", border: "1px solid rgba(255,255,255,0.07)" }
                }
              >
                {a.toLocaleString("ru-RU")} 🪙
              </button>
            ))}
          </div>
          <input
            type="number"
            value={customAmount}
            onChange={(e) => { setCustomAmount(e.target.value); }}
            placeholder="Своё количество..."
            min={1}
            max={999999}
            className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder:text-gray-600 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.5)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {/* Reason */}
        <div>
          <label className="text-xs text-gray-500 uppercase tracking-wider block mb-2">Причина (необязательно)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Бонус, компенсация, тест..."
            className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder:text-gray-600 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.5)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {/* Result feedback */}
        {result && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl"
            style={{
              background: result.ok ? "rgba(74,222,128,0.08)" : "rgba(239,68,68,0.08)",
              border: `1px solid ${result.ok ? "rgba(74,222,128,0.25)" : "rgba(239,68,68,0.25)"}`,
            }}>
            {result.ok
              ? <Check size={14} className="text-green-400 shrink-0" />
              : <AlertCircle size={14} className="text-red-400 shrink-0" />
            }
            <span className={`text-sm font-medium ${result.ok ? "text-green-300" : "text-red-300"}`}>
              {result.ok ? `${result.displayName} — ${result.message}` : result.message}
            </span>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={pending || !username.trim() || finalAmount <= 0}
          className="w-full py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
        >
          {pending ? <Loader2 size={15} className="animate-spin" /> : <Coins size={15} />}
          {pending ? "Начисляю…" : `Начислить ${finalAmount.toLocaleString("ru-RU")} монет`}
        </button>
      </form>

      {/* Recent transactions */}
      {recent.length > 0 && (
        <div className="rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-5 py-3 border-b"
            style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
            <p className="text-sm font-semibold text-white">История начислений</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                {["Пользователь", "Начислено", "Причина", "Дата"].map((h) => (
                  <th key={h} className="text-left px-5 py-2 text-xs text-gray-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recent.map((tx) => (
                <tr key={tx.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {tx.avatarUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={tx.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                        : <div className="w-7 h-7 rounded-full bg-fuchsia-900/40 shrink-0 flex items-center justify-center text-xs text-fuchsia-400 font-bold">
                            {tx.displayName[0]}
                          </div>
                      }
                      <div className="min-w-0">
                        <p className="text-white text-xs font-medium truncate">{tx.displayName}</p>
                        <p className="text-gray-600 text-[10px] truncate">@{tx.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-green-400 font-bold text-xs">+{tx.amount.toLocaleString("ru-RU")} 🪙</span>
                  </td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{tx.description ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600 text-xs">
                    {new Date(tx.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
