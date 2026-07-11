import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { resolvePlan } from "@/lib/profile-utils";
import { Coins, Crown, ArrowUpRight, ArrowDownLeft, Gift, ShoppingBag, Zap } from "lucide-react";
import Link from "next/link";

function formatDate(d: Date) {
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function formatRub(kopecks: number) {
  return `${(kopecks / 100).toLocaleString("ru-RU")}₽`;
}

type TxType = "PURCHASE" | "GIFT_SENT" | "REFUND" | "BONUS" | "ADMIN";

const TX_ICONS: Record<TxType, React.ReactNode> = {
  PURCHASE:  <ArrowUpRight size={13} className="text-green-400" />,
  GIFT_SENT: <Gift size={13} className="text-fuchsia-400" />,
  REFUND:    <ArrowDownLeft size={13} className="text-blue-400" />,
  BONUS:     <Zap size={13} className="text-yellow-400" />,
  ADMIN:     <ShoppingBag size={13} className="text-gray-400" />,
};

export default async function WalletPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [user, coinTxs, payments, giftsSent] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        coinBalance: { select: { balance: true } },
        subscription: { select: { plan: true, isActive: true, endDate: true, isLifetime: true, startDate: true } },
        profile: { select: { displayName: true } },
      },
    }),
    db.coinTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, amount: true, type: true, description: true, createdAt: true },
    }),
    db.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, type: true, amount: true, status: true, description: true, createdAt: true, metadata: true },
    }),
    db.userGift.findMany({
      where: { senderId: userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true, createdAt: true, message: true,
        gift: { select: { name: true, emoji: true, price: true } },
        receiver: { select: { id: true, profile: { select: { displayName: true } } } },
      },
    }),
  ]);

  if (!user) redirect("/login");

  const plan = resolvePlan(user.subscription ?? null);
  const balance = user.coinBalance?.balance ?? 0;
  const sub = user.subscription;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto px-4 py-5 pb-24 sm:pb-8 space-y-4">

        <h1 className="text-xl font-bold text-white">Кошелёк</h1>

        {/* Balance cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Coins */}
          <div className="rounded-2xl p-4 flex flex-col gap-1"
            style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.1),rgba(139,92,246,0.07))", border: "1px solid rgba(217,70,239,0.25)" }}>
            <div className="flex items-center gap-1.5 text-xs text-fuchsia-400 mb-1">
              <Coins size={12} /> Монеты
            </div>
            <p className="text-2xl font-bold text-white">{balance.toLocaleString("ru-RU")}</p>
            <Link href="/shop" className="text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors mt-1">
              Пополнить →
            </Link>
          </div>

          {/* Subscription */}
          <div className="rounded-2xl p-4 flex flex-col gap-1"
            style={{
              background: plan !== "FREE"
                ? "linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.07))"
                : "#0D0D1A",
              border: plan !== "FREE"
                ? "1px solid rgba(245,158,11,0.25)"
                : "1px solid rgba(255,255,255,0.06)",
            }}>
            <div className="flex items-center gap-1.5 text-xs text-yellow-400 mb-1">
              <Crown size={12} /> Подписка
            </div>
            <p className="text-lg font-bold text-white">{plan}</p>
            {plan !== "FREE" && sub?.endDate && !sub.isLifetime && (
              <p className="text-xs text-gray-500">
                до {new Date(sub.endDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
              </p>
            )}
            {plan === "FREE" && (
              <Link href="/premium" className="text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors mt-1">
                Улучшить →
              </Link>
            )}
          </div>
        </div>

        {/* Payment history */}
        {payments.length > 0 && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">История платежей</p>
            <div className="space-y-3">
              {payments.map((p) => {
                const meta = JSON.parse(p.metadata) as Record<string, string>;
                return (
                  <div key={p.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: p.status === "SUCCEEDED"
                          ? "rgba(16,185,129,0.12)"
                          : p.status === "CANCELED"
                          ? "rgba(239,68,68,0.1)"
                          : "rgba(234,179,8,0.1)",
                      }}>
                      {p.type === "SUBSCRIPTION" ? <Crown size={13} className="text-fuchsia-400" /> : <Coins size={13} className="text-yellow-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{p.description ?? p.type}</p>
                      <p className="text-xs text-gray-600">{formatDate(new Date(p.createdAt))}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold"
                        style={{ color: p.status === "SUCCEEDED" ? "#4ade80" : p.status === "CANCELED" ? "#f87171" : "#fbbf24" }}>
                        {formatRub(p.amount)}
                      </p>
                      <p className="text-[10px] text-gray-600">
                        {p.status === "SUCCEEDED" ? "оплачено" : p.status === "CANCELED" ? "отменён" : "ожидает"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Coin transactions */}
        {coinTxs.length > 0 && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Транзакции монет</p>
            <div className="space-y-3">
              {coinTxs.map((tx) => (
                <div key={tx.id} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: "rgba(217,70,239,0.1)" }}>
                    {TX_ICONS[tx.type as TxType] ?? <Coins size={12} className="text-gray-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-300 truncate">{tx.description ?? tx.type}</p>
                    <p className="text-xs text-gray-600">{formatDate(new Date(tx.createdAt))}</p>
                  </div>
                  <span className={`text-sm font-semibold shrink-0 ${tx.type === "GIFT_SENT" ? "text-red-400" : "text-green-400"}`}>
                    {tx.type === "GIFT_SENT" ? "-" : "+"}{tx.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sent gifts */}
        {giftsSent.length > 0 && (
          <div className="vm-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Отправленные подарки</p>
              <Link href="/gifts/sent" className="text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
                Все →
              </Link>
            </div>
            <div className="space-y-3">
              {giftsSent.map((g) => (
                <div key={g.id} className="flex items-center gap-3">
                  <span className="text-2xl leading-none">{g.gift.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium">{g.gift.name}</p>
                    <p className="text-xs text-gray-500">
                      для {g.receiver.profile?.displayName ?? "?"} · {formatDate(new Date(g.createdAt))}
                    </p>
                  </div>
                  <span className="text-sm text-red-400 font-semibold shrink-0">-{g.gift.price}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick links to gift pages */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/gifts/received"
            className="rounded-xl p-3 flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <Gift size={15} className="text-fuchsia-400" />
            Полученные подарки
          </Link>
          <Link
            href="/gifts/sent"
            className="rounded-xl p-3 flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <Gift size={15} className="text-yellow-400" />
            Отправленные
          </Link>
        </div>

        {payments.length === 0 && coinTxs.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Coins size={36} className="text-gray-700" />
            <p className="text-gray-600 text-sm">История пуста</p>
            <Link href="/shop" className="text-fuchsia-400 text-sm hover:text-fuchsia-300 transition-colors">
              Перейти в магазин →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
