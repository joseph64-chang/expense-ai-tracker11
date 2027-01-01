// PATCH / DELETE /api/expenses/[id]：修改或刪除單筆帳目
import { isValidObjectId } from "mongoose";
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { CATEGORIES, type CurrentUser, type ExpenseItem } from "@/lib/types";
import Expense from "@/models/Expense";

// id 格式為「文件 _id-項目序號」
// 比對資料是否被改過時要檢查的欄位
const FIELDS = ["type", "description", "amount", "currency", "category", "date"] as const;

// 驗證前端送來的內容，不合格回傳 null
function parseItem(value: unknown): ExpenseItem | null {
  const v = value as Partial<ExpenseItem> | null | undefined;
  const description = typeof v?.description === "string" ? v.description.trim() : "";
  if (
    !v ||
    (v.type !== "expense" && v.type !== "income") ||
    !description || description.length > 100 ||
    typeof v.amount !== "number" || !Number.isFinite(v.amount) || v.amount < 0 ||
    typeof v.currency !== "string" || !/^[A-Z]{3}$/.test(v.currency) ||
    !CATEGORIES.includes(v.category as ExpenseItem["category"]) ||
    typeof v.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) ||
    Number.isNaN(Date.parse(v.date)) || new Date(v.date).toISOString().slice(0, 10) !== v.date
  ) {
    return null;
  }
  return {
    type: v.type, description, amount: v.amount, currency: v.currency,
    category: v.category as ExpenseItem["category"], date: v.date,
  };
}

// 統一的錯誤回應格式
const fail = (error: string, status: number) => Response.json({ error }, { status });
const CHANGED = "這筆資料已經變動，請重新整理後再試";

// next 為 null 代表刪除
async function change(user: CurrentUser, id: string, before: Partial<ExpenseItem>, next: ExpenseItem | null) {
  const [docId, indexText] = id.split("-");
  const index = Number(indexText);
  if (!isValidObjectId(docId) || !/^\d+$/.test(indexText ?? "")) return fail("找不到這筆資料", 404);

  try {
    await connectDB();
    const doc = await Expense.findById(docId).lean();
    // before 是使用者畫面上看到的內容；不一致代表序號可能已位移
    const current = doc?.items[index];
    // 只有記帳人本人或 admin 可以修改、刪除
    if (doc && user.role !== "admin" && String(doc.userId) !== user.id) {
      return fail("只能修改自己記的帳目", 403);
    }
    if (!doc || !current || FIELDS.some((key) => current[key] !== before?.[key])) {
      return fail(CHANGED, 409);
    }

    // 組出修改後（或刪除後）的項目陣列
    const items = next
      ? doc.items.map((item, i) => (i === index ? next : item))
      : doc.items.filter((_, i) => i !== index);

    // 條件包含原本的 items，期間若被其他人改過就不會覆蓋
    const filter = { _id: docId, items: doc.items };
    // 整份文件沒有項目時，直接刪除文件
    const matched = items.length
      ? (await Expense.updateOne(filter, { items })).matchedCount
      : (await Expense.deleteOne(filter)).deletedCount;

    return matched ? Response.json({ ok: true }) : fail(CHANGED, 409);
  } catch (error) {
    console.error("更新失敗", error);
    return fail("資料庫操作失敗", 500);
  }
}

// 修改
export async function PATCH(request: Request, ctx: RouteContext<"/api/expenses/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  const next = parseItem(body?.item);
  if (!next) return fail("內容不完整或格式錯誤", 400);
  return change(user, (await ctx.params).id, body.before, next);
}

// 刪除
export async function DELETE(request: Request, ctx: RouteContext<"/api/expenses/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  return change(user, (await ctx.params).id, body?.before, null);
}
