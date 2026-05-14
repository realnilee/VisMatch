import { Video } from "lucide-react";

export default function RoulettePage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
      <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}>
        <Video size={32} className="text-fuchsia-400" />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Видео-рулетка</h1>
        <p className="text-gray-400 text-sm">Скоро — живое общение с фильтрами по внешности. Будь первым!</p>
      </div>
    </div>
  );
}
