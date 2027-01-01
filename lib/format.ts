// 畫面顯示用的小工具
import type { ExpenseItem } from "@/lib/types";

// 各分類對應的圖示
export const ICONS: Record<ExpenseItem["category"], string> = {
  餐飲: "🍱", 交通: "🚗", 購物: "🛍️", 娛樂: "🎮", 居住: "🏠",
  醫療: "💊", 教育: "📚", 薪資: "💰", 其他: "📌",
};

// 各分類圖示的淡色底
export const TINTS: Record<ExpenseItem["category"], string> = {
  餐飲: "bg-orange-100", 交通: "bg-sky-100", 購物: "bg-pink-100", 娛樂: "bg-violet-100", 居住: "bg-teal-100",
  醫療: "bg-rose-100", 教育: "bg-indigo-100", 薪資: "bg-emerald-100", 其他: "bg-slate-100",
};

// 金額格式化：台幣顯示 $，其他幣別顯示代碼
export const money = (amount: number, currency = "TWD") =>
  `${currency === "TWD" ? "$" : `${currency} `}${amount.toLocaleString("zh-TW")}`;

// 依幣別分開加總，TWD 排第一
export function sumByCurrency(items: ExpenseItem[], type: ExpenseItem["type"]) {
  const sums = new Map<string, number>();
  for (const item of items) {
    if (item.type !== type) continue;
    sums.set(item.currency, (sums.get(item.currency) ?? 0) + item.amount);
  }
  return [...sums].sort(([a], [b]) => Number(b === "TWD") - Number(a === "TWD") || a.localeCompare(b));
}
