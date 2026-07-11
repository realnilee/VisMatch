/**
 * Processes all pending bot replies directly — bypasses Next.js/cron.
 * Run: node scripts/process-bot-now.mjs
 */
import { PrismaClient } from "@prisma/client";
import Groq from "groq-sdk";
import Pusher from "pusher";
import { readFileSync } from "fs";
import { resolve } from "path";

// Manual .env parse (no dotenv dependency)
try {
  const envFile = readFileSync(resolve(process.cwd(), ".env"), "utf-8");
  for (const line of envFile.split("\n")) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)="?([^"]*)"?/);
    if (m) process.env[m[1]] = m[2];
  }
} catch {}

const db = new PrismaClient();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY,
  secret: process.env.PUSHER_SECRET,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
  useTLS: true,
});

async function main() {
  // Reset stuck retries
  const reset = await db.botPendingReply.updateMany({
    where: { status: "pending", retries: { gte: 3 } },
    data: { retries: 0 },
  });
  if (reset.count > 0) console.log(`↩ Сброшено ${reset.count} зависших попыток`);

  const pending = await db.botPendingReply.findMany({
    where: { status: "pending", scheduledAt: { lte: new Date() } },
    orderBy: { scheduledAt: "asc" },
    take: 10,
  });

  console.log(`📬 Найдено ${pending.length} ожидающих ответов\n`);
  if (pending.length === 0) {
    console.log("Нечего обрабатывать. Убедись что ты написал боту — тогда появится запись.");
    return;
  }

  for (const p of pending) {
    console.log(`⚙  Обрабатываю matchId=${p.matchId} botUserId=${p.botUserId}`);

    try {
      await db.botPendingReply.update({ where: { id: p.id }, data: { status: "processing" } });

      // Profiles
      const [botProfile, humanProfile] = await Promise.all([
        db.profile.findUnique({ where: { userId: p.botUserId }, select: { displayName: true, gender: true, bio: true, city: true } }),
        db.profile.findUnique({ where: { userId: p.humanUserId }, select: { displayName: true, gender: true } }),
      ]);
      console.log(`   Бот: ${botProfile?.displayName}, Человек: ${humanProfile?.displayName}`);

      if (!botProfile || !humanProfile) {
        console.error("   ✗ Профиль не найден!");
        await db.botPendingReply.update({ where: { id: p.id }, data: { status: "failed" } });
        continue;
      }

      // Last messages
      const messages = await db.message.findMany({
        where: { matchId: p.matchId },
        orderBy: { createdAt: "asc" },
        take: 20,
        select: { content: true, senderId: true },
      });
      console.log(`   История: ${messages.length} сообщений`);

      const aiMessages = messages.map((m) => ({
        role: m.senderId === p.botUserId ? "assistant" : "user",
        content: m.content,
      }));
      if (aiMessages.length === 0) aiMessages.push({ role: "user", content: "Привет!" });

      // Generate reply
      let replyText;
      try {
        const systemPrompt = `Ты ${botProfile.displayName}, ${botProfile.gender === "Женский" ? "девушка" : "парень"} ${botProfile.city ?? ""} на сайте знакомств. Отвечай по-русски, коротко (1-2 предложения), живо, без формальностей. Не представляйся заново.`;
        console.log("   Вызываю Groq...");
        const res = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          max_tokens: 150,
          temperature: 0.9,
          messages: [
            { role: "system", content: systemPrompt },
            ...aiMessages.slice(-20),
          ],
        });
        replyText = res.choices[0]?.message?.content?.trim() ?? "";
        console.log(`   Groq ответил: "${replyText}"`);
      } catch (aiErr) {
        console.warn(`   ⚠ Groq ошибка: ${aiErr.message?.slice(0, 100)} — использую заглушку`);
        const fallbacks = ["Расскажи о себе 😊", "Интересно! А ты чем занимаешься?", "Привет! Как твои дела?"];
        replyText = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      }

      // Mark human messages as read + update bot lastSeen
      await db.message.updateMany({
        where: { matchId: p.matchId, senderId: p.humanUserId, isRead: false },
        data: { isRead: true },
      });
      await db.profile.update({
        where: { userId: p.botUserId },
        data: { lastSeen: new Date(), isOnline: false },
      }).catch(() => {});

      // Save message
      const msg = await db.message.create({
        data: { matchId: p.matchId, senderId: p.botUserId, content: replyText },
        select: { id: true, content: true, senderId: true, isRead: true, createdAt: true },
      });
      console.log(`   ✓ Сообщение сохранено: "${msg.content}"`);

      // Pusher
      try {
        await pusher.trigger(`private-chat-${p.matchId}`, "new-message", msg);
        console.log("   ✓ Pusher уведомление отправлено");
      } catch (pushErr) {
        console.warn("   ⚠ Pusher:", pushErr.message?.slice(0, 60));
      }

      // BotState update
      await db.botState.upsert({
        where: { matchId: p.matchId },
        create: { matchId: p.matchId, botUserId: p.botUserId, humanUserId: p.humanUserId, messageCount: 1 },
        update: { messageCount: { increment: 1 } },
      });

      await db.botPendingReply.update({ where: { id: p.id }, data: { status: "done" } });
      console.log(`   ✅ Готово!\n`);

    } catch (err) {
      console.error(`   ✗ Ошибка: ${err.message}`);
      console.error(err.stack?.slice(0, 500));
      await db.botPendingReply.update({
        where: { id: p.id },
        data: { status: "pending", retries: { increment: 1 } },
      }).catch(() => {});
    }
  }
}

main().finally(() => db.$disconnect());
