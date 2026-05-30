# VisMatch

> Платформа знакомств нового поколения. Свайпы, видео-рулетка, реальный чат. 18+

---

## Стек

| Слой | Технология |
|------|-----------|
| Фреймворк | Next.js 16 (App Router) + TypeScript |
| База данных | PostgreSQL (Supabase) + Prisma 5 |
| Авторизация | next-auth v5 beta (credentials, JWT) |
| Real-time чат | Pusher Channels |
| Видео звонки | LiveKit Cloud (WebRTC) |
| Стейт | Zustand 5 |
| Стили | Tailwind CSS 4 |
| Анимации | Framer Motion (motion/react) |

---

## Функционал

- **Регистрация и онбординг** — 5-шаговая анкета: личные данные, внешность, цели, предпочтения, фото
- **Свайп-лента** — алгоритм совместимости по полу, возрасту, телосложению и интересам
- **Фильтры** — пол, возраст, рост, телосложение, цвет волос/глаз, тату, пирсинг
- **Мэтчи** — взаимные лайки создают мэтч
- **Real-time чат** — мгновенные сообщения через Pusher, typing indicator, read receipts, infinite scroll
- **Видео-рулетка** — реальный WebRTC через LiveKit, очередь матчмейкинга, текстовый чат во время звонка
- **Профиль** — галерея фото с лайтбоксом, редактирование, удаление аккаунта
- **Тарифы** — Lite / Plus / VIP (UI готов, оплата не подключена)

---

## Быстрый старт

### 1. Клонировать и установить зависимости

```bash
git clone https://github.com/realnilee/VisMatch.git
cd VisMatch
npm install
```

### 2. Настроить переменные окружения

Скопируй `.env.example` в `.env` и заполни:

```bash
cp .env.example .env
```

```env
# PostgreSQL (Supabase / Railway / Neon)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# LiveKit (livekit.io)
LIVEKIT_URL="wss://..."
LIVEKIT_API_KEY="..."
LIVEKIT_API_SECRET="..."

# Pusher (pusher.com)
PUSHER_APP_ID="..."
PUSHER_SECRET="..."
NEXT_PUBLIC_PUSHER_KEY="..."
NEXT_PUBLIC_PUSHER_CLUSTER="eu"

# next-auth
AUTH_SECRET="..."
NEXTAUTH_SECRET="..."
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Применить схему БД

```bash
npx prisma db push
npx prisma generate
```

### 4. Загрузить тестовые данные (опционально)

```bash
npx tsx prisma/seed.ts
```

Создаст 5 тестовых пользователей + admin-аккаунт:

| Email | Пароль |
|-------|--------|
| `admin@vismatch.ru` | `Admin2024!` |
| `alina.k@example.com` | `password123` |
| `masha.v@example.com` | `password123` |
| `kate.z@example.com` | `password123` |
| `diana.m@example.com` | `password123` |
| `nikita.p@example.com` | `password123` |

### 5. Запустить

```bash
npm run dev
```

Открой [http://localhost:3000](http://localhost:3000)

---

## Структура проекта

```
src/
├── app/
│   ├── (app)/          # Защищённые страницы (лента, чат, профиль, рулетка)
│   ├── (auth)/         # Авторизация (логин, регистрация)
│   ├── (public)/       # Публичные страницы (премиум, о нас, правила)
│   ├── api/            # API routes (сообщения, загрузка фото, Pusher, рулетка)
│   └── onboarding/     # Онбординг
├── components/
│   ├── app/            # AppNav — навигация авторизованных страниц
│   ├── feed/           # Лента: SwipeCard, SwipeStack, FeedFilters
│   ├── landing/        # Navbar, Footer, Hero и другие компоненты лендинга
│   └── shared/         # LogoLink, AppFooter
├── hooks/              # useChatPusher, useRoulettePusher
├── lib/                # db, pusher-server, pusher-client, livekit
├── server/actions/     # Server actions: auth, onboarding, profile, likes
└── stores/             # Zustand: useChatStore, useRouletteStore
```

---

## Внешние сервисы

| Сервис | Назначение | Где получить |
|--------|-----------|-------------|
| **Supabase** | PostgreSQL БД | [supabase.com](https://supabase.com) — бесплатно |
| **Pusher** | Real-time чат | [pusher.com](https://pusher.com) — бесплатно до 200k сообщений/день |
| **LiveKit** | WebRTC видео | [livekit.io](https://livekit.io) — бесплатно до 50 участников |

---

## Деплой

Рекомендуемый хостинг — **Railway** (поддерживает WebSocket, долгоживущие процессы):

1. Создай проект на [railway.app](https://railway.app)
2. Подключи GitHub репозиторий
3. Добавь переменные окружения из `.env`
4. Railway автоматически задеплоит при push в `main`

> Vercel **не рекомендуется** — serverless не поддерживает WebSocket и запись файлов на диск.

---

## Что планируется

- [ ] Деплой в интернет
- [ ] Фото в облачное хранилище (Cloudflare R2)
- [ ] Подключение оплаты (ЮKassa / Stripe)
- [ ] Email-верификация при регистрации
- [ ] Ограничения по тарифам (Lite/Plus/VIP)
- [ ] Push-уведомления
- [ ] Модерация фото
- [ ] Admin-панель

---

## Лицензия

Проект закрытый. Все права защищены.
