import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const schema = z.object({
  tenantName: z.string().trim().min(2).max(120),
  tenantSlug: z.string().trim().min(3).max(80).regex(/^[a-z0-9][a-z0-9-]*$/),
  ownerName: z.string().trim().min(2).max(100),
  username: z.string().trim().min(3).max(100),
  password: z.string().min(12).max(200),
  businessType: z.enum(["PHARMACY", "RESTAURANT", "CAFE", "SUPERMARKET"]),
});

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.PLATFORM_ADMIN_SECRET ?? "";
    const suppliedSecret = request.headers.get("x-platform-admin-secret") ?? "";
    if (expectedSecret.length < 32 || !safeEqual(expectedSecret, suppliedSecret)) {
      return NextResponse.json({ error: "INVALID_SETUP_KEY" }, { status: 401 });
    }

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    if (await db.tenant.count() > 0) {
      return NextResponse.json({ error: "BOOTSTRAP_ALREADY_COMPLETED" }, { status: 409 });
    }

    const { tenantName, tenantSlug, ownerName, username, password, businessType } = parsed.data;
    const tenantId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 12);

    await db.$transaction([
      db.tenant.create({
        data: { id: tenantId, name: tenantName, slug: tenantSlug, businessType },
      }),
      db.user.create({
        data: {
          tenantId,
          name: ownerName,
          username,
          passwordHash,
          role: "OWNER",
          active: true,
        },
      }),
      db.warehouse.create({
        data: { tenantId, name: "المخزن الرئيسي", active: true },
      }),
    ]);

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "SETUP_FAILED" }, { status: 500 });
  }
}
