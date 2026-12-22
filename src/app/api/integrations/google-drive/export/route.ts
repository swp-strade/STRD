import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { exportTenantWorkbook } from "@/lib/google-drive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.role !== "OWNER") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    const result = await exportTenantWorkbook(session.tenantId);
    return NextResponse.json({ ok: true, data: result });
  } catch (error) {
    const code = error instanceof Error ? error.message : "EXPORT_FAILED";
    const status = code === "GOOGLE_DRIVE_NOT_CONFIGURED" ? 503 : 500;
    return NextResponse.json({ error: code }, { status });
  }
}
