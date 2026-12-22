import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";

const lineSchema = z.object({
  accountId: z.string().min(1),
  sourceKey: z.string().min(1).max(120),
  nature: z.enum(["DEBIT", "CREDIT"]),
  description: z.string().max(300).optional(),
  sortOrder: z.number().int().default(0),
  active: z.boolean().default(true),
});
const schema = z.object({
  key: z.string().min(2).max(100).regex(/^[a-zA-Z0-9_.-]+$/),
  name: z.string().min(2).max(160),
  screenName: z.string().min(2).max(160),
  active: z.boolean().default(true),
  lines: z.array(lineSchema).min(2).max(100),
});

export async function GET() {
  const auth = await requireTenant("settings");
  if ("error" in auth) return auth.error;
  const data = await db.accountingRule.findMany({
    where: { tenantId: auth.user.tenantId },
    include: {
      lines: {
        include: { account: { select: { id: true, code: true, name: true, nature: true } } },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: [{ screenName: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const auth = await requireTenant("settings");
  if ("error" in auth) return auth.error;
  if (!["OWNER", "MANAGER", "ACCOUNTANT"].includes(auth.user.role))
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const accountIds = [...new Set(input.lines.map(x => x.accountId))];
  const accounts = await db.account.findMany({ where: { tenantId: auth.user.tenantId, id: { in: accountIds } }, select: { id: true } });
  if (accounts.length !== accountIds.length) return NextResponse.json({ error: "ACCOUNT_NOT_FOUND" }, { status: 400 });
  const result = await db.$transaction(async tx => {
    const rule = await tx.accountingRule.upsert({
      where: { tenantId_key: { tenantId: auth.user.tenantId, key: input.key } },
      create: { tenantId: auth.user.tenantId, key: input.key, name: input.name, screenName: input.screenName, active: input.active },
      update: { name: input.name, screenName: input.screenName, active: input.active },
    });
    await tx.accountingRuleLine.deleteMany({ where: { ruleId: rule.id } });
    await tx.accountingRuleLine.createMany({ data: input.lines.map(line => ({ ...line, ruleId: rule.id })) });
    return tx.accountingRule.findUnique({
      where: { id: rule.id },
      include: {
        lines: {
          include: { account: { select: { id: true, code: true, name: true, nature: true } } },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
  });
  await db.auditLog.create({ data: { tenantId: auth.user.tenantId, userId: auth.user.id, action: "UPSERT", entity: "ACCOUNTING_RULE", entityId: result?.id, metadata: { key: input.key, lines: input.lines.length } } });
  return NextResponse.json({ data: result });
}
