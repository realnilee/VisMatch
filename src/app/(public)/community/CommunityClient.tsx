"use client";

import { motion } from "motion/react";
import { Shield, Check, X, Flag, Heart, AlertTriangle, MessageCircle } from "lucide-react";
import Link from "next/link";

const ACCENT = "#D946EF";

const ALLOWED = [
  "Искренние фотографии только тебя лично",
  "Уважительное общение — флирт, дружба, романтика",
  "Вопросы о интересах, увлечениях, жизни",
  "Тематика отношений и знакомств",
  "Видео-общение в рулетке",
];

const FORBIDDEN = [
  "Харассмент, угрозы, оскорбления и запугивание",
  "Рассылка спама, ссылок и коммерческих предложений",
  "Публикация контактов (телефон, Telegram, соцсети) в профиле",
  "Выдавание себя за другого человека или поддельный профиль",
  "Контент с несовершеннолетними — немедленная передача в органы",
  "Мошенничество и вымогательство",
  "Использование ботов или скриптов автоматизации",
  "Повторная регистрация после блокировки",
];

const CONSEQUENCES = [
  { label: "Первое нарушение", desc: "Предупреждение и удаление контента" },
  { label: "Повторное нарушение", desc: "Временная блокировка (3–30 дней)" },
  { label: "Серьёзное нарушение", desc: "Постоянная блокировка без возврата средств" },
  { label: "Незаконный контент", desc: "Передача данных в правоохранительные органы" },
];

const spring = { type: "spring" as const, stiffness: 280, damping: 26 };

export function CommunityClient() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-32 pb-16 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "600px", height: "400px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.14) 0%, transparent 70%)",
            filter: "blur(60px)",
          }} />
        </div>
        <div className="relative z-10 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring }}
          >
            <div
              className="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-5"
              style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.35)" }}
            >
              <Shield size={30} className="text-fuchsia-400" />
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 tracking-tight">
              Правила сообщества
            </h1>
            <p className="text-gray-400 text-lg leading-relaxed max-w-xl mx-auto">
              VisMatch — место для настоящих знакомств. Чтобы здесь было безопасно и комфортно,
              мы просим соблюдать эти правила.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-2xl mx-auto px-5 pb-24 space-y-10">

        {/* Allowed */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ ...spring }}
          className="rounded-3xl p-6 sm:p-8"
          style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.18)" }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(74,222,128,0.15)" }}
            >
              <Heart size={17} className="text-green-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Что разрешено</h2>
          </div>
          <ul className="space-y-3">
            {ALLOWED.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="flex items-start gap-3"
              >
                <Check size={15} className="text-green-400 shrink-0 mt-0.5" />
                <span className="text-gray-300 text-sm leading-relaxed">{item}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Forbidden */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ ...spring }}
          className="rounded-3xl p-6 sm:p-8"
          style={{ background: "rgba(248,113,113,0.05)", border: "1px solid rgba(248,113,113,0.18)" }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(248,113,113,0.15)" }}
            >
              <X size={17} className="text-red-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Что запрещено</h2>
          </div>
          <ul className="space-y-3">
            {FORBIDDEN.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="flex items-start gap-3"
              >
                <X size={14} className="text-red-400 shrink-0 mt-0.5" />
                <span className="text-gray-300 text-sm leading-relaxed">{item}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Photo & content rules */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ ...spring }}
          className="rounded-3xl p-6 sm:p-8"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(217,70,239,0.15)" }}
            >
              <MessageCircle size={17} className="text-fuchsia-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Требования к контенту</h2>
          </div>
          <div className="space-y-4 text-sm text-gray-300 leading-relaxed">
            <p>
              Все фотографии и описания в профиле должны относиться только к тебе лично. Публикуя
              контент, ты гарантируешь, что обладаешь правами на него и он не нарушает прав третьих лиц.
            </p>
            <p>
              Фотографии проходят проверку перед публикацией. Материалы, нарушающие правила, удаляются без
              предупреждения. Повторные нарушения ведут к блокировке аккаунта.
            </p>
            <p
              className="px-4 py-3 rounded-2xl text-xs"
              style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", color: "#fca5a5" }}
            >
              Контент с участием несовершеннолетних немедленно удаляется, а данные пользователя
              передаются в правоохранительные органы.
            </p>
          </div>
        </motion.div>

        {/* Consequences */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ ...spring }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(245,158,11,0.15)" }}
            >
              <AlertTriangle size={17} className="text-yellow-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Последствия нарушений</h2>
          </div>
          <div className="space-y-3">
            {CONSEQUENCES.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="flex items-start gap-4 p-4 rounded-2xl"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                  style={{ background: `rgba(217,70,239,0.18)`, color: ACCENT }}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="text-white text-sm font-semibold">{item.label}</p>
                  <p className="text-gray-400 text-sm mt-0.5">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* How to report */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ ...spring }}
          className="rounded-3xl p-6 sm:p-8 text-center"
          style={{
            background: `linear-gradient(135deg, rgba(217,70,239,0.08) 0%, rgba(139,92,246,0.06) 100%)`,
            border: "1px solid rgba(217,70,239,0.2)",
          }}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: "rgba(217,70,239,0.15)" }}
          >
            <Flag size={20} className="text-fuchsia-400" />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">Как сообщить о нарушении</h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-5 max-w-md mx-auto">
            На любой странице профиля нажми кнопку{" "}
            <span className="text-fuchsia-300 font-medium">«Пожаловаться»</span> и выбери причину.
            Мы рассмотрим жалобу в течение 24 часов. Можно также написать напрямую в поддержку.
          </p>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-white transition-all hover:brightness-110 active:scale-95"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
          >
            Написать в поддержку
          </Link>
        </motion.div>

        {/* Legal link */}
        <p className="text-center text-xs text-gray-700">
          Правила сообщества дополняют{" "}
          <Link href="/terms" className="text-gray-500 hover:text-gray-300 transition-colors underline underline-offset-2">
            Пользовательское соглашение
          </Link>
          . При противоречии применяется Соглашение.
        </p>

      </div>
    </div>
  );
}
