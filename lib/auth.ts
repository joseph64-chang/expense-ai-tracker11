// 密碼雜湊與登入狀態管理（只在伺服器端使用）
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import type { CurrentUser } from "@/lib/types";
import Session from "@/models/Session";
import User from "@/models/User";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 30; // 保持登入 30 天（秒）
const scryptAsync = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

// 儲存格式：salt:hash
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(Buffer.from(hash, "hex"), await scryptAsync(password, salt, 64));
}

// 建立工作階段並寫入 cookie
export async function createSession(request: Request, userId: string) {
  const token = randomBytes(32).toString("hex");
  await Session.create({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + MAX_AGE * 1000) });
  const https =
    request.headers.get("x-forwarded-proto") === "https" || new URL(request.url).protocol === "https:";
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // 前端 JavaScript 讀不到
    sameSite: "lax", // 其他網站送來的請求不帶 cookie
    secure: https,
    path: "/",
    maxAge: MAX_AGE,
  });
}

// 取得目前登入者；未登入回傳 null
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await connectDB();
  const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean();
  const user = session && (await User.findById(session.userId).lean());
  return user ? { id: String(user._id), email: user.email, name: user.name, role: user.role } : null;
}

// 登出：刪除工作階段與 cookie
export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  store.delete(COOKIE);
  if (!token) return;
  await connectDB();
  await Session.deleteOne({ tokenHash: sha256(token) });
}

export const unauthorized = () => Response.json({ error: "請先登入" }, { status: 401 });
