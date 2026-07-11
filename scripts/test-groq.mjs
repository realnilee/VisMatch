import Groq from "groq-sdk";

const groq = new Groq({ apiKey: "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" });

try {
  const res = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 80,
    messages: [
      { role: "system", content: "Ты девушка на сайте знакомств. Отвечай по-русски, коротко и мило." },
      { role: "user", content: "Привет! Как дела?" }
    ],
  });
  console.log("✓ Groq работает!");
  console.log("Ответ бота:", res.choices[0].message.content);
} catch(e) {
  console.error("✗ Ошибка:", e.message);
}
