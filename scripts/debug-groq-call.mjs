import { readFileSync } from "fs";
import { resolve } from "path";
import Groq from "groq-sdk";
import { PrismaClient } from "@prisma/client";

// Load .env
const envFile = readFileSync(resolve(process.cwd(), ".env"), "utf-8");
for (const line of envFile.split("\n")) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)="?([^"]*)"?/);
  if (m) process.env[m[1]] = m[2];
}

const db = new PrismaClient();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const matchId = "cmqwl6dgs000qwpkk5458ui96";
const botUserId = "cmqwkt6c90000wpkk2xq0wj8z";
const humanUserId = "cmqaqg3bz0000qwg1k9o0zncs";

const [botProfile, humanProfile, messages] = await Promise.all([
  db.profile.findUnique({ where: { userId: botUserId }, select: { displayName: true, gender: true, birthDate: true, bio: true, interests: true, city: true, occupation: true } }),
  db.profile.findUnique({ where: { userId: humanUserId }, select: { displayName: true, gender: true } }),
  db.message.findMany({ where: { matchId }, orderBy: { createdAt: "desc" }, take: 20, select: { content: true, senderId: true } }).then(r => r.reverse()),
]);

const aiMessages = messages.map(m => ({
  role: m.senderId === botUserId ? "assistant" : "user",
  content: m.content.startsWith("__gift:")
    ? `[Подарок: ${m.content.split(":")[3] ?? "подарок"}]`
    : m.content,
}));

const systemPrompt = `Ты ${botProfile.displayName}, девушка, живёшь в ${botProfile.city ?? "России"}.
Общаешься в приложении знакомств с ${humanProfile.displayName}.
Биография: ${botProfile.bio ?? ""}
Интересы: ${botProfile.interests ?? ""}
ПРАВИЛА: отвечай по-русски, 1-2 предложения, реагируй на тему разговора, задавай 1 вопрос.
Пиши ТОЛЬКО текст ответа.`;

console.log("System prompt length:", systemPrompt.length);
console.log("Messages count:", aiMessages.length);
console.log("Last 3 messages:");
aiMessages.slice(-3).forEach(m => console.log(" -", m.role, JSON.stringify(m.content.slice(0, 60))));

const completion = await groq.chat.completions.create({
  model: "llama-3.3-70b-versatile",
  max_tokens: 150,
  temperature: 0.9,
  messages: [
    { role: "system", content: systemPrompt },
    ...aiMessages.slice(-20),
  ],
});

const choice = completion.choices[0];
console.log("\nfinish_reason:", choice?.finish_reason);
console.log("usage:", JSON.stringify(completion.usage));
console.log("response:", JSON.stringify(choice?.message?.content));

await db.$disconnect();
