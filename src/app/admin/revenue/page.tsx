import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { TrendingUp, Users, Coins, Crown, Flame } from "lucide-react";

function formatRub(kopecks: number) {
  return `${(kopecks / 100).toLocaleString("ru-RU")}₽`;
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-2xl p-5 flex flex-col gap-1"
      style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}>
      <p className="text-xs text-gray-600 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-bold" style={{ color: color ?? "#ffffff" }}>{value}</p>
      {sub && <p className="text-xs text-gray-600">{sub}</p>}
    </div>
  );
}

export default async function RevenuePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as { role?: string }).role !== "ADMIN") redirect("/feed");

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600_000);

  const [
    totalRevenue,
    monthRevenue,
    subRevenue,
    coinRevenue,
    activeSubscriptions,
    subsByPlan,
    recentPayments,
    totalUsers,
    payingUsers,
    coinBalanceSum,
  ] = await Promise.all([
    // Total succeeded revenue (kopecks)
    db.payment.aggregate({
      where: { status: "SUCCEEDED" },
      _sum: { amount: true },
    }),
    // This month
    db.payment.aggregate({
      where: { status: "SUCCEEDED", createdAt: { gte: startOfMonth } },
      _sum: { amount: true },
    }),
    // Subscription revenue
    db.payment.aggregate({
      where: { status: "SUCCEEDED", type: "SUBSCRIPTION" },
      _sum: { amount: true },
    }),
    // Coin revenue
    db.payment.aggregate({
      where: { status: "SUCCEEDED", type: "COINS" },
      _sum: { amount: true },
    }),
    // Active paid subscriptions
    db.subscription.count({ where: { isActive: true, plan: { not: "FREE" } } }),
    // Subs by plan
    db.subscription.groupBy({
      by: ["plan"],
      where: { isActive: true },
      _count: { _all: true },
    }),
    // Recent payments
    db.payment.findMany({
      where: { status: "SUCCEEDED" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, type: true, amount: true, description: true, createdAt: true,
        user: { select: { profile: { select: { displayName: true, avatarUrl: true } } } },
      },
    }),
    // Total users
    db.user.count({ where: { isBot: false } }),
    // Paying users (have at least 1 SUCCEEDED payment)
    db.payment.groupBy({
      by: ["userId"],
      where: { status: "SUCCEEDED" },
      _count: { _all: true },
    }).then((r) => r.length),
    // Total coins in circulation
    db.coinBalance.aggregate({ _sum: { balance: true } }),
  ]);

  const mrr = (monthRevenue._sum.amount ?? 0) / 100;
  const arpu = payingUsers > 0 ? (totalRevenue._sum.amount ?? 0) / 100 / payingUsers : 0;
  const conversionRate = totalUsers > 0 ? ((payingUsers / totalUsers) * 100).toFixed(1) : "0";

  const planColors: Record<string, string> = {
    FREE: "#6b7280", PLUS: "#e879f9", VIP: "#fbbf24", LITE: "#60a5fa",
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <TrendingUp size={20} className="text-fuchsia-400" />
        <h1 className="text-xl font-bold text-white">Revenue</h1>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="MRR (этот месяц)"
          value={`${mrr.toLocaleString("ru-RU")}₽`}
          color="#e879f9"
        />
        <StatCard
          label="Всего выручки"
          value={formatRub(totalRevenue._sum.amount ?? 0)}
          color="#4ade80"
        />
        <StatCard
          label="ARPU"
          value={`${arpu.toFixed(0)}₽`}
          sub={`${payingUsers} платящих пользователей`}
        />
        <StatCard
          label="Конверсия"
          value={`${conversionRate}%`}
          sub={`${totalUsers} всего пользователей`}
        />
      </div>

      {/* Revenue breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl p-5" style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}>
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-4">Активные подписки</p>
          <p className="text-2xl font-bold text-white mb-3">{activeSubscriptions}</p>
          <div className="space-y-2">
            {subsByPlan.map((s) => (
              <div key={s.plan} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: planColors[s.plan] ?? "#6b7280" }} />
                  <span className="text-xs text-gray-400">{s.plan}</span>
                </div>
                <span className="text-xs text-white font-medium">{s._count._all}</span>
              </div>
            ))}
          </div>
        </div>

        <StatCard
          label="Выручка подписки"
          value={formatRub(subRevenue._sum.amount ?? 0)}
          sub="PLUS + VIP"
          color="#e879f9"
        />

        <StatCard
          label="Выручка монеты"
          value={formatRub(coinRevenue._sum.amount ?? 0)}
          sub={`${(coinBalanceSum._sum.balance ?? 0).toLocaleString("ru-RU")} монет в обращении`}
          color="#fbbf24"
        />
      </div>

      {/* Recent payments table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="px-5 py-4 border-b border-white/[0.06]">
          <p className="text-sm font-semibold text-white">Последние платежи</p>
        </div>
        {recentPayments.length === 0 ? (
          <p className="text-gray-600 text-sm text-center py-8">Нет платежей</p>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {recentPayments.map((p) => (
              <div key={p.id} className="px-5 py-3 flex items-center gap-4">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: p.type === "SUBSCRIPTION" ? "rgba(217,70,239,0.12)" : "rgba(245,158,11,0.12)" }}>
                  {p.type === "SUBSCRIPTION" ? <Crown size={13} className="text-fuchsia-400" /> : <Coins size={13} className="text-yellow-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">
                    {p.user.profile?.displayName ?? "Unknown"}
                  </p>
                  <p className="text-xs text-gray-600 truncate">{p.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-green-400">{formatRub(p.amount)}</p>
                  <p className="text-[10px] text-gray-700">
                    {new Date(p.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
