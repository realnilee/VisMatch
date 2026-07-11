import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getVerificationStatus } from "@/lib/verification";
import Link from "next/link";
import {
  ShieldCheck, BadgeCheck, XCircle, Clock,
  AlertTriangle, ArrowRight,
} from "lucide-react";

export default async function VerificationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const vs = await getVerificationStatus(session.user.id);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "#0A0A14" }}>
      <div className="w-full max-w-sm">
        {/* Card */}
        <div
          className="rounded-3xl overflow-hidden"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Top gradient bar */}
          <div className="h-1" style={{ background: "linear-gradient(90deg,#D946EF,#8B5CF6)" }} />

          <div className="p-7 flex flex-col items-center gap-5">
            {vs.status === "APPROVED" && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(34,197,94,0.15)" }}
                >
                  <BadgeCheck size={32} className="text-green-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">Аккаунт верифицирован</p>
                  {vs.estimatedAge && (
                    <p className="text-sm text-gray-400 mt-1">
                      Биометрический возраст: ~{vs.estimatedAge} лет
                    </p>
                  )}
                  {vs.verifiedAt && (
                    <p className="text-xs text-gray-600 mt-1">
                      Пройдено {new Date(vs.verifiedAt).toLocaleDateString("ru-RU")}
                      {vs.provider ? ` · ${vs.provider}` : ""}
                    </p>
                  )}
                </div>
                <div
                  className="w-full rounded-2xl p-4 text-xs text-gray-400 space-y-1.5"
                  style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.14)" }}
                >
                  <div className="flex items-center gap-2"><BadgeCheck size={12} className="text-green-400" /> Возраст 18+ подтверждён</div>
                  <div className="flex items-center gap-2"><BadgeCheck size={12} className="text-green-400" /> Живой человек подтверждён</div>
                  <div className="flex items-center gap-2"><BadgeCheck size={12} className="text-green-400" /> Значок отображается на профиле</div>
                </div>
              </>
            )}

            {vs.status === "NONE" && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(217,70,239,0.12)" }}
                >
                  <ShieldCheck size={32} className="text-fuchsia-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">Пройди верификацию</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Подтверди возраст и личность, чтобы получить значок и полный доступ.
                  </p>
                </div>
                <Link
                  href="/profile"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold text-sm"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                >
                  Верифицировать на странице профиля
                  <ArrowRight size={15} />
                </Link>
              </>
            )}

            {vs.status === "PENDING" && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(234,179,8,0.12)" }}
                >
                  <Clock size={32} className="text-yellow-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">Верификация в процессе</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Твои данные обрабатываются. Обычно занимает меньше минуты.
                  </p>
                </div>
              </>
            )}

            {(vs.status === "REJECTED") && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(239,68,68,0.12)" }}
                >
                  <XCircle size={32} className="text-red-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">Верификация не пройдена</p>
                  {vs.reason && (
                    <p className="text-sm text-gray-400 mt-1">{vs.reason}</p>
                  )}
                </div>
                <Link
                  href="/profile"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold text-sm"
                  style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.35)" }}
                >
                  Попробовать снова
                  <ArrowRight size={15} />
                </Link>
              </>
            )}

            {vs.status === "PENDING_REVIEW" && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(234,179,8,0.12)" }}
                >
                  <AlertTriangle size={32} className="text-yellow-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">Требуется повторная проверка</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Ты обновил фото профиля. Пройди верификацию повторно, чтобы вернуть значок.
                  </p>
                </div>
                <Link
                  href="/profile"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold text-sm"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                >
                  Пройти повторную верификацию
                  <ArrowRight size={15} />
                </Link>
              </>
            )}

            {vs.status === "MANUAL_REVIEW" && (
              <>
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(217,70,239,0.12)" }}
                >
                  <ShieldCheck size={32} className="text-fuchsia-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-lg">На ручной проверке</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Твои фото проверяет администратор. Обычно занимает до 24 часов.
                  </p>
                  {vs.reason && (
                    <p className="text-xs text-gray-600 mt-2">{vs.reason}</p>
                  )}
                </div>
              </>
            )}

            <Link
              href="/profile"
              className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            >
              Вернуться в профиль
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
