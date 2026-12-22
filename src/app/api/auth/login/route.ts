import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";

const schema = z.object({
  databaseName: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-]*$/),
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

async function ensureLocalDemoAccounts() {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE !== "true") {
    throw new Error("DEMO_MODE_DISABLED");
  }
  const tenant = await db.tenant.upsert({
    where: { slug: "demo" },
    update: {},
    create: { name: "شركة تجريبية SWP", slug: "demo", businessType: "SUPERMARKET" },
  });
  const passwordHash = await bcrypt.hash("123", 10);
  await db.user.upsert({
    where: { tenantId_username: { tenantId: tenant.id, username: "admin" } },
    update: { name: "مدير النظام التجريبي", passwordHash, role: "OWNER", active: true },
    create: { tenantId: tenant.id, name: "مدير النظام التجريبي", username: "admin", passwordHash, role: "OWNER" },
  });
  await db.user.upsert({
    where: { tenantId_username: { tenantId: tenant.id, username: "user" } },
    update: { name: "مستخدم تجريبي", passwordHash, role: "CASHIER", active: true },
    create: { tenantId: tenant.id, name: "مستخدم تجريبي", username: "user", passwordHash, role: "CASHIER" },
  });
  const warehouse = await db.warehouse.findFirst({ where: { tenantId: tenant.id } });
  if (!warehouse) await db.warehouse.create({ data: { tenantId: tenant.id, name: "المخزن الرئيسي" } });
}

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    const { databaseName, username, password } = parsed.data;

    if (process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true") {
      await ensureLocalDemoAccounts();
    }

    // The browser supplies a tenant slug, never a SQL connection string.
    const user = await db.user.findFirst({
      where: { username, active: true, tenant: { slug: databaseName } },
      select: { id: true, name: true, passwordHash: true, role: true, tenantId: true },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }
    await createSession({ userId: user.id, tenantId: user.tenantId, role: user.role, name: user.name });
    await db.auditLog.create({ data: { tenantId: user.tenantId, userId: user.id, action: "LOGIN", entity: "SESSION" } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
