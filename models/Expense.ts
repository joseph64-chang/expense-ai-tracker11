// Mongoose 資料模型：一次輸入存成一份文件，裡面可有多筆帳目
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";
import { CATEGORIES } from "@/lib/types";

// 單筆帳目（不另外產生 _id，以陣列序號辨識）
const itemSchema = new Schema(
  {
    type: { type: String, enum: ["expense", "income"], required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    date: { type: String, required: true },
  },
  { _id: false },
);

// 整份文件
const expenseSchema = new Schema(
  {
    // 記帳人（必填：沒有使用者的帳目無法寫入）
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // 使用者原本輸入的文字
    rawText: { type: String, required: true },
    items: { type: [itemSchema], required: true },
    // 分析時使用的模型
    aiModel: { type: String, required: true },
  },
  // 自動記錄 createdAt / updatedAt
  { timestamps: true },
);

type Expense = InferSchemaType<typeof expenseSchema>;

// 開發模式熱重載時，避免重複註冊同名模型
export default (models.Expense as Model<Expense>) ??
  model<Expense>("Expense", expenseSchema);
