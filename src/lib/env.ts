/**
 * Startup ENV validation.
 * Import this in instrumentation.ts or layout.tsx (server-side) to catch
 * missing configuration before the first request fails with a cryptic error.
 *
 * Usage:
 *   import "@/lib/env";  // throws at startup if required vars are absent
 */

type EnvSpec = {
  name: string;
  required: boolean;
  description: string;
};

const ENV_SPEC: EnvSpec[] = [
  // ── Core ──────────────────────────────────────────────────────────────────
  { name: "DATABASE_URL",               required: true,  description: "PostgreSQL connection URL" },
  { name: "AUTH_SECRET",                required: true,  description: "NextAuth signing secret" },

  // ── Pusher (real-time) ────────────────────────────────────────────────────
  { name: "PUSHER_APP_ID",              required: true,  description: "Pusher app ID" },
  { name: "PUSHER_SECRET",              required: true,  description: "Pusher secret key" },
  { name: "NEXT_PUBLIC_PUSHER_KEY",     required: true,  description: "Pusher public key" },
  { name: "NEXT_PUBLIC_PUSHER_CLUSTER", required: true,  description: "Pusher cluster (e.g. eu)" },

  // ── Supabase Storage ──────────────────────────────────────────────────────
  { name: "SUPABASE_URL",               required: true,  description: "Supabase project URL" },
  { name: "SUPABASE_SERVICE_ROLE_KEY",  required: true,  description: "Supabase service role key" },

  // ── CAPTCHA ───────────────────────────────────────────────────────────────
  { name: "TURNSTILE_SECRET_KEY",       required: true,  description: "Cloudflare Turnstile secret" },

  // ── Email ─────────────────────────────────────────────────────────────────
  { name: "SMTP_HOST",                  required: false, description: "SMTP server host" },
  { name: "SMTP_PORT",                  required: false, description: "SMTP port (465 for SSL)" },
  { name: "SMTP_USER",                  required: false, description: "SMTP username" },
  { name: "SMTP_PASS",                  required: false, description: "SMTP password" },
  { name: "SMTP_FROM",                  required: false, description: "From address for emails" },

  // ── Payments ──────────────────────────────────────────────────────────────
  { name: "YOOKASSA_SHOP_ID",           required: false, description: "YooKassa shop ID" },
  { name: "YOOKASSA_SECRET_KEY",        required: false, description: "YooKassa secret key" },

  // ── LiveKit (video roulette) ──────────────────────────────────────────────
  { name: "LIVEKIT_URL",                required: false, description: "LiveKit WebSocket URL" },
  { name: "LIVEKIT_API_KEY",            required: false, description: "LiveKit API key" },
  { name: "LIVEKIT_API_SECRET",         required: false, description: "LiveKit API secret" },

  // ── AI / bots ─────────────────────────────────────────────────────────────
  { name: "GROQ_API_KEY",               required: false, description: "Groq API key for bot responses" },

  // ── Photo moderation ──────────────────────────────────────────────────────
  { name: "SIGHTENGINE_API_USER",       required: false, description: "SightEngine API user" },
  { name: "SIGHTENGINE_API_SECRET",     required: false, description: "SightEngine API secret" },

  // ── Cron ──────────────────────────────────────────────────────────────────
  { name: "CRON_SECRET",                required: false, description: "Secret for /api/cron/* routes" },

  // ── Public ────────────────────────────────────────────────────────────────
  { name: "NEXT_PUBLIC_APP_URL",        required: false, description: "Public app URL (for payment redirects)" },
];

function validateEnv(): void {
  const isProd = process.env.NODE_ENV === "production";
  const missing: string[] = [];
  const warnings: string[] = [];

  for (const spec of ENV_SPEC) {
    const val = process.env[spec.name];
    const absent = !val || val.trim() === "";

    if (absent) {
      if (spec.required) {
        missing.push(`  ✗ ${spec.name} — ${spec.description}`);
      } else if (isProd) {
        warnings.push(`  ⚠ ${spec.name} — ${spec.description}`);
      }
    }
  }

  if (warnings.length > 0) {
    console.warn(
      `[env] Optional ENV vars not set (some features may be disabled):\n${warnings.join("\n")}`
    );
  }

  if (missing.length > 0) {
    const msg = `[env] FATAL — required ENV vars are missing:\n${missing.join("\n")}\n\nSet them in .env.local or your deployment dashboard.`;
    if (isProd) {
      throw new Error(msg);
    } else {
      console.error(msg);
    }
  }
}

// Run on import — server-side only, and NOT during `next build` page collection
// (Next.js spawns 15 worker processes during build; we only want one validation
//  at actual server startup, which is done via instrumentation.ts instead)
if (
  typeof window === "undefined" &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  validateEnv();
}

// Named export so instrumentation.ts can call it explicitly on startup
export { validateEnv };
