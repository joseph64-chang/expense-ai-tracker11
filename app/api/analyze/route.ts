// POST /api/analyze：AI 分析文字並存入資料庫
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { analyzeText, MODEL } from "@/lib/analyze";
import { connectDB } from "@/lib/mongodb";
import Expense from "@/models/Expense";

// 輸入字數上限
const MAX_LENGTH = 1000;

// 流程：確認登入 → 檢查輸入 → AI 分析 → 寫入資料庫
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";

  if (!text || text.length > MAX_LENGTH) {
    return Response.json(
      { error: `請輸入 1 到 ${MAX_LENGTH} 字的文字` },
      { status: 400 },
    );
  }

  let items;
  try {
    items = await analyzeText(text);
  } catch (error) {
    console.error("AI 分析失敗", error);
    return Response.json({ error: "AI 分析失敗，請稍後再試" }, { status: 502 });
  }

  // 沒有記帳內容就不寫入
  if (items.length === 0) {
    return Response.json({ items, saved: false });
  }

  // 分析成功但儲存失敗時，仍把分析結果回傳
  try {
    await connectDB();
    const doc = await Expense.create({ userId: user.id, rawText: text, items, aiModel: MODEL });
    return Response.json({ id: doc.id, items, saved: true }, { status: 201 });
  } catch (error) {
    console.error("儲存失敗", error);
    return Response.json({ error: "儲存到資料庫失敗", items }, { status: 500 });
  }
}
