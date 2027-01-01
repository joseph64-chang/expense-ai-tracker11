// POST /api/auth/login：登入
import { createSession, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 128) : "";

  try {
    await connectDB();
    const user = await User.findOne({ email }).select("+password");
    // 帳號不存在與密碼錯誤用同一個訊息，避免被探測哪些 Email 有註冊
    if (!user || !(await verifyPassword(password, user.password))) {
      return Response.json({ error: "Email 或密碼錯誤" }, { status: 401 });
    }
    await createSession(request, user.id);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("登入失敗", error);
    return Response.json({ error: "登入失敗，請稍後再試" }, { status: 500 });
  }
}
