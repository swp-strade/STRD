import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
const required = ["SEED_TENANT_NAME","SEED_TENANT_SLUG","SEED_OWNER_NAME","SEED_OWNER_USERNAME","SEED_OWNER_PASSWORD"];
for (const key of required) if (!process.env[key]) throw new Error(key + " is required");
if (process.env.SEED_OWNER_PASSWORD.length < 12) throw new Error("SEED_OWNER_PASSWORD must be at least 12 characters");
try {
 const tenant = await db.tenant.upsert({
  where: { slug: process.env.SEED_TENANT_SLUG },
  update: { name: process.env.SEED_TENANT_NAME, businessType: process.env.SEED_BUSINESS_TYPE ?? "SUPERMARKET" },
  create: { name: process.env.SEED_TENANT_NAME, slug: process.env.SEED_TENANT_SLUG, businessType: process.env.SEED_BUSINESS_TYPE ?? "SUPERMARKET" }
 });
 const passwordHash = await bcrypt.hash(process.env.SEED_OWNER_PASSWORD, 12);
 await db.user.upsert({
  where: { tenantId_username: { tenantId: tenant.id, username: process.env.SEED_OWNER_USERNAME } },
  update: { name: process.env.SEED_OWNER_NAME, passwordHash, role: "OWNER", active: true },
  create: { tenantId: tenant.id, name: process.env.SEED_OWNER_NAME, username: process.env.SEED_OWNER_USERNAME, passwordHash, role: "OWNER" }
 });
 const exists = await db.warehouse.findFirst({ where: { tenantId: tenant.id } });
 if (!exists) await db.warehouse.create({ data: { tenantId: tenant.id, name: "المخزن الرئيسي" } });
 console.log("Tenant and owner account initialized. Keep credentials private.");
} finally { await db.$disconnect(); }