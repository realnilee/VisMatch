# VisMatch — Инструкции по деплою и обновлению

## Инфраструктура

| Компонент | Описание |
|-----------|----------|
| **Сервер** | VPS Ubuntu 24.04 — `213.239.159.225` |
| **Домен** | vismatch.ru (reg.ru → NS делегированы Cloudflare) |
| **Cloudflare** | DNS + SSL + DDoS защита (Free план) |
| **Nginx** | Reverse proxy: порт 80 → localhost:3000 |
| **PM2** | Process manager — держит Next.js запущенным |
| **БД** | Neon PostgreSQL (облако, не на сервере) |
| **Хранилище** | Supabase Storage (фото пользователей) |

---

## Подключение к серверу

```bash
ssh root@213.239.159.225
```

---

## Стандартный деплой (исправил баг / добавил фичу / изменил UI)

### Шаг 1 — На своём компе
```bash
# Проверь локально
npm run dev

# Залей на GitHub
git add -A
git commit -m "описание изменений"
git push
```

### Шаг 2 — На сервере
```bash
ssh root@213.239.159.225
/var/www/vismatch/deploy.sh
```

Скрипт автоматически: подтянет изменения → установит зависимости → пересоберёт → перезапустит.

### Содержимое deploy.sh (если скрипт не существует — создать вручную)
```bash
cat > /var/www/vismatch/deploy.sh << 'EOF'
#!/bin/bash
set -e
cd /var/www/vismatch
git pull
npm install --legacy-peer-deps
npm run build
pm2 restart vismatch
echo "Deploy complete!"
EOF
chmod +x /var/www/vismatch/deploy.sh
```

---

## Деплой с изменением схемы БД (новые поля, таблицы, модели)

Когда менял `prisma/schema.prisma` и создал миграцию:

```bash
# На своём компе — создай миграцию
npx prisma migrate dev --name название_изменения
git add -A
git commit -m "db: описание изменения схемы"
git push

# На сервере
ssh root@213.239.159.225
cd /var/www/vismatch
git pull
npx prisma migrate deploy   # применяет миграции к prod БД
npm run build
pm2 restart vismatch
```

---

## Деплой с изменением переменных окружения

Когда добавил новый API-ключ, сервис, или изменил URL:

```bash
# На сервере
ssh root@213.239.159.225
nano /var/www/vismatch/.env.local
# Добавь/измени нужные переменные
# Ctrl+O → Enter → Ctrl+X

npm run build          # пересобрать с новыми NEXT_PUBLIC_ переменными
pm2 restart vismatch
```

---

## Ключевые файлы и где что менять

### Код приложения (локально, потом git push)
```
src/app/                    — страницы (роуты Next.js App Router)
src/app/(app)/              — страницы для залогиненных пользователей
src/app/(auth)/             — страницы регистрации/входа
src/app/(public)/           — публичные страницы (лендинг, цены, legal)
src/app/admin/              — админ-панель
src/app/api/                — API эндпоинты
src/components/             — переиспользуемые компоненты
src/lib/                    — утилиты, хелперы, конфигурация сервисов
src/server/actions/         — server actions (форм-экшены)
prisma/schema.prisma        — схема базы данных
```

### Конфигурация на сервере (только через SSH)
```
/var/www/vismatch/.env.local          — переменные окружения (секреты)
/etc/nginx/sites-available/vismatch   — конфиг Nginx
/var/www/vismatch/deploy.sh           — скрипт деплоя
```

---

## Частые сценарии

### Добавить новую страницу
1. Создай файл в `src/app/новая-страница/page.tsx`
2. `git push` → `deploy.sh` на сервере

### Добавить платёжную систему (YooKassa уже частично есть)
1. Добавь ключи в `.env.local` локально и на сервере
2. Реализуй API в `src/app/api/payments/`
3. `git push` → на сервере: обнови `.env.local` + `deploy.sh`

### Удалить страницу
1. Удали файл `page.tsx` из нужной папки
2. `git push` → `deploy.sh`

### Изменить дизайн компонента
1. Правь файл в `src/components/` или в нужном `page.tsx`
2. `git push` → `deploy.sh`

### Добавить новое поле в профиль пользователя
1. Добавь поле в `prisma/schema.prisma`
2. `npx prisma migrate dev --name add_field_name`
3. Обнови компоненты которые используют этот тип
4. `git push` → на сервере: `git pull && npx prisma migrate deploy && npm run build && pm2 restart vismatch`

---

## Полезные команды на сервере

```bash
pm2 status                    # статус приложения
pm2 logs vismatch             # логи в реальном времени
pm2 logs vismatch --lines 50  # последние 50 строк логов
pm2 restart vismatch          # перезапуск без пересборки
nginx -t                      # проверить конфиг nginx
systemctl reload nginx        # перезагрузить nginx
df -h                         # свободное место на диске
free -h                       # свободная память
```

---

## Откат к предыдущей версии

```bash
ssh root@213.239.159.225
cd /var/www/vismatch
git log --oneline -10         # посмотри список коммитов
git checkout <hash_коммита>   # откатись к нужному
npm run build
pm2 restart vismatch
```

---

## SSL и домен

- SSL выдаёт Cloudflare автоматически (бесплатно, обновляется само)
- Если домен перестал работать — проверь статус в Cloudflare Dashboard
- Режим SSL/TLS в Cloudflare должен быть **Flexible** (не Full и не Full Strict) — Nginx работает по HTTP без сертификата на сервере
- DNS записи управляются в Cloudflare → DNS, не на reg.ru
