import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { MapPin, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PhotoGrid } from "@/app/(app)/profile/PhotoGrid";

const LF_LABELS: Record<string, string> = {
  Общение: "Общение", Флирт: "Флирт", Секс: "Секс",
  Отношения: "Отношения", Дружба: "Дружба",
};

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Redirect to own profile
  if (userId === session.user.id) redirect("/profile");

  const [profile, photos] = await Promise.all([
    db.profile.findUnique({
      where: { userId },
      select: {
        displayName: true, username: true, bio: true, birthDate: true,
        city: true, avatarUrl: true, lookingFor: true, interests: true,
        bodyType: true, hairColor: true, eyeColor: true, height: true,
        hasTattoos: true, hasPiercings: true, isOnline: true, lastSeen: true,
      },
    }),
    db.photo.findMany({
      where: { userId },
      orderBy: { order: "asc" },
      select: { id: true, url: true, isMain: true },
    }),
  ]);

  if (!profile) notFound();

  const age = Math.floor(
    (Date.now() - new Date(profile.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  );
  const lookingFor = profile.lookingFor.split(",").filter(Boolean);
  const interests = profile.interests.split(",").filter(Boolean);

  // Check if already matched
  const match = await db.match.findFirst({
    where: {
      OR: [
        { userAId: session.user.id, userBId: userId },
        { userAId: userId, userBId: session.user.id },
      ],
    },
    select: { id: true },
  });

  return (
    <div className="max-w-md mx-auto px-4 py-6 space-y-4">
      {/* Back button */}
      <div className="flex items-center gap-2 mb-2">
        <Link
          href="/feed"
          className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-sm"
        >
          <ArrowLeft size={16} />
          Назад
        </Link>
      </div>

      {/* Avatar + name */}
      <div className="vm-card rounded-3xl p-6 flex flex-col items-center gap-4 text-center">
        <div className="relative">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="w-24 h-24 rounded-full object-cover"
              style={{ border: "2px solid rgba(217,70,239,0.5)" }}
            />
          ) : (
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "2px solid rgba(217,70,239,0.5)", color: "#f0abfc" }}
            >
              {profile.displayName[0].toUpperCase()}
            </div>
          )}
          {profile.isOnline && (
            <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-[#0A0A14]" />
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">{profile.displayName}, {age}</h1>
          <p className="text-gray-500 text-sm">@{profile.username}</p>
          {profile.city && (
            <p className="text-gray-400 text-sm flex items-center justify-center gap-1 mt-1">
              <MapPin size={12} /> {profile.city}
            </p>
          )}
          <div className="flex items-center justify-center gap-1.5 mt-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${profile.isOnline ? "bg-green-400" : "bg-gray-600"}`} />
            <span className="text-xs text-gray-500">
              {profile.isOnline ? "онлайн" : profile.lastSeen
                ? `был(а) ${new Date(profile.lastSeen).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`
                : "не в сети"}
            </span>
          </div>
        </div>

        {profile.bio && (
          <p className="text-gray-400 text-sm leading-relaxed">{profile.bio}</p>
        )}

        {/* Match CTA */}
        {match ? (
          <Link
            href={`/matches/${match.id}`}
            className="w-full py-3 rounded-2xl text-white text-sm font-semibold text-center"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
          >
            Написать сообщение
          </Link>
        ) : (
          <p className="text-xs text-gray-600 italic">Лайкни в ленте, чтобы написать</p>
        )}
      </div>

      {/* Photos */}
      {photos.length > 0 && (
        <PhotoGrid photos={photos} lightboxIndex={null} onLightboxChange={() => {}} />
      )}

      {/* Looking for */}
      {lookingFor.length > 0 && (
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Ищет</p>
          <div className="flex flex-wrap gap-2">
            {lookingFor.map((lf) => (
              <span key={lf} className="px-3 py-1 rounded-full text-xs font-medium"
                style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
                {LF_LABELS[lf] ?? lf}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Appearance */}
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Внешность</p>
        <div className="grid grid-cols-2 gap-y-3 text-sm">
          {[
            profile.bodyType ? ["Телосложение", profile.bodyType] : null,
            profile.hairColor ? ["Волосы", profile.hairColor] : null,
            profile.eyeColor ? ["Глаза", profile.eyeColor] : null,
            profile.height ? ["Рост", `${profile.height} см`] : null,
            ["Тату", profile.hasTattoos ? "Есть" : "Нет"],
            ["Пирсинг", profile.hasPiercings ? "Есть" : "Нет"],
          ].filter((x): x is [string, string] => x !== null).map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-gray-500 text-xs">{k}</span>
              <span className="text-white">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interests */}
      {interests.length > 0 && (
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Интересы</p>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => (
              <span key={interest} className="px-3 py-1 rounded-full text-xs"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
