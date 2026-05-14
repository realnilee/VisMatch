import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { MessageCircle, Heart } from "lucide-react";
import Link from "next/link";

export default async function MatchesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const matches = await db.match.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    include: {
      userA: { include: { profile: true } },
      userB: { include: { profile: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  if (matches.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}>
          <Heart size={32} className="text-fuchsia-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Матчей пока нет</h1>
          <p className="text-gray-400 text-sm">Иди в ленту и лайкай — когда лайкнут в ответ, матч появится здесь</p>
        </div>
        <Link href="/feed" className="vm-gradient-btn text-white text-sm font-semibold px-6 py-2.5 rounded-full">
          В ленту
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <h1 className="text-xl font-bold text-white mb-5">Матчи</h1>
      <div className="space-y-2">
        {matches.map((match) => {
          const other = match.userAId === userId ? match.userB : match.userA;
          const otherProfile = other.profile;
          const lastMsg = match.messages[0];
          return (
            <div
              key={match.id}
              className="vm-card rounded-2xl p-4 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-lg font-bold"
                style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
                {otherProfile?.displayName?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold text-sm">{otherProfile?.displayName ?? other.email}</p>
                <p className="text-gray-500 text-xs truncate mt-0.5">
                  {lastMsg ? lastMsg.content : "Напишите первым!"}
                </p>
              </div>
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs" style={{ background: "rgba(217,70,239,0.15)", color: "#f0abfc" }}>
                <MessageCircle size={12} />
                Чат
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
