import type { NextRequest } from "next/server";
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Expense from "@/models/Expense";
import User from "@/models/User";

// GET /api/expenses?month=2026-12 取得該月項目
// GET /api/expenses?year=2026    取得整年項目
export async function GET(request: NextRequest) {
  // 共用帳本：登入者都能看到全部帳目
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const params = request.nextUrl.searchParams;
  const month = params.get("month");
  const year = params.get("year");
  if (month ? !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) : !/^\d{4}$/.test(year ?? "")) {
    return Response.json({ error: "請提供 month=YYYY-MM 或 year=YYYY" }, { status: 400 });
  }
  // 日期字串的開頭：月份是 "2026-12-"，整年是 "2026-"
  const prefix = `${month ?? year}-`;

  try {
    await connectDB();
    // 先找出含有該期間項目的文件
    const docs = await Expense.find({ "items.date": { $regex: `^${prefix}` } })
      .sort({ createdAt: -1 })
      .lean();

    // 一次查出記帳人的名稱
    const users = await User.find({ _id: { $in: docs.map((doc) => doc.userId) } }).lean();
    const names = new Map(users.map((u) => [String(u._id), u.name]));

    // 攤平成一筆一筆，id 為「文件 _id-項目序號」
    const items = docs.flatMap((doc) =>
      doc.items
        .map((item, index) => ({
          id: `${doc._id}-${index}`,
          type: item.type,
          description: item.description,
          amount: item.amount,
          currency: item.currency,
          category: item.category,
          date: item.date,
          userName: names.get(String(doc.userId)) ?? "已刪除的使用者",
          canEdit: user.role === "admin" || String(doc.userId) === user.id,
        }))
        // 同一份文件可能跨期間，只留下查詢範圍內的
        .filter((item) => item.date.startsWith(prefix)),
    );

    return Response.json({ items });
  } catch (error) {
    console.error("讀取失敗", error);
    return Response.json({ error: "讀取記帳資料失敗" }, { status: 500 });
  }
}
