import { Lock } from "lucide-react";

const SECTIONS = [
  {
    title: "Какие данные мы собираем",
    text: "Email-адрес, зашифрованный пароль, данные профиля (имя, дата рождения, город, фото, предпочтения). Мы не собираем платёжные данные напрямую — оплата обрабатывается через защищённые платёжные системы.",
  },
  {
    title: "Как мы используем данные",
    text: "Данные используются исключительно для работы сервиса: подбора совпадений, отображения профиля другим пользователям, персонализации ленты рекомендаций. Мы не продаём ваши данные третьим лицам.",
  },
  {
    title: "Хранение и защита",
    text: "Пароли хранятся в зашифрованном виде (bcrypt). Данные хранятся на серверах с ограниченным доступом. Мы используем HTTPS для всех соединений.",
  },
  {
    title: "Фотографии",
    text: "Загруженные фото видны другим пользователям сервиса. Не загружайте фото, которые вы не хотите показывать. При удалении аккаунта все фото удаляются безвозвратно.",
  },
  {
    title: "Ваши права",
    text: "Вы можете в любой момент удалить свой аккаунт и все связанные данные через настройки профиля. Запрос на выгрузку данных отправляется через форму поддержки.",
  },
  {
    title: "Cookies",
    text: "Мы используем cookies только для хранения сессии авторизации. Аналитические cookies не применяются.",
  },
  {
    title: "Изменения политики",
    text: "При изменении политики конфиденциальности мы уведомим вас по email. Продолжение использования сервиса означает согласие с изменениями.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      <section className="relative pt-32 pb-14 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "500px", height: "300px",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, transparent 70%)",
            filter: "blur(50px)",
          }} />
        </div>
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.3)" }}>
            <Lock size={24} className="text-fuchsia-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Политика конфиденциальности</h1>
          <p className="text-gray-500 text-sm">Последнее обновление: май 2025</p>
        </div>
      </section>

      <section className="px-5 pb-24 max-w-2xl mx-auto space-y-5">
        {SECTIONS.map(({ title, text }) => (
          <div key={title} className="rounded-2xl p-6"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full inline-block shrink-0"
                style={{ background: "linear-gradient(180deg,#D946EF,#8B5CF6)" }} />
              {title}
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
