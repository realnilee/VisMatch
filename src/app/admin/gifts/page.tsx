import { db } from "@/lib/db";

export default async function AdminGiftsPage() {
  const [totalGifts, totalTx, topGiftsRaw, topSendersRaw, catalog] = await Promise.all([
    db.userGift.count(),
    db.coinTransaction.aggregate({
      where: { type: "GIFT_SENT" },
      _sum: { amount: true },
    }),
    db.userGift.groupBy({
      by: ["giftId"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    db.coinTransaction.groupBy({
      by: ["userId"],
      where: { type: "GIFT_SENT" },
      _sum: { amount: true },
      orderBy: { _sum: { amount: "asc" } },
      take: 10,
    }),
    db.gift.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, emoji: true, price: true, slug: true, isActive: true } }),
  ]);

  const giftIds = topGiftsRaw.map((g) => g.giftId);
  const giftsInfo = await db.gift.findMany({ where: { id: { in: giftIds } }, select: { id: true, name: true, emoji: true, price: true } });
  const giftsMap = Object.fromEntries(giftsInfo.map((g) => [g.id, g]));

  const senderIds = topSendersRaw.map((s) => s.userId);
  const sendersInfo = await db.profile.findMany({ where: { userId: { in: senderIds } }, select: { userId: true, displayName: true, avatarUrl: true } });
  const sendersMap = Object.fromEntries(sendersInfo.map((s) => [s.userId, s]));

  const topGifts = topGiftsRaw.map((g) => ({ ...giftsMap[g.giftId], count: g._count.id }));
  const topSenders = topSendersRaw.map((s) => ({
    profile: sendersMap[s.userId] ?? null,
    userId: s.userId,
    coinsSpent: Math.abs(s._sum.amount ?? 0),
  }));

  const totalCoinsSpent = Math.abs(totalTx._sum.amount ?? 0);

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <h1 className="text-xl font-bold text-white">Подарки</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Всего подарков", value: totalGifts.toLocaleString("ru-RU") },
          { label: "Монет потрачено", value: `${totalCoinsSpent.toLocaleString("ru-RU")} 🪙` },
          { label: "Позиций в каталоге", value: catalog.length },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl p-4"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className="text-xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Top gifts */}
        <div className="rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
            <p className="text-sm font-semibold text-white">ТОП подарков</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <th className="text-left px-4 py-2 text-xs text-gray-500 font-medium">Подарок</th>
                <th className="text-right px-4 py-2 text-xs text-gray-500 font-medium">Кол-во</th>
                <th className="text-right px-4 py-2 text-xs text-gray-500 font-medium">Цена</th>
              </tr>
            </thead>
            <tbody>
              {topGifts.map((g, i) => g && (
                <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-4 py-2.5 text-gray-300">
                    <span className="mr-2">{g.emoji}</span>{g.name}
                  </td>
                  <td className="px-4 py-2.5 text-right text-white font-semibold">{g.count}</td>
                  <td className="px-4 py-2.5 text-right text-fuchsia-400 text-xs">{g.price} 🪙</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Top senders */}
        <div className="rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
            <p className="text-sm font-semibold text-white">Самые щедрые пользователи</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <th className="text-left px-4 py-2 text-xs text-gray-500 font-medium">Пользователь</th>
                <th className="text-right px-4 py-2 text-xs text-gray-500 font-medium">Потрачено</th>
              </tr>
            </thead>
            <tbody>
              {topSenders.map((s, i) => (
                <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <td className="px-4 py-2.5 text-gray-300">
                    {s.profile?.displayName ?? s.userId.slice(0, 8)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-fuchsia-400 font-semibold text-xs">{s.coinsSpent.toLocaleString("ru-RU")} 🪙</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catalog */}
      <div className="rounded-2xl overflow-hidden"
        style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
          <p className="text-sm font-semibold text-white">Каталог подарков</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              {["Подарок", "Slug", "Цена", "Статус"].map((h) => (
                <th key={h} className="text-left px-4 py-2 text-xs text-gray-500 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {catalog.map((g) => (
              <tr key={g.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <td className="px-4 py-2.5 text-gray-200">
                  <span className="mr-2">{g.emoji}</span>{g.name}
                </td>
                <td className="px-4 py-2.5 text-gray-500 font-mono text-xs">{g.slug}</td>
                <td className="px-4 py-2.5 text-fuchsia-400 text-xs font-semibold">{g.price} 🪙</td>
                <td className="px-4 py-2.5">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${g.isActive ? "text-green-400" : "text-gray-600"}`}
                    style={{ background: g.isActive ? "rgba(74,222,128,0.12)" : "rgba(255,255,255,0.05)" }}>
                    {g.isActive ? "Активен" : "Скрыт"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
