import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

const schema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
  confirmPassword: z.string().min(12).max(200),
}).refine(v => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "PASSWORD_MISMATCH" });

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  const user = await db.user.findFirst({ where: { id: session.userId, tenantId: session.tenantId, active: true } });
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "CURRENT_PASSWORD_INVALID" }, { status: 400 });
  }
  if (await bcrypt.compare(parsed.data.newPassword, user.passwordHash)) {
    return NextResponse.json({ error: "PASSWORD_UNCHANGED" }, { status: 400 });
  }
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await db.user.update({ where: { id: user.id }, data: { passwordHash } });
  await db.auditLog.create({ data: { tenantId: user.tenantId, userId: user.id, action: "CHANGE_PASSWORD", entity: "USER", entityId: user.id } });
  return NextResponse.json({ ok: true });
}
