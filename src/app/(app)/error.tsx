"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="w-14 h-14 rounded-full flex items-center justify-center"
        style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)" }}>
        <span className="text-2xl">⚠️</span>
      </div>
      <div>
        <p className="text-white font-semibold mb-1">Что-то пошло не так</p>
        <p className="text-gray-500 text-sm">Попробуйте обновить страницу или зайти позже.</p>
      </div>
      <button
        onClick={reset}
        className="vm-gradient-btn text-white text-sm font-medium px-5 py-2.5 rounded-full">
        Попробовать снова
      </button>
    </div>
  );
}
