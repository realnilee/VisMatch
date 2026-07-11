import { db } from "@/lib/db";
import { Users, Heart, MessageCircle, UserCheck, Activity, Flag } from "lucide-react";

export default async function AdminAnalyticsPage() {
  const now = new Date();
  const h24Ago = new Date(now.getTime() - 86_400_000);
  const d7Ago  = new Date(now.getTime() - 7 * 86_400_000);

  const [totalUsers, activeToday, newThisWeek, totalMatches, totalMessages, openReports] =
    await Promise.all([
      db.user.count(),
      db.profile.count({ where: { lastSeen: { gte: h24Ago } } }),
      db.user.count({ where: { createdAt: { gte: d7Ago } } }),
      db.match.count(),
      db.message.count(),
      db.report.count({ where: { status: "OPEN" } }),
    ]);

  const STATS = [
    { label: "Всего пользователей",  value: totalUsers,   icon: Users,           color: "#D946EF" },
    { label: "Активны за 24 ч",      value: activeToday,  icon: Activity,        color: "#10B981" },
    { label: "Новых за 7 дней",      value: newThisWeek,  icon: UserCheck,       color: "#8B5CF6" },
    { label: "Мэтчей всего",         value: totalMatches, icon: Heart,           color: "#F43F5E" },
    { label: "Сообщений всего",      value: totalMessages,icon: MessageCircle,   color: "#3B82F6" },
    { label: "Открытых жалоб",       value: openReports,  icon: Flag,            color: "#F59E0B" },
  ];

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-xl font-bold text-white mb-1">Аналитика</h1>
      <p className="text-gray-500 text-sm mb-8">Ключевые показатели платформы</p>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {STATS.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl p-5"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Icon size={15} style={{ color }} />
              <span className="text-gray-400 text-xs leading-tight">{label}</span>
            </div>
            <p
              className="text-3xl font-bold"
              style={{ color }}
            >
              {value.toLocaleString("ru-RU")}
            </p>
          </div>
        ))}
      </div>

      <p className="text-gray-700 text-xs mt-6">
        Данные актуальны на момент открытия страницы. Обновляются при перезагрузке.
      </p>
    </div>
  );
}
