// MongoDB 連線工具
import mongoose from "mongoose";

// 開發模式熱重載時重複使用同一個連線
const globalForMongoose = globalThis as unknown as {
  mongoosePromise?: Promise<typeof mongoose>;
};

// 取得資料庫連線；第一次呼叫時建立，之後重複使用
export function connectDB() {
  // 連線字串放在 .env.local
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("缺少環境變數 MONGODB_URI");

  globalForMongoose.mongoosePromise ??= mongoose.connect(uri).catch((error) => {
    // 連線失敗時清掉快取，下次請求才能重試
    globalForMongoose.mongoosePromise = undefined;
    throw error;
  });

  return globalForMongoose.mongoosePromise;
}
