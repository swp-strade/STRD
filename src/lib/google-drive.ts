import { db } from "@/lib/db";
import ExcelJS from "exceljs";

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const DRIVE_API = "https://www.googleapis.com/drive/v3";

async function getAccessToken() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) throw new Error("GOOGLE_DRIVE_NOT_CONFIGURED");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("GOOGLE_DRIVE_TOKEN_FAILED");
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error("GOOGLE_DRIVE_TOKEN_FAILED");
  const expectedEmail = process.env.GOOGLE_DRIVE_ACCOUNT_EMAIL?.toLowerCase();
  if (expectedEmail) {
    const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${data.access_token}` }, cache: "no-store" });
    if (!profile.ok) throw new Error("GOOGLE_DRIVE_ACCOUNT_CHECK_FAILED");
    const identity = await profile.json() as { email?: string };
    if (identity.email?.toLowerCase() !== expectedEmail) throw new Error("GOOGLE_DRIVE_WRONG_ACCOUNT");
  }
  return data.access_token;
}

async function driveRequest(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${DRIVE_API}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers }, cache: "no-store" });
  if (!response.ok) throw new Error(`GOOGLE_DRIVE_API_${response.status}`);
  return response;
}

async function findOrCreateFolder(name: string, parentId: string | undefined, token: string) {
  const escaped = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : " and 'root' in parents";
  const query = encodeURIComponent(`name='${escaped}' and mimeType='application/vnd.google-apps.folder' and trashed=false${parentClause}`);
  const found = await driveRequest(`/files?q=${query}&fields=files(id,name)&pageSize=10`, token);
  const result = await found.json() as { files?: Array<{ id: string }> };
  if (result.files?.[0]?.id) return result.files[0].id;
  const created = await driveRequest("/files?fields=id", token, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", ...(parentId ? { parents: [parentId] } : {}) }),
  });
  const folder = await created.json() as { id: string };
  return folder.id;
}

async function uploadWorkbook(name: string, folderId: string, buffer: Buffer, token: string) {
  const escaped = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const query = encodeURIComponent(`name='${escaped}' and '${folderId}' in parents and trashed=false`);
  const found = await driveRequest(`/files?q=${query}&fields=files(id,name)&pageSize=10`, token);
  const result = await found.json() as { files?: Array<{ id: string }> };
  const existingId = result.files?.[0]?.id;
  if (existingId) {
    await driveRequest(`/upload/drive/v3/files/${existingId}?uploadType=media`, token, { method: "PATCH", headers: { "Content-Type": XLSX_MIME }, body: new Uint8Array(buffer) });
    return existingId;
  }
  const boundary = `swp_${crypto.randomUUID().replace(/-/g, "")}`;
  const metadata = JSON.stringify({ name, mimeType: XLSX_MIME, parents: [folderId] });
  const prefix = Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${XLSX_MIME}\r\n\r\n`);
  const suffix = Buffer.from(`\r\n--${boundary}--`);
  const body = Buffer.concat([prefix, buffer, suffix]);
  const uploaded = await driveRequest("/upload/drive/v3/files?uploadType=multipart&fields=id", token, {
    method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body,
  });
  const file = await uploaded.json() as { id: string };
  return file.id;
}

function addSheet(workbook: ExcelJS.Workbook, name: string, columns: Array<{ header: string; key: string; width?: number }>, rows: Array<Record<string, unknown>>) {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = columns.map((column) => ({ ...column, width: column.width ?? 20 }));
  sheet.addRows(rows);
  sheet.views = [{ state: "frozen", ySplit: 1, rightToLeft: true }];
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF10243A" } };
  sheet.autoFilter = { from: "A1", to: { row: Math.max(1, rows.length + 1), column: columns.length } };
  return sheet;
}

export async function exportTenantWorkbook(tenantId: string) {
  const token = await getAccessToken();
  const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) throw new Error("TENANT_NOT_FOUND");
  const [users, products, warehouses, balances, sales, purchases, requests, accounts, contacts, movements] = await Promise.all([
    db.user.findMany({ where: { tenantId }, select: { id: true, name: true, username: true, role: true, active: true, createdAt: true } }),
    db.product.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
    db.warehouse.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
    db.stockBalance.findMany({ where: { tenantId } }),
    db.sale.findMany({ where: { tenantId }, include: { lines: true }, orderBy: { createdAt: "desc" } }),
    db.purchase.findMany({ where: { tenantId }, include: { lines: true }, orderBy: { createdAt: "desc" } }),
    db.purchaseRequest.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
    db.account.findMany({ where: { tenantId }, orderBy: { code: "asc" } }),
    db.contact.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
    db.stockMovement.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SWP-STRADE";
  workbook.created = new Date();
  workbook.modified = new Date();
  addSheet(workbook, "بيانات الشركة", [{ header: "الحقل", key: "field" }, { header: "القيمة", key: "value" }], [
    { field: "اسم الشركة", value: tenant.name }, { field: "اسم قاعدة البيانات", value: tenant.slug },
    { field: "معرف الشركة", value: tenant.slug }, { field: "النشاط", value: tenant.businessType },
    { field: "الهاتف", value: tenant.phone }, { field: "العنوان", value: tenant.address },
    { field: "السجل التجاري", value: tenant.commercialRegister }, { field: "البطاقة الضريبية", value: tenant.taxNumber },
    { field: "العملة", value: tenant.currency }, { field: "ضريبة القيمة المضافة %", value: Number(tenant.vatRate) },
    { field: "ضريبة الأرباح %", value: Number(tenant.industrialProfitRate) },
  ]);
  addSheet(workbook, "المستخدمون", [{ header: "المعرف", key: "id" }, { header: "الاسم", key: "name" }, { header: "اسم الدخول", key: "username" }, { header: "الدور", key: "role" }, { header: "نشط", key: "active" }, { header: "تاريخ الإنشاء", key: "createdAt" }], users.map(x => ({ ...x, createdAt: x.createdAt.toISOString() })));
  addSheet(workbook, "الأصناف", [{ header: "المعرف", key: "id" }, { header: "الكود", key: "code" }, { header: "الباركود", key: "barcode" }, { header: "الصنف", key: "name" }, { header: "الوحدة", key: "unit" }, { header: "الاستخدام", key: "usage" }, { header: "سعر البيع", key: "salePrice" }, { header: "سعر الشراء", key: "purchasePrice" }, { header: "نشط", key: "active" }], products.map(x => ({ ...x, salePrice: Number(x.salePrice), purchasePrice: Number(x.purchasePrice) })));
  addSheet(workbook, "المخازن", [{ header: "المعرف", key: "id" }, { header: "اسم المخزن", key: "name" }, { header: "نشط", key: "active" }], warehouses);
  addSheet(workbook, "أرصدة المخزون", [{ header: "المخزن", key: "warehouseId" }, { header: "الصنف", key: "productId" }, { header: "الكمية", key: "quantity" }, { header: "متوسط التكلفة", key: "averageCost" }], balances.map(x => ({ ...x, quantity: Number(x.quantity), averageCost: Number(x.averageCost) })));
  addSheet(workbook, "فواتير البيع", [{ header: "المعرف", key: "id" }, { header: "رقم الفاتورة", key: "number" }, { header: "المخزن", key: "warehouseId" }, { header: "الإجمالي", key: "total" }, { header: "الخصم", key: "discount" }, { header: "الضريبة", key: "vatAmount" }, { header: "المستخدم", key: "createdBy" }, { header: "التاريخ", key: "createdAt" }], sales.map(x => ({ id: x.id, number: x.number, warehouseId: x.warehouseId, total: Number(x.total), discount: Number(x.discount), vatAmount: Number(x.vatAmount), createdBy: x.createdBy, createdAt: x.createdAt.toISOString() })));
  addSheet(workbook, "تفاصيل البيع", [{ header: "الفاتورة", key: "saleId" }, { header: "الصنف", key: "productId" }, { header: "الكمية", key: "quantity" }, { header: "السعر", key: "unitPrice" }, { header: "الإجمالي", key: "lineTotal" }], sales.flatMap(x => x.lines.map(line => ({ ...line, quantity: Number(line.quantity), unitPrice: Number(line.unitPrice), lineTotal: Number(line.lineTotal) }))));
  addSheet(workbook, "فواتير الشراء", [{ header: "المعرف", key: "id" }, { header: "رقم الفاتورة", key: "number" }, { header: "المخزن", key: "warehouseId" }, { header: "الإجمالي", key: "total" }, { header: "المستخدم", key: "createdBy" }, { header: "التاريخ", key: "createdAt" }], purchases.map(x => ({ id: x.id, number: x.number, warehouseId: x.warehouseId, total: Number(x.total), createdBy: x.createdBy, createdAt: x.createdAt.toISOString() })));
  addSheet(workbook, "تفاصيل الشراء", [{ header: "الفاتورة", key: "purchaseId" }, { header: "الصنف", key: "productId" }, { header: "الكمية", key: "quantity" }, { header: "السعر", key: "unitPrice" }, { header: "الإجمالي", key: "lineTotal" }], purchases.flatMap(x => x.lines.map(line => ({ ...line, quantity: Number(line.quantity), unitPrice: Number(line.unitPrice), lineTotal: Number(line.lineTotal) }))));
  addSheet(workbook, "طلبات الشراء", [{ header: "المعرف", key: "id" }, { header: "رقم الطلب", key: "number" }, { header: "الحالة", key: "status" }, { header: "المستخدم", key: "createdBy" }, { header: "التاريخ", key: "createdAt" }, { header: "التفاصيل", key: "lines" }], requests.map(x => ({ ...x, createdAt: x.createdAt.toISOString(), lines: JSON.stringify(x.lines) })));
  addSheet(workbook, "دليل الحسابات", [{ header: "الكود", key: "code" }, { header: "الحساب", key: "name" }, { header: "الأب", key: "parentCode" }, { header: "الطبيعة", key: "nature" }, { header: "القائمة", key: "statement" }], accounts);
  addSheet(workbook, "المتعاملون", [{ header: "الكود", key: "code" }, { header: "الاسم", key: "name" }, { header: "الهاتف", key: "phone" }], contacts);
  addSheet(workbook, "حركة المخزون", [{ header: "المعرف", key: "id" }, { header: "المخزن", key: "warehouseId" }, { header: "الصنف", key: "productId" }, { header: "نوع الحركة", key: "type" }, { header: "مرجع الحركة", key: "referenceId" }, { header: "الكمية", key: "quantity" }, { header: "تكلفة الوحدة", key: "unitCost" }, { header: "المستخدم", key: "createdBy" }, { header: "التاريخ", key: "createdAt" }], movements.map(x => ({ ...x, quantity: Number(x.quantity), unitCost: x.unitCost == null ? null : Number(x.unitCost), createdAt: x.createdAt.toISOString() })));

  const safeSlug = tenant.slug.replace(/[^a-z0-9-]/g, "-");
  const folderId = await findOrCreateFolder(`SWP-STRADE - ${safeSlug}`, process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID, token);
  const fileName = `${safeSlug}.xlsx`;
  const fileId = await uploadWorkbook(fileName, folderId, Buffer.from(await workbook.xlsx.writeBuffer()), token);
  return { fileId, folderId, fileName, databaseName: safeSlug, sheets: workbook.worksheets.length, exportedAt: new Date().toISOString() };
}
