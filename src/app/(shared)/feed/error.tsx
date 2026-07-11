"use client";

import { useEffect } from "react";

export default function FeedError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[feed-error]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <p className="text-4xl mb-4">😕</p>
      <h2 className="text-white font-bold text-base mb-2">Не удалось загрузить ленту</h2>
      <p className="text-gray-500 text-sm mb-6 max-w-xs">
        Произошла ошибка при загрузке анкет. Попробуй обновить страницу.
      </p>
      <button
        onClick={reset}
        className="vm-gradient-btn px-6 py-2.5 rounded-xl text-white font-semibold text-sm"
      >
        Попробовать снова
      </button>
    </div>
  );
}
