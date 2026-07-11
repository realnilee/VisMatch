// ─── Zodiac sign from birth date ────────────────────────────────────────────────

const ZODIAC: { sign: string; emoji: string; until: [number, number] }[] = [
  { sign: "Козерог",   emoji: "♑", until: [1, 19] },
  { sign: "Водолей",   emoji: "♒", until: [2, 18] },
  { sign: "Рыбы",      emoji: "♓", until: [3, 20] },
  { sign: "Овен",      emoji: "♈", until: [4, 19] },
  { sign: "Телец",     emoji: "♉", until: [5, 20] },
  { sign: "Близнецы",  emoji: "♊", until: [6, 20] },
  { sign: "Рак",       emoji: "♋", until: [7, 22] },
  { sign: "Лев",       emoji: "♌", until: [8, 22] },
  { sign: "Дева",      emoji: "♍", until: [9, 22] },
  { sign: "Весы",      emoji: "♎", until: [10, 22] },
  { sign: "Скорпион",  emoji: "♏", until: [11, 21] },
  { sign: "Стрелец",   emoji: "♐", until: [12, 21] },
  { sign: "Козерог",   emoji: "♑", until: [12, 31] },
];

export function getZodiac(birthDate: Date | string): { sign: string; emoji: string } {
  const d = new Date(birthDate);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  for (const z of ZODIAC) {
    const [m, dd] = z.until;
    if (month < m || (month === m && day <= dd)) {
      return { sign: z.sign, emoji: z.emoji };
    }
  }
  return { sign: "Козерог", emoji: "♑" };
}

// ─── Subscription plan ──────────────────────────────────────────────────────────

export type Plan = "FREE" | "PLUS" | "VIP";

export const PLAN_META: Record<Plan, { label: string; isPremium: boolean }> = {
  FREE: { label: "Free", isPremium: false },
  PLUS: { label: "Plus", isPremium: true },
  VIP:  { label: "VIP",  isPremium: true },
};

// Resolve the effective plan from a subscription record (null = FREE).
// Handles: isLifetime (no expiry check), LITE legacy records (mapped to PLUS).
export function resolvePlan(
  sub: { plan: string; isActive: boolean; endDate: Date | null; isLifetime?: boolean } | null,
): Plan {
  if (!sub || !sub.isActive) return "FREE";
  if (!sub.isLifetime && sub.endDate && new Date(sub.endDate) < new Date()) return "FREE";
  // Legacy LITE → PLUS
  if (sub.plan === "LITE") return "PLUS";
  const p = sub.plan as Plan;
  if (p === "PLUS" || p === "VIP") return p;
  return "FREE";
}

// ─── Social signals ──────────────────────────────────────────────────────────────

// Heartbeat fires every 30s. 2 minutes = 4 missed heartbeats = definitively offline.
const ONLINE_TTL_MS = 2 * 60 * 1000;

export function isEffectivelyOnline(isOnline: boolean, lastSeen: Date | string | null): boolean {
  if (!isOnline) return false;
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < ONLINE_TTL_MS;
}

export function lastSeenLabel(isOnline: boolean, lastSeen: Date | string | null): string {
  if (isEffectivelyOnline(isOnline, lastSeen)) return "онлайн";
  if (!lastSeen) return "не в сети";
  const d = new Date(lastSeen);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 5) return "только что";
  if (diffMin < 60) return `был(а) ${diffMin} мин назад`;
  if (diffMin < 1440) return `был(а) ${Math.floor(diffMin / 60)} ч назад`;
  const diffDays = Math.floor(diffMin / 1440);
  if (diffDays === 1) return "был(а) вчера";
  if (diffDays < 7) return `был(а) ${diffDays} дн назад`;
  return `был(а) ${d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`;
}

// Account younger than 7 days → "new user" badge
export function isNewUser(createdAt: Date | string): boolean {
  return Date.now() - new Date(createdAt).getTime() < 7 * 24 * 3600 * 1000;
}

// Many likes received → "popular" badge
export function isPopular(likesReceived: number): boolean {
  return likesReceived >= 10;
}

// ─── Profile completeness ─────────────────────────────────────────────────────────

type CompletenessInput = {
  bio: string | null;
  city: string | null;
  height: number | null;
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  interests: string;
  lookingFor: string;
  smoking: string | null;
  alcohol: string | null;
  sport: string | null;
  languages: string;
  dayMode: string | null;
  photoCount: number;
};

export function profileCompleteness(p: CompletenessInput): number {
  const checks = [
    !!p.bio,
    !!p.city,
    !!p.height,
    !!p.bodyType,
    !!p.hairColor,
    !!p.eyeColor,
    p.interests.split(",").filter(Boolean).length > 0,
    p.lookingFor.split(",").filter(Boolean).length > 0,
    !!p.smoking,
    !!p.alcohol,
    !!p.sport,
    p.languages.split(",").filter(Boolean).length > 0,
    !!p.dayMode,
    p.photoCount >= 2,
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
