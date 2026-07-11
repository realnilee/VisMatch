// Server-side text moderation — blocks links, messengers, profanity, injections.
// Import this on the server only (never ship to client).

const BLOCKED_PATTERNS: RegExp[] = [
  // URLs / links
  /https?:\/\//i,
  /www\./i,
  /\.(com|ru|net|org|io|co|me|ly|to|info|biz|ua|kz|by|cc|gg|xyz|site|club|online|store|shop|app|live|pro)\b/i,

  // Messengers / platforms
  /t\.me\//i,
  /telegram/i,
  /discord\.gg/i,
  /discord/i,
  /whatsapp/i,
  /viber/i,
  /onlyfans/i,
  /only\s*fans/i,
  /of\.link/i,
  /instagram/i,
  /insta\b/i,
  /tiktok/i,
  /snapchat/i,
  /vk\.com/i,

  // Phone numbers (common Russian / international patterns)
  /(?:\+7|8)[\s\-]?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}/,
  /(?:\+\d{1,3}[\s\-]?)?\(?\d{2,4}\)?[\s\-]?\d{3,4}[\s\-]?\d{4}/,

  // HTML / script injection
  /<\s*script/i,
  /<\s*\/?\s*(iframe|object|embed|form|input|style|link|meta|base)/i,
  /javascript\s*:/i,
  /data\s*:/i,
  /vbscript\s*:/i,
  /on\w+\s*=/i, // onerror=, onclick=, etc.

  // SQL injection keywords (in suspicious combinations)
  /'\s*(or|and)\s*'?\d/i,
  /;\s*(drop|delete|truncate|insert|update|alter|create)\s+/i,
  /union\s+select/i,
  /select\s+.+\s+from/i,
  /--\s*$/m,
  /\/\*.*\*\//,
];

// Profanity: Russian + English. Normalization handles common obfuscations.
const PROFANITY_PATTERNS: RegExp[] = [
  // Russian mat — require word boundary before the root to avoid false positives
  // (слова «себе», «тебе», «требовать» содержат «еб» — их нельзя блокировать)
  /х[уy]й/i,
  /п[ие]зд/i,
  /(?:^|[^а-яёА-ЯЁa-zA-Z])[её]б[аеёиоуы]/i,
  /бл[яa]дь/i,
  /блять/i,
  /мудак/i,
  /мудил/i,
  /залуп/i,
  /ёбан/i,
  /уёб/i,
  /пиздец/i,
  /ёбаный/i,
  /сукаблять/i,
  // English profanity
  /\bf+u+c+k+\b/i,
  /\bs+h+i+t+\b/i,
  /\bc+u+n+t+\b/i,
  /\bb+i+t+c+h+\b/i,
  /\ba+s+s+h+o+l+e+\b/i,
  /\bn+i+g+g+[ae]+r+\b/i,
];

// Scam / spam keywords that don't belong in bio/username
const BLACKLIST_PATTERNS: RegExp[] = [
  /скам/i,
  /кидал/i,
  /разводил/i,
  /инвест[иц]/i,
  /крипт[ов]/i,
  /bitcoin/i,
  /btc\b/i,
  /заработ[ок]/i,
  /заработай/i,
  /\bпорн/i,
  /\bporn\b/i,
  /escort/i,
  /эскорт/i,
  /интим.?услуг/i,
  /секс.?знакомств/i,
];

// Normalize obfuscated text before matching (е→е, @ → a, 3 → e, etc.)
function normalize(text: string): string {
  return text
    .replace(/[@]/g, "a")
    .replace(/[0]/g, "o")
    .replace(/[3]/g, "e")
    .replace(/[1]/g, "i")
    .replace(/[4]/g, "a")
    .replace(/[$]/g, "s")
    .replace(/[*!.,-]/g, "")
    .toLowerCase();
}

export interface ModerationResult {
  ok: boolean;
  reason?: string;
}

export function moderateText(text: string): ModerationResult {
  if (!text) return { ok: true };

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      return { ok: false, reason: "Текст содержит запрещённый контент (ссылки, контакты или код)." };
    }
  }

  const normalized = normalize(text);

  for (const pattern of PROFANITY_PATTERNS) {
    if (pattern.test(normalized)) {
      return { ok: false, reason: "Текст содержит нецензурные выражения." };
    }
  }

  for (const pattern of BLACKLIST_PATTERNS) {
    if (pattern.test(normalized)) {
      return { ok: false, reason: "Текст содержит запрещённые слова." };
    }
  }

  return { ok: true };
}

// Moderate multiple fields at once. Returns first failure.
export function moderateFields(fields: Record<string, string | null | undefined>): ModerationResult {
  for (const [, value] of Object.entries(fields)) {
    if (!value) continue;
    const result = moderateText(value);
    if (!result.ok) return result;
  }
  return { ok: true };
}
