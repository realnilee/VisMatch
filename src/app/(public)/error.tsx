"use client";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 p-8 text-center">
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center"
        style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)" }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div>
        <p className="text-white font-semibold text-lg mb-1">Что-то пошло не так</p>
        <p className="text-gray-400 text-sm">Попробуйте обновить страницу или зайдите позже.</p>
      </div>
      <button
        onClick={reset}
        className="vm-gradient-btn text-white text-sm font-medium px-5 py-2.5 rounded-full"
      >
        Обновить
      </button>
    </div>
  );
}
