import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePlatformSecret } from "@/lib/tenant";
import { exportTenantWorkbook } from "@/lib/google-drive";

const schema = z.object({
  name: z.string().min(2),
  slug: z.string().min(3).max(80).regex(/^[a-z0-9][a-z0-9-]*$/),
  businessType: z.enum(["PHARMACY", "RESTAURANT", "CAFE", "SUPERMARKET"]),
});

export async function GET(request: Request) {
  if (!requirePlatformSecret(request)) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const tenants = await db.tenant.findMany({
    select: { id: true, name: true, slug: true, businessType: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: tenants });
}

export async function POST(request: Request) {
  if (!requirePlatformSecret(request)) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });

  try {
    const tenant = await db.tenant.create({ data: parsed.data });
    let drive: { status: "created"; fileName: string; fileId: string; folderId: string } | { status: "pending"; reason: string };
    try {
      const exported = await exportTenantWorkbook(tenant.id);
      drive = { status: "created", fileName: exported.fileName, fileId: exported.fileId, folderId: exported.folderId };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "DRIVE_EXPORT_FAILED";
      drive = { status: "pending", reason };
    }
    return NextResponse.json({ data: { ...tenant, driveWorkbook: drive } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "TENANT_SLUG_EXISTS" }, { status: 409 });
  }
}
