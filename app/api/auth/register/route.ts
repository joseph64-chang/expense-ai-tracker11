// POST /api/auth/register：註冊並直接登入
import { createSession, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";

  // 註冊驗證碼放在環境變數 INVITE_CODE（.env.local），不寫進程式碼
  // 沒有設定時一律拒絕註冊
  const inviteCode = process.env.INVITE_CODE;
  if (!inviteCode || code !== inviteCode) return fail("驗證碼錯誤", 403);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) return fail("Email 格式不正確", 400);
  if (password.length < 8 || password.length > 128) return fail("密碼需為 8 到 128 個字元", 400);
  if (!name || name.length > 30) return fail("名稱需為 1 到 30 個字", 400);

  try {
    await connectDB();
    await User.init(); // 確保 email 唯一索引已建立
    const first = (await User.countDocuments()) === 0;
    // role 由伺服器決定，不接受前端傳入
    const user = await User.create({
      email,
      name,
      password: await hashPassword(password),
      role: first ? "admin" : "user",
    });
    await createSession(request, user.id);
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return fail("這個 Email 已經註冊過", 409);
    console.error("註冊失敗", error);
    return fail("註冊失敗，請稍後再試", 500);
  }
}
