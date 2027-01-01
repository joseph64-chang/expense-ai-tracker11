// 呼叫 Google Gemini，把一段文字分析成帳目（只在伺服器端使用）
import { GoogleGenAI } from "@google/genai";
import { CATEGORIES, type ExpenseItem } from "@/lib/types";

// 使用的模型，要更換改這裡即可
export const MODEL = "gemini-3.8-flash";

// 規定 AI 回傳的 JSON 格式，避免回傳自由文字
const schema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["expense", "income"] },
          description: { type: "string" },
          amount: { type: "number" },
          currency: { type: "string", description: "ISO 4217，例如 TWD" },
          category: { type: "string", enum: [...CATEGORIES] },
          date: { type: "string", description: "YYYY-MM-DD" },
        },
        required: ["type", "description", "amount", "currency", "category", "date"],
      },
    },
  },
  required: ["items"],
};

// 輸入使用者的文字，回傳解析出的帳目（可能是空陣列）
export async function analyzeText(text: string): Promise<ExpenseItem[]> {
  const apiKey = process.env.GOOGLEAI_API_KEY;
  if (!apiKey) throw new Error("缺少環境變數 GOOGLEAI_API_KEY");

  const ai = new GoogleGenAI({ apiKey });
  // 以台灣時區的今天為基準（en-CA 格式剛好是 YYYY-MM-DD）
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });

  const interaction = await ai.interactions.create({
    model: MODEL,
    // 不要求 Google 保存這次互動紀錄
    store: false,
    // 給 AI 的指示：角色與解析規則
    system_instruction: `你是記帳助手。從使用者的文字中找出每一筆收入或支出。
今天是 ${today}，「昨天」等相對日期請換算成實際日期，未提到日期就用今天。
未提到幣別時用 TWD。金額一律為正數。沒有任何記帳資訊時回傳空陣列，不要自行編造。`,
    input: text,
    response_format: { type: "text", mime_type: "application/json", schema },
  });

  if (!interaction.output_text) throw new Error("AI 沒有回傳內容");
  return (JSON.parse(interaction.output_text) as { items: ExpenseItem[] }).items;
}
