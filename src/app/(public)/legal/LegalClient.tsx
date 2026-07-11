"use client";

import { motion } from "motion/react";
import { Building2, Mail, Globe, Hash, User, Briefcase, ShieldCheck } from "lucide-react";

const FIELDS = [
  { icon: Building2,  label: "Название проекта", value: "VisMatch"                          },
  { icon: Briefcase,  label: "Статус",            value: "Самозанятый"                       },
  { icon: User,       label: "ФИО",               value: "Маслюк Николай Станиславович"      },
  { icon: Hash,       label: "ИНН",               value: "771691324871"                      },
  { icon: Mail,       label: "Email поддержки",   value: "info@vismatch.ru", href: "mailto:info@vismatch.ru" },
  { icon: Globe,      label: "Домен",             value: "vismatch.ru",      href: "https://vismatch.ru"    },
];

export function LegalClient() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>
      {/* Hero */}
      <section className="relative pt-32 pb-14 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "500px", height: "280px",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, transparent 70%)",
            filter: "blur(60px)",
          }} />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 200 }}
          className="relative z-10 flex flex-col items-center"
        >
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.28)" }}>
            <ShieldCheck size={24} className="text-violet-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Реквизиты</h1>
          <p className="text-gray-500 text-sm max-w-sm">
            Данные предоставлены в соответствии с требованиями законодательства Российской Федерации
            об обязательном раскрытии информации для сайтов, принимающих платежи.
          </p>
        </motion.div>
      </section>

      {/* Card */}
      <section className="px-5 pb-24 max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 20, stiffness: 200, delay: 0.15 }}
          className="rounded-3xl overflow-hidden"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Card header */}
          <div className="px-6 py-5 flex items-center gap-3"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
              <Building2 size={15} className="text-white" />
            </div>
            <span className="text-white font-semibold">Исполнитель</span>
          </div>

          {/* Fields */}
          <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
            {FIELDS.map(({ icon: Icon, label, value, href }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.07, type: "spring", damping: 20, stiffness: 240 }}
                className="flex items-center gap-4 px-6 py-4"
              >
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.12)" }}>
                  <Icon size={14} className="text-fuchsia-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-gray-600 uppercase tracking-wider mb-0.5">{label}</p>
                  {href ? (
                    <a
                      href={href}
                      className="text-sm text-fuchsia-400 hover:text-fuchsia-300 transition-colors font-medium"
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="text-sm text-white font-medium">{value}</p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Footer note */}
          <div className="px-6 py-4"
            style={{ borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.015)" }}>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              Исполнитель является плательщиком налога на профессиональный доход (НПД) и выдаёт чеки
              через приложение «Мой налог» ФНС России.
            </p>
          </div>
        </motion.div>

        {/* Links to other legal pages */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 flex flex-wrap gap-3 justify-center"
        >
          {[
            { label: "Пользовательское соглашение", href: "/terms"   },
            { label: "Политика конфиденциальности",  href: "/privacy" },
            { label: "Публичная оферта",             href: "/offer"   },
            { label: "Политика возврата",            href: "/refund"  },
          ].map(({ label, href }) => (
            <a
              key={href}
              href={href}
              className="text-xs text-gray-600 hover:text-gray-400 transition-colors px-3 py-1.5 rounded-lg"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
            >
              {label}
            </a>
          ))}
        </motion.div>
      </section>
    </div>
  );
}
