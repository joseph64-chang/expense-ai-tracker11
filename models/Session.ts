// 登入工作階段：cookie 存隨機 token，資料庫只存它的雜湊
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  // 到期後由 MongoDB 自動刪除
  expiresAt: { type: Date, required: true, expires: 0 },
});

type Session = InferSchemaType<typeof sessionSchema>;

export default (models.Session as Model<Session>) ?? model<Session>("Session", sessionSchema);
