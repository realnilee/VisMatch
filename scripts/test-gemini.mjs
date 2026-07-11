import { GoogleGenerativeAI } from "@google/generative-ai";

const KEY = "AQ.Ab8RN6Ju8JtVyX9c8QZP5cvgptwUh-WqbyihVCKM_6q3E0U9UQ";

const MODELS = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash-8b",
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash-exp",
  "gemini-pro",
];

for (const modelName of MODELS) {
  try {
    const genAI = new GoogleGenerativeAI(KEY);
    const model = genAI.getGenerativeModel({ model: modelName });
    const res = await model.generateContent("Hi");
    console.log(`✓ ${modelName}: ${res.response.text().slice(0, 60)}`);
    break;
  } catch(e) {
    const code = e.status ?? e.message?.match(/\[(\d+)/)?.[1] ?? "?";
    console.log(`✗ ${modelName}: [${code}] ${e.message?.split("\n")[0].slice(0, 80)}`);
  }
}
