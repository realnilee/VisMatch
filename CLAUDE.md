## VisMatch Project

Dating app — Next.js 16 App Router, TypeScript, Prisma 5 + SQLite, next-auth 5 beta (credentials provider).

**Key directories:**
- `src/lib/db.ts` — Prisma singleton; uses `path.join(process.cwd(), "prisma", "dev.db")` for absolute path (critical on Windows/OneDrive)
- `src/server/actions/auth.ts` — `registerUser()` — регистрация с bcrypt
- `src/server/actions/onboarding.ts` — `saveProfile()` — создание профиля
- `src/app/onboarding/page.tsx` — 4-шаговый онбординг (дата через три select, загрузка фото с накоплением)
- `src/app/api/upload/route.ts` — загрузка фото; сохраняет в `public/uploads/`, создаёт Photo-записи в БД
- `src/app/(app)/feed/` — свайп-лента с алгоритмом матчинга
- `prisma/dev.db` — SQLite база данных (не коммитить в прод)

**Bugs fixed:**
1. **SQLite error 14** — `PrismaClient` теперь получает абсолютный URL через `datasources.db.url`, а не полагается на относительный `DATABASE_URL` из `.env`
2. **Фото заменялись** — `handlePhotos` теперь аккумулирует файлы (`[...prev, ...incoming].slice(0, 6)`); `e.target.value = ""` сбрасывает input для повторного выбора; добавлена кнопка удаления отдельного фото
3. **Формат даты** — заменён `<input type="date">` на три `<select>` (День/Месяц/Год) для гарантированного DD/MM/YYYY; derived `birthDate` собирается в ISO-строку `YYYY-MM-DD`

**Dev setup:**
```bash
npm install
npx prisma generate
npm run dev   # http://localhost:3000
```

---

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- ALWAYS read graphify-out/GRAPH_REPORT.md before reading any source files, running grep/glob searches, or answering codebase questions. The graph is your primary map of the codebase.
- IF graphify-out/wiki/index.md EXISTS, navigate it instead of reading raw files
- For cross-module "how does X relate to Y" questions, prefer `graphify query "<question>"`, `graphify path "<A>" "<B>"`, or `graphify explain "<concept>"` over grep — these traverse the graph's EXTRACTED + INFERRED edges instead of scanning files
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).


