// 前後端共用的型別與常數（不含任何伺服器套件，前端可以放心引用）
// 記帳分類；AI 分析、資料庫驗證、編輯選單都以這份清單為準
export const CATEGORIES = [
  "餐飲", "交通", "購物", "娛樂", "居住", "醫療", "教育", "薪資", "其他",
] as const;

// 一筆帳目
export type ExpenseItem = {
  // expense=支出、income=收入
  type: "expense" | "income";
  description: string;
  amount: number;
  // ISO 4217 幣別代碼，例如 TWD
  currency: string;
  category: (typeof CATEGORIES)[number];
  date: string; // YYYY-MM-DD
};

// 目前登入的使用者（不含密碼）
export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
};
