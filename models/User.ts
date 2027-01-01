// 使用者資料模型
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // 只存雜湊值；select: false 代表查詢時預設不帶出
    password: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    // admin 可以修改、刪除所有人的帳目
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
  },
  { timestamps: true },
);

type User = InferSchemaType<typeof userSchema>;

export default (models.User as Model<User>) ?? model<User>("User", userSchema);
