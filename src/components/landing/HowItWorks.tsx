"use client";

import { motion } from "motion/react";
import { UserCircle, Sliders, MessageCircleHeart } from "lucide-react";

const STEPS = [
  {
    icon: UserCircle,
    num: "01",
    title: "Создай профиль",
    desc: "Укажи параметры внешности, добавь фото и расскажи о себе. Займёт 3 минуты.",
  },
  {
    icon: Sliders,
    num: "02",
    title: "Настрой поиск",
    desc: "Выбери фильтры по внешности — ищи именно тех, кто тебе нравится.",
  },
  {
    icon: MessageCircleHeart,
    num: "03",
    title: "Знакомься",
    desc: "Свайпай в ленте, общайся в рулетке и пиши матчам без ограничений.",
  },
];

export function HowItWorks() {
  return (
    <section
      className="py-24 px-5 sm:px-8 relative"
      style={{ backgroundColor: "#0D0D1E" }}
    >
      <div className="vm-divider absolute top-0 left-0 right-0" />
      <div className="vm-divider absolute bottom-0 left-0 right-0" />

      <div className="max-w-5xl mx-auto">

        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl sm:text-[38px] font-bold text-white mb-3">Как это работает</h2>
          <p className="text-gray-400 text-[15px]">Три шага до знакомства мечты</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 relative">

          {/* Connecting line between steps */}
          <div
            className="hidden md:block absolute top-10 h-px"
            style={{
              left: "calc(33.33% - 24px)",
              right: "calc(33.33% - 24px)",
              background: "linear-gradient(90deg, rgba(217,70,239,0.35), rgba(139,92,246,0.35))",
            }}
          />

          {STEPS.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              className="flex flex-col items-center text-center"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.6 }}
            >
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full vm-card flex items-center justify-center">
                  <Icon size={28} className="text-fuchsia-400" strokeWidth={1.6} />
                </div>
                <span
                  className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center text-white"
                  style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}
                >
                  {i + 1}
                </span>
              </div>
              <h3 className="text-white font-semibold text-xl mb-2">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed max-w-[220px]">{desc}</p>
            </motion.div>
          ))}

        </div>
      </div>
    </section>
  );
}
