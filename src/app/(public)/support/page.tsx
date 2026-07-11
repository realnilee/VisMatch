"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Send, Loader2 } from "lucide-react";
import { TurnstileWidget } from "@/components/shared/Turnstile";

const FAQ = [
  {
    q: "Как удалить свой аккаунт?",
    a: "Перейди в профиль → кнопка «Удалить аккаунт». Все данные, фото и совпадения будут удалены немедленно и безвозвратно.",
  },
  {
    q: "Почему я не вижу людей в ленте?",
    a: "Проверь фильтры — возможно, они слишком жёсткие. Также убедись, что в твоём профиле заполнены предпочтения. Новые пользователи появляются ежедневно.",
  },
  {
    q: "Как загрузить фото?",
    a: "Во время регистрации (онбординг, шаг 5) можно добавить до 6 фото. После регистрации — через редактирование профиля.",
  },
  {
    q: "Почему фото не отображается?",
    a: "Убедись, что файл в формате JPG или PNG и не превышает 10 МБ. Если проблема сохраняется — напиши в поддержку.",
  },
  {
    q: "Как отменить премиум-подписку?",
    a: "Перейди в профиль → раздел «Подписка» → «Отменить подписку». Доступ к премиум-функциям сохраняется до конца оплаченного периода.",
  },
  {
    q: "Аккаунт заблокирован — что делать?",
    a: "Напиши в поддержку через форму ниже. Укажи email, привязанный к аккаунту, и причину обращения.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left gap-4"
        style={{ background: open ? "rgba(217,70,239,0.06)" : "rgba(255,255,255,0.03)" }}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="text-sm font-medium text-white">{q}</span>
        {open
          ? <ChevronUp size={16} className="text-fuchsia-400 shrink-0" />
          : <ChevronDown size={16} className="text-gray-500 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4 pt-1 text-sm text-gray-400 leading-relaxed"
          style={{ background: "rgba(217,70,239,0.04)" }}>
          {a}
        </div>
      )}
    </div>
  );
}

const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
};

export default function SupportPage() {
  const [form, setForm] = useState({ email: "", subject: "", message: "" });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, turnstileToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Ошибка. Попробуйте позже.");
        return;
      }
      setSent(true);
    } catch {
      setError("Ошибка сети. Проверьте соединение и попробуйте снова.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-32 pb-16 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "500px", height: "300px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.12) 0%, transparent 70%)",
            filter: "blur(50px)",
          }} />
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white mb-3">Поддержка</h1>
          <p className="text-gray-400">Нашли проблему или есть вопрос? Мы поможем.</p>
        </div>
      </section>

      <div className="px-5 pb-24 max-w-2xl mx-auto space-y-10">

        {/* FAQ */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Частые вопросы</h2>
          <div className="space-y-2">
            {FAQ.map((item) => <FaqItem key={item.q} {...item} />)}
          </div>
        </div>

        {/* Contact form */}
        <div className="rounded-3xl p-6 sm:p-8"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <h2 className="text-lg font-semibold text-white mb-5">Написать в поддержку</h2>

          {sent ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.15)" }}>
                <Send size={24} className="text-fuchsia-400" />
              </div>
              <p className="text-white font-semibold mb-1">Сообщение отправлено!</p>
              <p className="text-gray-500 text-sm">Мы ответим в течение 24 часов на указанный email.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Email</label>
                <input
                  type="email" required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="your@email.com"
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                  style={INPUT_STYLE}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Тема</label>
                <input
                  type="text" required
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="Кратко опиши проблему"
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                  style={INPUT_STYLE}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Сообщение</label>
                <textarea
                  required rows={5}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Опиши проблему подробно..."
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none resize-none"
                  style={INPUT_STYLE}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>
              <TurnstileWidget
                onSuccess={setTurnstileToken}
                onExpire={() => setTurnstileToken("")}
                onError={() => setTurnstileToken("")}
              />

              {error && (
                <p className="text-red-400 text-xs text-center">{error}</p>
              )}
              <button
                type="submit" disabled={loading || !turnstileToken}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                {loading
                  ? <Loader2 size={16} className="animate-spin" />
                  : <><Send size={15} /> Отправить</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
