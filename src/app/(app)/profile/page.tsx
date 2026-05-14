import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { User, MapPin, Edit } from "lucide-react";

const BODY_LABELS: Record<string, string> = { slim: "Стройное", average: "Среднее", athletic: "Спортивное", curvy: "Пышное", plus: "Plus size" };
const HAIR_LABELS: Record<string, string> = { black: "Чёрные", brown: "Каштановые", blonde: "Светлые", red: "Рыжие", gray: "Седые", other: "Другие" };
const EYE_LABELS: Record<string, string> = { brown: "Карие", blue: "Голубые", green: "Зелёные", hazel: "Ореховые", gray: "Серые" };
const LF_LABELS: Record<string, string> = { chat: "Общение", flirt: "Флирт", sex: "Секс", relationship: "Отношения" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await db.profile.findUnique({ where: { userId: session.user.id } });
  if (!profile) redirect("/onboarding");

  const age = Math.floor((Date.now() - new Date(profile.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  const lookingFor = profile.lookingFor.split(",").filter(Boolean);
  const interests = profile.interests.split(",").filter(Boolean);

  return (
    <div className="max-w-md mx-auto px-4 py-6 space-y-4">
      {/* Avatar + name */}
      <div className="vm-card rounded-3xl p-6 flex flex-col items-center gap-4 text-center">
        <div className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold"
          style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "2px solid rgba(217,70,239,0.5)", color: "#f0abfc" }}>
          {profile.displayName[0].toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{profile.displayName}, {age}</h1>
          <p className="text-gray-500 text-sm">@{profile.username}</p>
          {profile.city && (
            <p className="text-gray-400 text-sm flex items-center justify-center gap-1 mt-1">
              <MapPin size={12} /> {profile.city}
            </p>
          )}
        </div>
        {profile.bio && <p className="text-gray-400 text-sm leading-relaxed">{profile.bio}</p>}
      </div>

      {/* Looking for */}
      {lookingFor.length > 0 && (
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Ищет</p>
          <div className="flex flex-wrap gap-2">
            {lookingFor.map((lf) => (
              <span key={lf} className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
                {LF_LABELS[lf] ?? lf}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Appearance */}
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Внешность</p>
        <div className="grid grid-cols-2 gap-y-2 text-sm">
          {[
            profile.bodyType ? ["Телосложение", BODY_LABELS[profile.bodyType] ?? profile.bodyType] : null,
            profile.hairColor ? ["Волосы", HAIR_LABELS[profile.hairColor] ?? profile.hairColor] : null,
            profile.eyeColor ? ["Глаза", EYE_LABELS[profile.eyeColor] ?? profile.eyeColor] : null,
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
            {interests.map((i) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
                {i}
              </span>
            ))}
          </div>
        </div>
      )}

      <button className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
        <Edit size={16} />
        Редактировать профиль
      </button>
    </div>
  );
}
