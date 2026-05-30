import Link from "next/link";
import { Shield, Heart, Zap, Users } from "lucide-react";

const VALUES = [
  {
    icon: Shield,
    title: "Безопасность",
    text: "Строгая верификация возраста и модерация контента. Только реальные люди 18+.",
  },
  {
    icon: Heart,
    title: "Свобода",
    text: "Никаких предрассудков. Любая ориентация, любые желания — здесь всё принято.",
  },
  {
    icon: Zap,
    title: "Технологии",
    text: "Умный алгоритм совпадений на основе твоих интересов и предпочтений.",
  },
  {
    icon: Users,
    title: "Сообщество",
    text: "Тысячи реальных людей, которые знают чего хотят. Без лишних слов.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: "0", left: "50%", transform: "translateX(-50%)",
            width: "600px", height: "400px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.15) 0%, transparent 70%)",
            filter: "blur(60px)",
          }} />
        </div>
        <div className="relative z-10 max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-5 leading-tight">
            О нас
          </h1>
          <p className="text-gray-400 text-lg leading-relaxed">
            VisMatch — это платформа для взрослых знакомств без ограничений. Мы создали место, где можно быть собой.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="px-5 pb-20 max-w-4xl mx-auto">
        <div className="rounded-3xl p-8 sm:p-12 text-center mb-16"
          style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.08), rgba(139,92,246,0.08))", border: "1px solid rgba(217,70,239,0.2)" }}>
          <h2 className="text-2xl font-bold text-white mb-4">Наша миссия</h2>
          <p className="text-gray-400 leading-relaxed max-w-xl mx-auto">
            Мы верим, что каждый взрослый человек имеет право на открытые, честные и безопасные знакомства.
            VisMatch создан для тех, кто знает чего хочет и не боится об этом говорить.
          </p>
        </div>

        {/* Values */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl p-6"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{ background: "rgba(217,70,239,0.15)" }}>
                <Icon size={20} className="text-fuchsia-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-14">
          <Link href="/register"
            className="vm-gradient-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold">
            Присоединиться к VisMatch
          </Link>
        </div>
      </section>
    </div>
  );
}
