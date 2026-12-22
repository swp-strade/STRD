import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";
export async function requireTenant() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 }) } as const;
  const user = await db.user.findFirst({ where: { id: session.userId, tenantId: session.tenantId, active: true }, select: { id: true, tenantId: true, role: true, name: true } });
  if (!user) return { error: NextResponse.json({ error: "SESSION_INVALID" }, { status: 401 }) } as const;
  return { user } as const;
}
export function requirePlatformSecret(request: Request) {
  const expected = process.env.PLATFORM_ADMIN_SECRET;
  const supplied = request.headers.get("x-swp-platform-secret");
  return Boolean(expected && expected.length >= 32 && supplied && supplied === expected);
}
