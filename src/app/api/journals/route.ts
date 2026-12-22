import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";

const schema = z.object({
  entryDate: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/),
  description: z.string().min(2).max(500),
  dueDate: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/).nullable().optional(),
  checkNumber: z.string().max(100).nullable().optional(),
  lines: z.array(z.object({
    accountId: z.string().min(1),
    description: z.string().max(300).optional(),
    debit: z.number().nonnegative(),
    credit: z.number().nonnegative(),
  })).min(2).max(100),
});

export async function GET() {
  const auth = await requireTenant("journals");
  if ("error" in auth) return auth.error;
  const data = await db.journalEntry.findMany({
    where: { tenantId: auth.user.tenantId },
    include: { lines: { include: { account: { select: { code: true, name: true } } } } },
    orderBy: { entryDate: "desc" }, take: 200,
  });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const auth = await requireTenant("journals");
  if ("error" in auth) return auth.error;
  if (!["OWNER", "MANAGER", "ACCOUNTANT"].includes(auth.user.role))
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const debit = input.lines.reduce((v, l) => v + l.debit, 0);
  const credit = input.lines.reduce((v, l) => v + l.credit, 0);
  if (Math.round(debit * 100) !== Math.round(credit * 100) ||
      input.lines.some(l => (l.debit > 0) === (l.credit > 0)))
    return NextResponse.json({ error: "UNBALANCED_ENTRY" }, { status: 400 });
  const ids = [...new Set(input.lines.map(l => l.accountId))];
  const accounts = await db.account.findMany({
    where: { id: { in: ids }, tenantId: auth.user.tenantId },
    select: { id: true, code: true, name: true },
  });
  if (accounts.length !== ids.length) return NextResponse.json({ error: "ACCOUNT_NOT_FOUND" }, { status: 400 });
  const accountMap = new Map(accounts.map(a => [a.id, a]));
  try {
    const result = await db.$transaction(async tx => {
      const count = await tx.journalEntry.count({ where: { tenantId: auth.user.tenantId } });
      const number = "JV-" + String(count + 1).padStart(7, "0");
      const date = new Date(input.entryDate + "T00:00:00.000Z");
      const entry = await tx.journalEntry.create({
        data: {
          tenantId: auth.user.tenantId, number, entryDate: date,
          description: input.description, createdBy: auth.user.id,
          lines: { create: input.lines.map(l => ({
            accountId: l.accountId, description: l.description,
            debit: new Prisma.Decimal(l.debit.toFixed(2)),
            credit: new Prisma.Decimal(l.credit.toFixed(2)),
          })) },
        },
      });
      const movement = await tx.financialMovement.create({
        data: {
          tenantId: auth.user.tenantId, movementDate: date,
          movementName: "قيد يومية", movementNumber: number,
          description: input.description,
          dueDate: input.dueDate ? new Date(input.dueDate + "T00:00:00.000Z") : null,
          checkNumber: input.checkNumber || null, userId: auth.user.id, userName: auth.user.name,
          journalEntryId: entry.id, sourceType: "JOURNAL_ENTRY", sourceId: entry.id,
          lines: { create: input.lines.map(l => {
            const account = accountMap.get(l.accountId)!;
            return {
              accountId: l.accountId, accountCode: account.code, accountName: account.name,
              debit: new Prisma.Decimal(l.debit.toFixed(2)),
              credit: new Prisma.Decimal(l.credit.toFixed(2)),
              description: l.description || input.description,
            };
          }) },
        },
      });
      await tx.auditLog.create({
        data: { tenantId: auth.user.tenantId, userId: auth.user.id, action: "CREATE", entity: "JOURNAL_ENTRY", entityId: entry.id, metadata: { number, debit, credit, movementId: movement.id } },
      });
      return { id: entry.id, number, movementId: movement.id };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ data: result }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "JOURNAL_SAVE_FAILED" }, { status: 500 });
  }
}
