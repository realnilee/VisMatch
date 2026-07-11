import { db } from "@/lib/db";
import { AdminBotsClient } from "./AdminBotsClient";

export default async function AdminBotsPage() {
  const bots = await db.user.findMany({
    where: { isBot: true },
    select: {
      id: true,
      email: true,
      profile: { select: { displayName: true, username: true, gender: true, avatarUrl: true, city: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  // botState may not exist yet if Prisma client hasn't been regenerated
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const botStateModel = (db as any).botState;
  const stats = botStateModel
    ? await botStateModel.groupBy({ by: ["stage"], _count: { id: true } })
    : [];

  const stageMap = Object.fromEntries(
    (stats as { stage: string; _count: { id: number } }[]).map((s) => [s.stage, s._count.id])
  );
  const totalConversations = Object.values(stageMap).reduce((a: number, b) => a + (b as number), 0);
  void totalConversations;

  // Find bulk users not yet marked as bots (for quick mass-assign)
  const bulkNotBot = await db.user.count({
    where: { email: { endsWith: "@bulk.vm" }, isBot: false },
  });

  return (
    <div className="p-6 max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Боты</h1>
          <p className="text-gray-500 text-sm mt-0.5">Управление автоответчиками</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Всего ботов", value: bots.length },
          { label: "Диалогов активно", value: stageMap["active"] ?? 0 },
          { label: "Остывают", value: stageMap["cooling"] ?? 0 },
          { label: "Завершено", value: stageMap["ended"] ?? 0 },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl p-4"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="text-2xl font-bold text-white">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <AdminBotsClient
        bots={bots.map((b) => ({
          id: b.id,
          email: b.email,
          displayName: b.profile?.displayName ?? "—",
          username: b.profile?.username ?? "—",
          gender: b.profile?.gender ?? "—",
          avatarUrl: b.profile?.avatarUrl ?? null,
          city: b.profile?.city ?? null,
        }))}
        bulkNotBotCount={bulkNotBot}
      />
    </div>
  );
}
