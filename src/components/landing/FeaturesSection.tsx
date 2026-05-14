"use client";

import { motion } from "motion/react";
import { Heart, Sliders, Video, Shield } from "lucide-react";

const CARDS = [
  {
    icon: Heart,
    title: "Свайп по вкусу",
    desc: "Лента формируется по параметрам внешности. Телосложение, цвет глаз, волос — только те, кто тебе нравится.",
    gradFrom: "rgba(217,70,239,0.18)",
    gradTo: "rgba(217,70,239,0.04)",
    iconColor: "text-fuchsia-400",
  },
  {
    icon: Sliders,
    title: "Точные фильтры",
    desc: "Рост, этничность, тату, пирсинг, телосложение. Настрой до мелочей — и находи своего идеала.",
    gradFrom: "rgba(139,92,246,0.18)",
    gradTo: "rgba(139,92,246,0.04)",
    iconColor: "text-violet-400",
  },
  {
    icon: Video,
    title: "Чат-рулетка",
    desc: "Видеозвонки только с теми, кто в твоём вкусе. 3 минуты бесплатно, безлимит с Премиумом.",
    gradFrom: "rgba(244,114,182,0.18)",
    gradTo: "rgba(244,114,182,0.04)",
    iconColor: "text-pink-400",
  },
  {
    icon: Shield,
    title: "Безопасность",
    desc: "Watermark на видео, проверка фото при загрузке, гейт 18+. Приватность и безопасность прежде всего.",
    gradFrom: "rgba(167,139,250,0.18)",
    gradTo: "rgba(167,139,250,0.04)",
    iconColor: "text-purple-400",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 px-5 sm:px-8" style={{ backgroundColor: "#0A0A14" }}>
      <div className="max-w-7xl mx-auto">

        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl sm:text-[38px] font-bold text-white mb-3 leading-tight">
            Почему{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #D946EF, #8B5CF6)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              VisMatch
            </span>
            ?
          </h2>
          <p className="text-gray-400 max-w-md mx-auto text-[15px]">
            Не просто знакомства — визуальное совпадение. Ищи людей по внешности.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CARDS.map(({ icon: Icon, title, desc, gradFrom, gradTo, iconColor }, i) => (
            <motion.div
              key={title}
              className="vm-card rounded-2xl p-6 hover:scale-[1.025] transition-transform duration-300 cursor-default"
              style={{
                background: `linear-gradient(160deg, ${gradFrom} 0%, ${gradTo} 50%, rgba(255,255,255,0.02) 100%)`,
              }}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <div className={`${iconColor} mb-4`}>
                <Icon size={26} strokeWidth={1.8} />
              </div>
              <h3 className="text-white font-semibold text-[17px] mb-2 leading-snug">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
