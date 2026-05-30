const SECTIONS = [
  {
    title: "1. Общие положения",
    text: "VisMatch — сервис для взрослых знакомств (18+). Регистрируясь, вы подтверждаете, что вам исполнилось 18 лет. Использование сервиса лицами младше 18 лет строго запрещено.",
  },
  {
    title: "2. Регистрация и аккаунт",
    text: "Вы обязаны предоставлять достоверные данные при регистрации. Один пользователь — один аккаунт. Передача аккаунта третьим лицам запрещена. Вы несёте полную ответственность за действия в своём аккаунте.",
  },
  {
    title: "3. Правила поведения",
    text: "Запрещено: публиковать контент с несовершеннолетними; заниматься харассментом и угрозами; распространять спам; выдавать себя за другого человека; продавать товары и услуги без разрешения администрации.",
  },
  {
    title: "4. Контент пользователей",
    text: "Загружая фото и описания, вы гарантируете, что владеете правами на них. VisMatch вправе удалить любой контент, нарушающий правила, без предупреждения.",
  },
  {
    title: "5. Подписка и оплата",
    text: "Премиум-подписка оплачивается ежемесячно. Отмена подписки прекращает списание со следующего периода. Возврат средств за текущий период не производится, если сервисом уже воспользовались.",
  },
  {
    title: "6. Ответственность",
    text: "VisMatch не несёт ответственности за действия пользователей за пределами платформы. Сервис предоставляется «как есть» без гарантии непрерывной работы.",
  },
  {
    title: "7. Изменения правил",
    text: "Мы вправе изменять эти правила. Продолжение использования сервиса после публикации изменений означает ваше согласие с ними.",
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-32 pb-14 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "500px", height: "300px",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, transparent 70%)",
            filter: "blur(50px)",
          }} />
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white mb-3">Правила сервиса</h1>
          <p className="text-gray-500 text-sm">Последнее обновление: май 2025</p>
        </div>
      </section>

      {/* Content */}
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
