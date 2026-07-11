// Central source of truth for subscription feature flags.
// All paywall checks must use canUseFeature(), planMeetsRequirement(), or canUseBoost().

export type Plan = "FREE" | "PLUS" | "VIP";

// LITE is kept only for backward-compat with old DB records — treated as PLUS everywhere.
export type PlanInternal = Plan | "LITE";

export type Feature =
  | "SUPERLIKE"
  | "VIDEO_PROFILE"
  | "WHO_VIEWED_ME"
  | "UNLIMITED_LIKES"
  | "PREMIUM_FILTERS"
  | "FEED_PRIORITY"
  | "HIDE_PROFILE"
  | "READ_RECEIPTS"
  | "ROULETTE_EXTENDED"
  | "BOOST"
  | "VIP_BADGE";

const PLAN_ORDER: Record<Plan, number> = { FREE: 0, PLUS: 1, VIP: 2 };

export const PLAN_FEATURES: Record<Plan, Feature[]> = {
  FREE: [],
  PLUS: [
    "SUPERLIKE",
    "WHO_VIEWED_ME",
    "PREMIUM_FILTERS",
    "FEED_PRIORITY",
    "READ_RECEIPTS",
    "ROULETTE_EXTENDED",
    "BOOST",
  ],
  VIP: [
    "SUPERLIKE",
    "VIDEO_PROFILE",
    "WHO_VIEWED_ME",
    "UNLIMITED_LIKES",
    "PREMIUM_FILTERS",
    "FEED_PRIORITY",
    "READ_RECEIPTS",
    "HIDE_PROFILE",
    "ROULETTE_EXTENDED",
    "BOOST",
    "VIP_BADGE",
  ],
};

export const FEATURE_MIN_PLAN: Record<Feature, Plan> = {
  SUPERLIKE:         "PLUS",
  VIDEO_PROFILE:     "VIP",
  WHO_VIEWED_ME:     "PLUS",
  UNLIMITED_LIKES:   "VIP",
  PREMIUM_FILTERS:   "PLUS",
  FEED_PRIORITY:     "PLUS",
  HIDE_PROFILE:      "VIP",
  READ_RECEIPTS:     "PLUS",
  ROULETTE_EXTENDED: "PLUS",
  BOOST:             "PLUS",
  VIP_BADGE:         "VIP",
};

export const FEATURE_LABELS: Record<Feature, { title: string; description: string }> = {
  SUPERLIKE:         { title: "Суперлайк",                  description: "Выделись среди других — суперлайк показывает твой профиль первым и значительно повышает шанс получить мэтч." },
  VIDEO_PROFILE:     { title: "Видео-визитка",               description: "Добавь короткое видео в профиль и произведи первое впечатление лучше, чем тысяча фото." },
  WHO_VIEWED_ME:     { title: "Кто смотрел профиль",         description: "Узнай, кто просматривал твою страницу, и первым напиши им." },
  UNLIMITED_LIKES:   { title: "Безлимитные лайки",           description: "Лайкай всех без ограничений — никаких суточных лимитов." },
  PREMIUM_FILTERS:   { title: "Расширенные фильтры",         description: "Поиск по интересам, росту, типу тела и другим параметрам." },
  FEED_PRIORITY:     { title: "Приоритет в ленте",           description: "Твой профиль показывается первым другим пользователям." },
  HIDE_PROFILE:      { title: "Скрытый просмотр",            description: "Смотри профили анонимно — тебя не увидят в списке просмотров." },
  READ_RECEIPTS:     { title: "Статус прочтения",            description: "Видишь, когда партнёр прочитал твои сообщения." },
  ROULETTE_EXTENDED: { title: "Рулетка 30 мин/день",         description: "Расширенный доступ к видео-рулетке." },
  BOOST:             { title: "Boost профиля",               description: "Твой профиль попадает в топ ленты на 30 минут." },
  VIP_BADGE:         { title: "VIP значок",                  description: "Эксклюзивный золотой значок на профиле." },
};

export const PLAN_PRICES: Record<Exclude<Plan, "FREE">, { monthly: number; label: string }> = {
  PLUS: { monthly: 300, label: "Plus" },
  VIP:  { monthly: 500, label: "VIP"  },
};

// Boost cooldown per plan
export const BOOST_COOLDOWN_MS: Record<Plan, number | null> = {
  FREE: null,          // unavailable
  PLUS: 24 * 3600_000, // 24 hours
  VIP:  8  * 3600_000, // 8 hours
};

export function canUseFeature(plan: Plan, feature: Feature): boolean {
  return PLAN_FEATURES[plan].includes(feature);
}

export function planMeetsRequirement(userPlan: Plan, requiredPlan: Plan): boolean {
  return PLAN_ORDER[userPlan] >= PLAN_ORDER[requiredPlan];
}

/** Returns true if the user can activate a Boost right now. */
export function canUseBoost(plan: Plan, lastBoostAt: Date | null): boolean {
  const cooldown = BOOST_COOLDOWN_MS[plan];
  if (cooldown === null) return false;
  if (!lastBoostAt) return true;
  return Date.now() - lastBoostAt.getTime() >= cooldown;
}
