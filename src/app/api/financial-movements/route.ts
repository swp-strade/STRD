import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";

const dateOnly = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/).refine(value => {
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "INVALID_DATE");

const schema = z.object({
  ruleKey: z.string().min(2),
  movementName: z.string().min(2).max(160),
  movementNumber: z.string().min(1).max(100),
  movementDate: dateOnly,
  description: z.string().min(2).max(500),
  dueDate: dateOnly.nullable().optional(),
  checkNumber: z.string().max(100).nullable().optional(),
  values: z.record(z.string(), z.number().nonnegative()),
  sourceType: z.string().max(80).optional(),
  sourceId: z.string().max(160).optional(),
});

export async function GET(request: Request) {
  const auth = await requireTenant("journals");
  if ("error" in auth) return auth.error;
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const dateQuery = z.object({ from: dateOnly.optional(), to: dateOnly.optional() }).safeParse({
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  });
  if (!dateQuery.success) return NextResponse.json({ error: "INVALID_DATE_FILTER" }, { status: 400 });
  if (from && to && from > to) return NextResponse.json({ error: "INVALID_DATE_RANGE" }, { status: 400 });
  const rows = await db.financialMovement.findMany({
    where: {
      tenantId: auth.user.tenantId,
      ...(from || to ? { movementDate: { ...(from ? { gte: new Date(from + "T00:00:00.000Z") } : {}), ...(to ? { lte: new Date(to + "T00:00:00.000Z") } : {}) } } : {}),
    },
    include: { lines: { orderBy: { accountCode: "asc" } } },
    orderBy: [{ movementDate: "desc" }, { createdAt: "desc" }],
    take: 500,
  });
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const auth = await requireTenant("journals");
  if ("error" in auth) return auth.error;
  if (!["OWNER", "MANAGER", "ACCOUNTANT"].includes(auth.user.role))
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  try {
    const result = await db.$transaction(async tx => {
      const rule = await tx.accountingRule.findFirst({
        where: { tenantId: auth.user.tenantId, key: input.ruleKey, active: true },
        include: { lines: { where: { active: true }, include: { account: true }, orderBy: { sortOrder: "asc" } } },
      });
      if (!rule || rule.lines.length < 2) throw new Error("ACCOUNTING_RULE_NOT_CONFIGURED");
      const rows = rule.lines.map(line => {
        const raw = input.values[line.sourceKey];
        const amount = Number(raw ?? 0);
        if (!Number.isFinite(amount) || amount < 0) throw new Error("INVALID_LINE_VALUE");
        return { line, amount: new Prisma.Decimal(amount.toFixed(2)) };
      }).filter(row => row.amount.greaterThan(0));
      if (rows.length < 2) throw new Error("ACCOUNTING_VALUES_REQUIRED");
      const debit = rows.filter(x => x.line.nature === "DEBIT").reduce((s, x) => s.plus(x.amount), new Prisma.Decimal(0));
      const credit = rows.filter(x => x.line.nature === "CREDIT").reduce((s, x) => s.plus(x.amount), new Prisma.Decimal(0));
      if (!debit.equals(credit)) throw new Error("UNBALANCED_ENTRY");
      const duplicate = await tx.financialMovement.findFirst({ where: { tenantId: auth.user.tenantId, movementName: input.movementName, movementNumber: input.movementNumber } });
      if (duplicate) throw new Error("MOVEMENT_ALREADY_EXISTS");
      const date = new Date(input.movementDate + "T00:00:00.000Z");
      const movement = await tx.financialMovement.create({
        data: {
          tenantId: auth.user.tenantId, movementDate: date, movementName: input.movementName,
          movementNumber: input.movementNumber, description: input.description,
          dueDate: input.dueDate ? new Date(input.dueDate + "T00:00:00.000Z") : null,
          checkNumber: input.checkNumber || null, userId: auth.user.id, userName: auth.user.name,
          sourceType: input.sourceType, sourceId: input.sourceId,
          lines: { create: rows.map(({ line, amount }) => ({
            accountId: line.accountId, accountCode: line.account.code, accountName: line.account.name,
            debit: line.nature === "DEBIT" ? amount : new Prisma.Decimal(0),
            credit: line.nature === "CREDIT" ? amount : new Prisma.Decimal(0),
            description: line.description || input.description,
          })) },
        },
        include: { lines: true },
      });
      const count = await tx.journalEntry.count({ where: { tenantId: auth.user.tenantId } });
      const entry = await tx.journalEntry.create({
        data: {
          tenantId: auth.user.tenantId,
          number: "JV-" + String(count + 1).padStart(7, "0"),
          entryDate: date, description: input.description,
          sourceType: input.sourceType || "FINANCIAL_MOVEMENT", sourceId: movement.id,
          createdBy: auth.user.id,
          lines: { create: rows.map(({ line, amount }) => ({
            accountId: line.accountId, description: line.description || input.description,
            debit: line.nature === "DEBIT" ? amount : new Prisma.Decimal(0),
            credit: line.nature === "CREDIT" ? amount : new Prisma.Decimal(0),
          })) },
        },
      });
      await tx.financialMovement.update({ where: { id: movement.id }, data: { journalEntryId: entry.id } });
      await tx.auditLog.create({ data: { tenantId: auth.user.tenantId, userId: auth.user.id, action: "CREATE", entity: "FINANCIAL_MOVEMENT", entityId: movement.id, metadata: { movementNumber: input.movementNumber, journalNumber: entry.number } } });
      return { ...movement, journalEntryId: entry.id, journalNumber: entry.number };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "SAVE_FAILED";
    const known = ["ACCOUNTING_RULE_NOT_CONFIGURED", "INVALID_LINE_VALUE", "ACCOUNTING_VALUES_REQUIRED", "UNBALANCED_ENTRY", "MOVEMENT_ALREADY_EXISTS"];
    if (known.includes(code)) return NextResponse.json({ error: code }, { status: code === "UNBALANCED_ENTRY" ? 422 : 400 });
    return NextResponse.json({ error: "FINANCIAL_MOVEMENT_SAVE_FAILED" }, { status: 500 });
  }
}
