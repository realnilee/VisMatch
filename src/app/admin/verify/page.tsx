import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { AdminVerifyClient } from "./AdminVerifyClient";

export const dynamic = "force-dynamic";

export default async function AdminVerifyPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as { role?: string }).role !== "ADMIN") redirect("/feed");

  const profiles = await db.profile.findMany({
    where: { verifyStatus: { in: ["PENDING", "REJECTED", "PENDING_REVIEW"] } },
    orderBy: { updatedAt: "asc" },
    include: {
      user: {
        select: {
          email: true,
          photos: { where: { isApproved: true }, orderBy: { order: "asc" }, take: 4, select: { url: true } },
        },
      },
    },
  });

  return (
    <div className="p-6 sm:p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Верификация (Sumsub)</h1>
        <p className="text-gray-500 text-sm">
          {profiles.length === 0
            ? "Нет заявок"
            : `${profiles.length} профилей требует внимания`}
        </p>
      </div>

      {profiles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-4xl">✅</p>
          <p className="text-gray-400 text-sm">Все профили обработаны</p>
        </div>
      ) : (
        <AdminVerifyClient
          requests={profiles.map((p) => {
            const age = p.birthDate
              ? Math.floor((Date.now() - new Date(p.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
              : null;
            return {
              profileId: p.id,
              displayName: p.displayName,
              username: p.username,
              email: p.user.email,
              avatarUrl: p.avatarUrl,
              verifyPhoto: p.verifyPhoto,
              photos: p.user.photos.map((ph) => ph.url),
              submittedAt: p.updatedAt.toISOString(),
              age,
              gender: p.gender,
              city: p.city,
              country: p.country,
              bio: p.bio,
              verifyStatus: p.verifyStatus,
              verifiedAt: p.verifiedAt?.toISOString() ?? null,
            };
          })}
        />
      )}
    </div>
  );
}
