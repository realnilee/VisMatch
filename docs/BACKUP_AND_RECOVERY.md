# VisMatch — Backup & Disaster Recovery

## 1. Database (PostgreSQL / Neon)

### Backup

Neon performs continuous WAL archiving and daily snapshots automatically.
Manual point-in-time backups are available from the Neon console → **Branches**.

To create a manual dump from the CLI:

```bash
pg_dump "$DATABASE_URL" \
  --format=custom \
  --no-acl \
  --no-owner \
  --file="vismatch-$(date +%Y%m%d-%H%M).dump"
```

### Restore

```bash
pg_restore \
  --dbname "$DATABASE_URL" \
  --no-acl \
  --no-owner \
  --clean \
  --if-exists \
  vismatch-YYYYMMDD-HHMM.dump
```

After restore, run migrations to ensure schema is current:

```bash
npx prisma migrate deploy
```

### Neon Branch Rollback

1. In Neon console → select the project → **Branches**
2. Click **Restore** on a past branch point
3. Update `DATABASE_URL` in Vercel env vars to point to the restored branch
4. Redeploy (or restart)

---

## 2. Supabase Storage (Photos & Videos)

### Backup

Supabase does not auto-export bucket files. Use the CLI to mirror to local or S3:

```bash
# List all objects
supabase storage ls --bucket photos --recursive

# Download all files (requires supabase CLI ≥ 1.0)
supabase storage cp --recursive "ss://photos" ./backup/photos
```

For automated nightly backup to S3 (recommended for production):

```bash
# AWS CLI + environment variables set
aws s3 sync \
  --endpoint-url "https://<supabase-project>.supabase.co/storage/v1/s3" \
  "s3://photos" \
  "s3://vismatch-backups/photos/$(date +%Y%m%d)"
```

### Restore

```bash
supabase storage cp --recursive ./backup/photos "ss://photos"
```

Photo URLs stored in the `Photo` table point to Supabase CDN URLs. No URL rewriting is needed after restore if the Supabase project ID is the same.

---

## 3. Emergency Rollback (Vercel)

### Instant rollback to last known-good deploy

1. Vercel dashboard → **Deployments** → find the last green deployment
2. Click **···** → **Promote to Production**
3. Takes ~30 seconds, zero downtime

### Code rollback

```bash
git log --oneline -10          # find the commit to roll back to
git revert HEAD                # revert the last commit (creates new commit)
git push origin main           # triggers Vercel redeploy
```

---

## 4. Environment Variables Checklist

If a rollback requires restoring env vars, the full list is in `.env.example`.
Critical vars:

| Variable | Source |
|---|---|
| `DATABASE_URL` | Neon console → Connection string |
| `NEXTAUTH_SECRET` | Random 32-byte hex: `openssl rand -hex 32` |
| `SUPABASE_URL` | Supabase project → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project → Settings → API |
| `PUSHER_APP_ID`, `PUSHER_SECRET`, `NEXT_PUBLIC_PUSHER_KEY` | Pusher dashboard |
| `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY` | YooKassa personal account |
| `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | LiveKit Cloud dashboard |
| `GROQ_API_KEY` | console.groq.com |
| `SMTP_PASS` | Email hosting (reg.ru) panel |
| `CRON_SECRET` | Any random secret, set in Vercel and cron provider |
| `HEALTH_SECRET` | Any random secret for `/api/health` detailed response |

---

## 5. Runbook: Production Incident Response

```
1. Detect: UptimeRobot alert / Sentry notification / user report
2. Assess: GET /api/health?secret=HEALTH_SECRET
   - db: "down" → Neon outage, check status.neon.tech
   - Pusher: channels unavailable → check status.pusher.com
   - Supabase: storage errors → check status.supabase.com
3. Mitigate:
   - DB issue → Vercel redeploy with DATABASE_URL pointing to Neon branch snapshot
   - Code bug → Vercel instant rollback (see §3)
   - ENV issue → Vercel env vars UI → redeploy
4. Communicate: update status page / notify users if >30 min downtime
5. Post-mortem: document in INCIDENTS.md within 24h
```

---

## 6. Backup Schedule (Recommended)

| Target | Frequency | Retention | Tool |
|---|---|---|---|
| Neon DB (auto) | Continuous WAL | 7 days (free), 30 days (paid) | Neon native |
| Neon DB (manual) | Weekly | 4 weeks | `pg_dump` via cron |
| Supabase photos | Daily | 30 days | supabase CLI / rclone |
| Vercel deploy history | Permanent | 50 deploys | Vercel native |
