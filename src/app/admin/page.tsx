import { db } from "@/lib/db";
import { Users, Wifi, UserPlus, Heart, MessageCircle, Video, TrendingUp } from "lucide-react";
import { AdminActivityChart } from "./AdminActivityChart";

export default async function AdminDashboard() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Build last-7-days date range for chart
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const [
    totalUsers,
    onlineUsers,
    todayUsers,
    totalLikes,
    totalMatches,
    totalMessages,
    totalCalls,
    weeklyRegs,
  ] = await Promise.all([
    db.user.count(),
    db.profile.count({ where: { isOnline: true } }),
    db.user.count({ where: { createdAt: { gte: todayStart } } }),
    db.like.count(),
    db.match.count(),
    db.message.count(),
    db.rouletteUsage.count(),
    Promise.all(
      days.map((d) => {
        const next = new Date(d);
        next.setDate(next.getDate() + 1);
        return db.user.count({ where: { createdAt: { gte: d, lt: next } } });
      })
    ),
  ]);

  const stats = [
    { label: "Всего пользователей", value: totalUsers, icon: Users, color: "#D946EF" },
    { label: "Онлайн сейчас", value: onlineUsers, icon: Wifi, color: "#4ade80" },
    { label: "Регистраций сегодня", value: todayUsers, icon: UserPlus, color: "#60a5fa" },
    { label: "Лайков всего", value: totalLikes, icon: Heart, color: "#f472b6" },
    { label: "Мэтчей", value: totalMatches, icon: TrendingUp, color: "#a78bfa" },
    { label: "Сообщений", value: totalMessages, icon: MessageCircle, color: "#34d399" },
    { label: "Звонков", value: totalCalls, icon: Video, color: "#fb923c" },
  ];

  const chartData = days.map((d, i) => ({
    label: d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
    value: weeklyRegs[i],
  }));

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
      <p className="text-gray-500 text-sm mb-8">Сводка активности платформы</p>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl p-4"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${color}18` }}>
                <Icon size={14} style={{ color }} />
              </div>
              <span className="text-xs text-gray-500">{label}</span>
            </div>
            <p className="text-2xl font-bold text-white">{value.toLocaleString("ru-RU")}</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-2xl p-6"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <p className="text-sm font-semibold text-white mb-5">Регистрации за 7 дней</p>
        <AdminActivityChart data={chartData} />
      </div>
    </div>
  );
}
