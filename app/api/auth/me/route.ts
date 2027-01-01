// GET /api/auth/me：目前登入者
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return Response.json({ user });
}
