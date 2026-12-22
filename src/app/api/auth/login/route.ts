import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";
const schema = z.object({ company: z.string().min(1).max(80), username: z.string().min(1).max(100), password: z.string().min(1).max(200) });
export async function POST(request: Request) {
 try {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const { company, username, password } = parsed.data;
  const user = await db.user.findFirst({ where: { username, active: true, tenant: { slug: company } }, select: { id:true, name:true, passwordHash:true, role:true, tenantId:true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
  await createSession({ userId:user.id, tenantId:user.tenantId, role:user.role, name:user.name });
  await db.auditLog.create({ data: { tenantId:user.tenantId, userId:user.id, action:"LOGIN", entity:"SESSION" } });
  return NextResponse.json({ ok:true });
 } catch { return NextResponse.json({ error:"SERVER_ERROR" }, { status:500 }); }
}
