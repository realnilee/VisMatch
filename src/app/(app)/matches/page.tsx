import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Heart, MessageCircle, UserPlus, Sparkles } from "lucide-react";
import Link from "next/link";

export default async function MatchesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}
          >
            <Heart size={32} className="text-fuchsia-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Зарегистрируйтесь, чтобы получать мэтчи</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              Лайкайте анкеты в ленте — когда лайкнут в ответ,<br />мэтч появится здесь
            </p>
          </div>
          <ul className="w-full max-w-xs space-y-2 text-left">
            {["Ставь лайки и получай мэтчи", "Суперлайки для особенных", "Реальный чат без ограничений"].map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm text-gray-300">
                <Sparkles size={13} className="text-fuchsia-400 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5 w-full max-w-xs">
            <Link
              href="/register"
              className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <UserPlus size={16} />
              Зарегистрироваться
            </Link>
            <Link
              href="/login"
              className="w-full py-3 rounded-2xl text-gray-400 text-sm font-medium text-center transition-colors hover:text-white"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              Уже есть аккаунт
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const userId = session.user.id;

  const matches = await db.match.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    select: {
      id: true,
      createdAt: true,
      userAId: true,
      userBId: true,
      userA: { select: { id: true, email: true, profile: { select: { displayName: true, avatarUrl: true, isOnline: true } } } },
      userB: { select: { id: true, email: true, profile: { select: { displayName: true, avatarUrl: true, isOnline: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true, senderId: true, createdAt: true, isRead: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (matches.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto overscroll-contain">
      <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}
        >
          <Heart size={32} className="text-fuchsia-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Мэтчей пока нет</h1>
          <p className="text-gray-400 text-sm">Иди в ленту и лайкай — когда лайкнут в ответ, мэтч появится здесь</p>
        </div>
        <Link href="/feed" className="vm-gradient-btn text-white text-sm font-semibold px-6 py-2.5 rounded-full">
          В ленту
        </Link>
      </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain">
    <div className="max-w-md mx-auto px-4 py-6 pb-20 sm:pb-6">
      <h1 className="text-xl font-bold text-white mb-5">Мэтчи</h1>
      <div className="space-y-2">
        {matches.map((match) => {
          const isA = match.userAId === userId;
          const other = isA ? match.userB : match.userA;
          const otherProfile = other.profile;
          const lastMsg = match.messages[0];
          const unread = lastMsg && !lastMsg.isRead && lastMsg.senderId !== userId;

          return (
            // Outer container — relative so avatar link can sit on top
            <div key={match.id} className="relative">
              {/* Main chat link covers the whole card */}
              <Link
                href={`/matches/${match.id}`}
                className="vm-card rounded-2xl p-4 flex items-center gap-3 hover:border-fuchsia-500/20 transition-colors"
              >
                {/* Avatar placeholder (actual avatar link sits on top via z-index) */}
                <div className="w-12 h-12 shrink-0" />

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm leading-none mb-1 ${unread ? "text-white font-semibold" : "text-white font-medium"}`}>
                    {otherProfile?.displayName ?? other.email}
                  </p>
                  <p className={`text-xs truncate ${unread ? "text-gray-300" : "text-gray-500"}`}>
                    {lastMsg
                      ? (lastMsg.senderId === userId ? "Вы: " : "") + lastMsg.content
                      : "Напишите первым!"}
                  </p>
                </div>

                {/* Right side */}
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {lastMsg && (
                    <span className="text-[10px] text-gray-600">
                      {new Date(lastMsg.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                  {unread ? (
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                      1
                    </span>
                  ) : (
                    <MessageCircle size={14} className="text-gray-600" />
                  )}
                </div>
              </Link>

              {/* Avatar link — sits on top of the placeholder via absolute positioning */}
              <Link
                href={`/users/${other.id}`}
                className="absolute left-4 top-1/2 -translate-y-1/2 shrink-0 z-10 focus:outline-none"
                title={`Профиль ${otherProfile?.displayName ?? ""}`}
              >
                <div className="relative">
                  {otherProfile?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={otherProfile.avatarUrl}
                      alt={otherProfile.displayName}
                      className="w-12 h-12 rounded-full object-cover hover:ring-2 hover:ring-fuchsia-500/60 transition-all"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold hover:ring-2 hover:ring-fuchsia-500/60 transition-all"
                      style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}
                    >
                      {otherProfile?.displayName?.[0]?.toUpperCase() ?? "?"}
                    </div>
                  )}
                  {otherProfile?.isOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-[#0A0A14]" />
                  )}
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
    </div>
  );
}
