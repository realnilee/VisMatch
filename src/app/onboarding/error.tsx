"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";

export default function OnboardingError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[onboarding-error]", error);
  }, [error]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: "#0A0A14" }}
    >
      <Link href="/" className="flex items-center gap-2 mb-8">
        <LogoIcon size={28} />
        <span className="text-sm font-bold">
          <span className="text-white">Vis</span>
          <span className="vm-gradient-text">Match</span>
        </span>
      </Link>
      <div
        className="w-full max-w-sm rounded-2xl p-8 text-center"
        style={{ background: "#13131F", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <p className="text-4xl mb-4">⚠️</p>
        <h1 className="text-white font-bold text-lg mb-2">Ошибка при регистрации</h1>
        <p className="text-gray-500 text-sm mb-6">Произошла ошибка при заполнении профиля. Попробуй ещё раз.</p>
        <button
          onClick={reset}
          className="vm-gradient-btn w-full py-3 rounded-xl text-white font-semibold text-sm mb-3"
        >
          Попробовать снова
        </button>
        <Link href="/register" className="block text-sm text-gray-600 hover:text-gray-400 transition-colors">
          Вернуться к регистрации
        </Link>
      </div>
    </div>
  );
}
