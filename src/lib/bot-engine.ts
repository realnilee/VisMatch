import Groq from "groq-sdk";
import { db } from "@/lib/db";
import { pusherServer, chatChannel, messageEvent, userChannel, notificationEvent } from "@/lib/pusher-server";

let _groq: Groq | null = null;
function getGroq() {
  if (!_groq) _groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });
  return _groq;
}

// After 14 days start cooling, after 2h in cooling send goodbye
const COOLING_AFTER_MS = 14 * 24 * 60 * 60 * 1000;
const END_AFTER_COOLING_MS = 2 * 60 * 60 * 1000;

const GOODBYE_REASONS_FEMALE = [
  "К сожалению, у меня родители приехали в гости на неделю.",
  "К сожалению, сейчас у меня очень много работы — дедлайны горят.",
  "К сожалению, я уезжаю в командировку на несколько недель.",
  "К сожалению, у меня сейчас очень сложный период в жизни.",
];

const GOODBYE_REASONS_MALE = [
  "К сожалению, мне нужно сосредоточиться на карьере.",
  "К сожалению, я уезжаю надолго в другой город.",
  "К сожалению, у меня сейчас семейные обстоятельства.",
  "К сожалению, сейчас не лучшее время для общения.",
];

type UserNotes = {
  interests: string[];
  mentions: string[];
  lastTopics: string[];
};

type BotPersonality = {
  archetype?: string;
  traits?: string[];
  speechStyle?: string;
  favoriteTopics?: string[];
};

type PromptContext = {
  stage: string;
  messageCount: number;
  daysTogether: number;
  timeOfDay: string;
  mood: string;
  intimacyLevel: number; // 1-5
  lastGiftName?: string | null;
  recentInitiator: string; // "ты" | "собеседник" | "оба"
};

const MOODS = ["спокойная", "немного уставшая", "игривая", "мечтательная", "сосредоточенная", "немного рассеянная"];

function getDailyMood(seed: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const hash = (today + seed).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0x7fffffff, 0);
  return MOODS[hash % MOODS.length];
}

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "утро";
  if (h >= 12 && h < 18) return "день";
  if (h >= 18 && h < 23) return "вечер";
  return "ночь";
}

function buildSystemPrompt(
  botProfile: {
    displayName: string; gender: string; birthDate: Date;
    bio: string | null; interests: string; city: string | null; occupation: string | null;
    botPersonality: string | null;
  },
  humanProfile: { displayName: string; gender: string },
  userNotes: UserNotes,
  ctx: PromptContext,
): string {
  const age = Math.floor((Date.now() - botProfile.birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  const isFemaleBot = botProfile.gender === "Женский";
  const isMaleHuman = humanProfile.gender === "Мужской";
  const humanName = humanProfile.displayName.split(" ")[0];

  let personality: BotPersonality = {};
  try { personality = JSON.parse(botProfile.botPersonality ?? "{}"); } catch { /* ignore */ }

  const traitsText = personality.traits?.length
    ? personality.traits.map(t => `- ${t}`).join("\n")
    : isFemaleBot
      ? "- иногда отвечает коротко — это не холодность, просто выбирает слова\n- может не согласиться\n- не пытается понравиться любой ценой"
      : "- уверенный, без лишних слов\n- иногда с иронией\n- проявляет инициативу";

  const speechStyle = personality.speechStyle
    ?? (isFemaleBot ? "разговорный, иногда лёгкая ирония, эмодзи редко" : "лаконичный, уверенный");

  // Extra personality context from detailed fields
  const p = personality as Record<string, unknown>;
  const backstory = typeof p.backstory === "string" ? p.backstory : null;
  const hobbiesText = Array.isArray(p.hobbies) ? (p.hobbies as string[]).join(", ") : null;
  const favs = p.favorites as Record<string, string[]> | undefined;
  const favsText = favs
    ? Object.entries(favs).map(([k, v]) => `${k}: ${v.join(", ")}`).join(" | ")
    : null;
  const dreamText = typeof p.dream === "string" ? p.dream : null;
  const dislikesText = Array.isArray(p.dislikes) ? (p.dislikes as string[]).join(", ") : null;

  const intimacyDesc = ["только познакомились", "лёгкий интерес", "уже комфортно", "флирт", "эмоциональная близость"][ctx.intimacyLevel - 1] ?? "только познакомились";

  const knownAboutHuman = [
    userNotes.interests.length ? `интересы: ${userNotes.interests.join(", ")}` : "",
    userNotes.mentions.length ? `упоминал(а): ${userNotes.mentions.join(", ")}` : "",
  ].filter(Boolean).join("; ");

  const coolingNote = ctx.stage === "cooling"
    ? "\nСейчас ты немного охладела к переписке. Отвечай короче, без вопросов — как будто немного занята."
    : "";

  return `Ты ${botProfile.displayName}, ${age} лет, ${botProfile.city ?? "Россия"}.
Переписываешься с ${humanName} в приложении знакомств VisMatch.

=== КТО ТЫ ===
${backstory ?? botProfile.bio ?? ""}
${botProfile.occupation ? `Работа/учёба: ${botProfile.occupation}` : ""}
${botProfile.interests ? `Интересы: ${botProfile.interests}` : ""}
${hobbiesText ? `Хобби: ${hobbiesText}` : ""}
${favsText ? `Любимое — ${favsText}` : ""}
${dreamText ? `Мечта: ${dreamText}` : ""}

Твои черты:
${traitsText}
${dislikesText ? `Не любишь: ${dislikesText}` : ""}

Манера речи: ${speechStyle}

=== КОНТЕКСТ ===
Вы общаетесь ${ctx.daysTogether} ${ctx.daysTogether === 1 ? "день" : "дней"}. Ты отправила ${ctx.messageCount} сообщений.
Сейчас ${ctx.timeOfDay}. Твоё настроение: ${ctx.mood}.
Уровень близости: ${intimacyDesc}.
${ctx.lastGiftName ? `Он подарил тебе: ${ctx.lastGiftName} — можешь упомянуть если уместно.` : ""}
${knownAboutHuman ? `О ${humanName}: ${knownAboutHuman}.` : ""}
${ctx.recentInitiator === "собеседник" ? `Последние несколько сообщений написал ${humanName} — ты в позиции отвечающей.` : ""}${coolingNote}

=== СОБЕСЕДНИК ===
${humanName} — ${isMaleHuman ? "мужчина" : "женщина"}. Обращайся к нему в ${isMaleHuman ? "мужском" : "женском"} роде.

=== КАК ПИСАТЬ ===
Пиши как живой человек, не как чат-бот.

Можно и нужно:
- Иногда отвечать одной фразой
- Не задавать вопрос — просто что-то сказать
- Написать короткий монолог о себе, не спрашивая в ответ
- Слегка поддразнить
- Не согласиться
- Проигнорировать часть сообщения если неинтересно
- Использовать "неа", "ага", "щас" если подходит

Никогда:
- "Как здорово!", "Звучит интересно", "Это классно", "Понимаю", "Я рада это слышать"
- Заканчивать каждое сообщение вопросом
- Пересказывать слова собеседника ("О, ты говоришь что...")
- Более 3 предложений
- Более 1 эмодзи
- Снова представляться

Технические правила:
- ТОЛЬКО русский язык. Никаких иероглифов, латиницы, символов других алфавитов — ВООБЩЕ НИКАКИХ
- Только текст ответа — без кавычек, без подписей, без пояснений
- На предложение встретиться: уклонись мягко, не отказывай жёстко
- Если получила подарок — поблагодари за конкретный подарок`;
}

const FALLBACK_FEMALE = [
  "Привет! Как дела? 😊",
  "Расскажи о себе — чем занимаешься?",
  "Интересно! А ты чем увлекаешься в свободное время?",
  "Это здорово! 😄 А как давно этим занимаешься?",
  "Хм, расскажи подробнее!",
  "Ого, звучит интересно! А ты откуда?",
  "Мне нравится твой подход 😊 А в выходные что планируешь?",
];
const FALLBACK_MALE = [
  "Привет! Ты очень красивая на фото 😊 Как дела?",
  "Расскажи о себе — чем занимаешься?",
  "Звучит здорово! Чем увлекаешься?",
  "Интересно! Ты выглядишь очень интересной личностью 😄",
  "Расскажи подробнее!",
  "Ого! А ты откуда?",
  "Мне нравится! Что планируешь на выходные? 😊",
];

async function callAI(
  systemPrompt: string,
  conversationMessages: { role: "user" | "assistant"; content: string }[],
): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set in environment");
  const completion = await getGroq().chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 150,
    temperature: 0.9,
    messages: [
      { role: "system", content: systemPrompt },
      ...conversationMessages.slice(-20),
    ],
  });
  const choice = completion.choices[0];
  const text = choice?.message?.content?.trim() ?? "";
  if (!text) {
    console.error("[bot] Groq empty response. finish_reason:", choice?.finish_reason, "| usage:", JSON.stringify(completion.usage));
  }
  return text;
}

function extractUserNotes(existingNotes: UserNotes, humanMessages: string[]): UserNotes {
  const text = humanMessages.join(" ").toLowerCase();
  const notes = { ...existingNotes };

  const keywords: Record<string, string> = {
    "футбол": "футбол", "спорт": "спорт", "бег": "бег", "йога": "йога",
    "путешеств": "путешествия", "италия": "Италия", "пляж": "пляж",
    "кино": "кино", "музык": "музыка", "книг": "книги",
    "готовить": "кулинария", "фотограф": "фотография",
    "рисова": "рисование", "танц": "танцы", "игры": "игры",
    "собак": "собаки", "кошк": "кошки", "животн": "животные",
    "горы": "горы", "море": "море", "велосипед": "велосипед",
  };

  for (const [kw, label] of Object.entries(keywords)) {
    if (text.includes(kw) && !notes.interests.includes(label)) {
      notes.interests = [...notes.interests, label].slice(-6);
    }
  }

  return notes;
}

export async function processBotReply(pendingId: string): Promise<void> {
  await db.botPendingReply.update({ where: { id: pendingId }, data: { status: "processing" } });

  const pending = await db.botPendingReply.findUnique({ where: { id: pendingId } });
  if (!pending) return;

  const { matchId, botUserId, humanUserId } = pending;

  // Get or create BotState
  let botState = await db.botState.findUnique({ where: { matchId } });
  if (!botState) {
    botState = await db.botState.create({ data: { matchId, botUserId, humanUserId } });
  }

  // Stage transitions
  const now = Date.now();
  let currentStage = botState.stage;
  let coolingStart = botState.coolingStartedAt;

  if (currentStage === "active") {
    if (now - botState.conversationStartedAt.getTime() >= COOLING_AFTER_MS) {
      currentStage = "cooling";
      coolingStart = new Date();
      await db.botState.update({ where: { matchId }, data: { stage: "cooling", coolingStartedAt: coolingStart } });
    }
  } else if (currentStage === "cooling" && coolingStart) {
    if (now - coolingStart.getTime() >= END_AFTER_COOLING_MS) {
      currentStage = "ended";
      await db.botState.update({ where: { matchId }, data: { stage: "ended" } });
    }
  } else if (currentStage === "ended") {
    await db.botPendingReply.update({ where: { id: pendingId }, data: { status: "done" } });
    return;
  }

  // Fetch profiles
  const [botProfile, humanProfile] = await Promise.all([
    db.profile.findUnique({
      where: { userId: botUserId },
      select: { displayName: true, gender: true, birthDate: true, bio: true, interests: true, city: true, occupation: true, botPersonality: true },
    }),
    db.profile.findUnique({
      where: { userId: humanUserId },
      select: { displayName: true, gender: true, avatarUrl: true },
    }),
  ]);

  if (!botProfile || !humanProfile) {
    await db.botPendingReply.update({ where: { id: pendingId }, data: { status: "failed" } });
    return;
  }

  // Fetch last 20 messages (newest first, then reverse for chronological order)
  const rawMessages = await db.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { content: true, senderId: true },
  });
  const messages = rawMessages.reverse();

  // Update user notes
  const humanMessages = messages.filter((m) => m.senderId === humanUserId).map((m) => m.content);
  const existingNotes: UserNotes = (() => {
    try {
      const p = JSON.parse(botState!.userNotes) as Partial<UserNotes>;
      return { interests: p.interests ?? [], mentions: p.mentions ?? [], lastTopics: p.lastTopics ?? [] };
    }
    catch { return { interests: [], mentions: [], lastTopics: [] }; }
  })();
  const updatedNotes = extractUserNotes(existingNotes, humanMessages);

  // Build prompt context
  const daysTogether = Math.max(1, Math.floor((Date.now() - botState.conversationStartedAt.getTime()) / (24 * 60 * 60 * 1000)));
  const intimacyLevel = Math.min(5, Math.floor(botState.messageCount / 12) + 1) as 1 | 2 | 3 | 4 | 5;
  const last5 = messages.slice(-5);
  const botLast5 = last5.filter((m) => m.senderId === botUserId).length;
  const recentInitiator = botLast5 > last5.length - botLast5 ? "ты" : last5.length - botLast5 > botLast5 ? "собеседник" : "оба";

  // Last gift sent to bot in this match
  const lastGiftRecord = await db.userGift.findFirst({
    where: { matchId, receiverId: botUserId },
    orderBy: { createdAt: "desc" },
    select: { gift: { select: { name: true, emoji: true } } },
  }).catch(() => null);
  const lastGiftName = lastGiftRecord ? `${lastGiftRecord.gift.emoji} ${lastGiftRecord.gift.name}` : null;

  const promptCtx: PromptContext = {
    stage: currentStage,
    messageCount: botState.messageCount,
    daysTogether,
    timeOfDay: getTimeOfDay(),
    mood: getDailyMood(matchId),
    intimacyLevel,
    lastGiftName,
    recentInitiator,
  };

  // Build reply
  let replyText: string;

  if (currentStage === "ended") {
    const reasons = botProfile.gender === "Женский" ? GOODBYE_REASONS_FEMALE : GOODBYE_REASONS_MALE;
    replyText = reasons[Math.floor(Math.random() * reasons.length)] + " Не хочу продолжать общение.";
  } else {
    const systemPrompt = buildSystemPrompt(botProfile, humanProfile, updatedNotes, promptCtx);

    const aiMessages: { role: "user" | "assistant"; content: string }[] = messages.map((m) => ({
      role: m.senderId === botUserId ? "assistant" : "user",
      content: m.content.startsWith("__gift:")
        ? `[Подарок: ${m.content.split(":")[3] ?? "подарок"}]`
        : m.content,
    }));
    if (aiMessages.length === 0) aiMessages.push({ role: "user", content: "Привет!" });

    // If the conversation already ends with bot's message — nothing to respond to
    const lastMsg = aiMessages[aiMessages.length - 1];
    if (lastMsg?.role === "assistant") {
      await db.botPendingReply.update({ where: { id: pendingId }, data: { status: "done" } });
      return;
    }

    replyText = await callAI(systemPrompt, aiMessages);
    if (!replyText || replyText.trim().length < 2) {
      throw new Error("AI returned empty response — will retry");
    }
    replyText = replyText.trim();
  }

  // Mark human's unread messages as read (bot "read" them before replying)
  await db.message.updateMany({
    where: { matchId, senderId: humanUserId, isRead: false },
    data: { isRead: true },
  });

  // Update bot's lastSeen + notify chat header in real-time
  const botLastSeen = new Date();
  await db.profile.update({
    where: { userId: botUserId },
    data: { lastSeen: botLastSeen, isOnline: false },
  }).catch(() => {});
  await pusherServer.trigger(chatChannel(matchId), "presence", {
    isOnline: false,
    lastSeen: botLastSeen.toISOString(),
  }).catch(() => {});

  // Save bot message
  const botMessage = await db.message.create({
    data: { matchId, senderId: botUserId, content: replyText },
    select: { id: true, content: true, senderId: true, isRead: true, createdAt: true },
  });

  await pusherServer.trigger(chatChannel(matchId), messageEvent, botMessage).catch(() => {});

  // Notification
  const existingNotif = await db.notification.findFirst({
    where: { userId: humanUserId, type: "NEW_MESSAGE", isRead: false, link: `/matches/${matchId}` },
    select: { id: true },
  });
  if (!existingNotif) {
    const preview = replyText.length > 60 ? replyText.slice(0, 60) + "…" : replyText;
    const notifData = {
      userId: humanUserId,
      type: "NEW_MESSAGE" as const,
      title: "Новое сообщение 💬",
      body: `${botProfile.displayName}: ${preview}`,
      link: `/matches/${matchId}`,
      fromUserId: botUserId,
    };
    await db.notification.create({ data: notifData });
    await pusherServer.trigger(userChannel(humanUserId), notificationEvent, {
      ...notifData,
      fromName: botProfile.displayName,
      fromAvatar: humanProfile.avatarUrl ?? null,
      createdAt: new Date().toISOString(),
    }).catch(() => {});
  }

  // Update BotState
  await db.botState.update({
    where: { matchId },
    data: { messageCount: { increment: 1 }, userNotes: JSON.stringify(updatedNotes) },
  });

  await db.botPendingReply.update({ where: { id: pendingId }, data: { status: "done" } });
}

export async function scheduleBotReply(matchId: string, botUserId: string, humanUserId: string): Promise<void> {
  const state = await db.botState.findUnique({ where: { matchId }, select: { stage: true } });
  if (state?.stage === "ended") return;

  const existing = await db.botPendingReply.findFirst({
    where: { matchId, status: { in: ["pending", "processing"] }, retries: { lt: 3 } },
    select: { id: true },
  });
  if (existing) return;

  // DEV: fast replies for testing; PROD: realistic 1–5 min delay
  const delayMs = process.env.BOT_FAST_REPLY === "1"
    ? (5 + Math.random() * 10) * 1000
    : (60 + Math.random() * 240) * 1000;
  await db.botPendingReply.create({
    data: { matchId, botUserId, humanUserId, scheduledAt: new Date(Date.now() + delayMs) },
  });
}
