import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import Image from "next/image";
import { Send, ArrowLeft } from "lucide-react";

export const metadata = { title: "Отправленные подарки — VisMatch" };

export default async function SentGiftsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const gifts = await db.userGift.findMany({
    where: { senderId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      message: true,
      matchId: true,
      gift: { select: { name: true, emoji: true, imageUrl: true, price: true } },
      receiver: {
        select: {
          id: true,
          profile: { select: { displayName: true, avatarUrl: true } },
        },
      },
    },
  });

  const totalSpent = gifts.reduce((sum, g) => sum + g.gift.price, 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/wallet"
          className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="flex items-center gap-2">
          <Send size={18} className="text-fuchsia-400" />
          <h1 className="text-lg font-bold text-white">Отправленные подарки</h1>
          {gifts.length > 0 && (
            <span className="text-xs text-gray-500 font-medium">· {gifts.length}</span>
          )}
        </div>
      </div>

      {gifts.length > 0 && (
        <div
          className="rounded-2xl px-5 py-4 mb-5 flex items-center justify-between"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <p className="text-sm text-gray-400">Всего потрачено</p>
          <p className="text-lg font-bold text-fuchsia-400">{totalSpent} монет</p>
        </div>
      )}

      {gifts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
            style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.15)" }}
          >
            🎁
          </div>
          <p className="text-gray-500 text-sm text-center">
            Ты ещё не отправлял(а) подарков.<br />Порадуй кого-нибудь!
          </p>
          <Link
            href="/shop"
            className="text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors"
          >
            Купить монеты
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {gifts.map((g, i) => {
            const receiver = g.receiver.profile;
            const date = new Date(g.createdAt);
            return (
              <div
                key={g.id}
                className="rounded-2xl p-4 flex items-center gap-4"
                style={{
                  background: "#0D0D1A",
                  border: "1px solid rgba(255,255,255,0.06)",
                  animationDelay: `${i * 40}ms`,
                }}
              >
                {/* Gift emoji / image */}
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0"
                  style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.12)" }}
                >
                  {g.gift.imageUrl ? (
                    <Image
                      src={g.gift.imageUrl}
                      alt={g.gift.name}
                      width={40}
                      height={40}
                      className="object-contain"
                    />
                  ) : (
                    g.gift.emoji
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="text-sm font-semibold text-white truncate">{g.gift.name}</p>
                    <span className="text-xs text-fuchsia-400 shrink-0">−{g.gift.price} монет</span>
                  </div>

                  {/* Receiver */}
                  {g.matchId ? (
                    <Link
                      href={`/matches/${g.matchId}`}
                      className="flex items-center gap-1.5 group"
                    >
                      {receiver?.avatarUrl && (
                        <Image
                          src={receiver.avatarUrl}
                          alt={receiver.displayName ?? ""}
                          width={16}
                          height={16}
                          className="w-4 h-4 rounded-full object-cover"
                        />
                      )}
                      <span className="text-xs text-gray-400 group-hover:text-fuchsia-400 transition-colors truncate">
                        для {receiver?.displayName ?? "Аноним"}
                      </span>
                    </Link>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {receiver?.avatarUrl && (
                        <Image
                          src={receiver.avatarUrl}
                          alt={receiver.displayName ?? ""}
                          width={16}
                          height={16}
                          className="w-4 h-4 rounded-full object-cover"
                        />
                      )}
                      <span className="text-xs text-gray-400 truncate">
                        для {receiver?.displayName ?? "Аноним"}
                      </span>
                    </div>
                  )}

                  {g.message && (
                    <p className="text-xs text-gray-500 mt-1 italic truncate">«{g.message}»</p>
                  )}
                </div>

                {/* Date */}
                <div className="text-right shrink-0">
                  <p className="text-[10px] text-gray-600">
                    {date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
                  </p>
                  <p className="text-[10px] text-gray-700">
                    {date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
