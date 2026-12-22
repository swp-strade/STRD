import Link from "next/link";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

const mainActions = [
  { href: "/pos/barcode", no: "01", title: "البيع بالباركود", desc: "قارئ الباركود والكاميرا وحركة بيع سريعة", icon: "▥", tone: "navy" },
  { href: "/pos/touch", no: "02", title: "البيع بالتاتش", desc: "واجهة أصناف مصورة ومجموعات للبيع باللمس", icon: "▦", tone: "teal" },
  { href: "/purchases", no: "03", title: "الشراء", desc: "فاتورة شراء وإضافة الأصناف للمخزون", icon: "＋", tone: "blue" },
  { href: "/journals", no: "04", title: "القيود", desc: "قيود اليومية والحسابات المدينة والدائنة", icon: "≡", tone: "violet" },
  { href: "/definitions", no: "05", title: "التعريفات", desc: "الشركة والموظفون والأصناف والمخازن والحسابات", icon: "▤", tone: "slate" },
  { href: "/settings", no: "06", title: "الضبط", desc: "إعدادات النظام والضرائب والصلاحيات والربط", icon: "⚙", tone: "amber" },
  { href: "/reports", no: "07", title: "التقارير", desc: "المخزون والمبيعات والتكلفة والربحية", icon: "▥", tone: "green" },
  { href: "/purchase-requests", no: "08", title: "طلب الشراء", desc: "تجميع الأصناف المطلوبة والكميات والتصدير", icon: "⇧", tone: "rose" },
];
export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");
  const start = new Date(); start.setHours(0,0,0,0);
  const [products, sales, purchases, tenant, stock] = await Promise.all([
    db.product.count({ where: { tenantId: session.tenantId, active: true } }),
    db.sale.findMany({ where: { tenantId: session.tenantId, createdAt: { gte: start } }, select: { total: true } }),
    db.purchase.count({ where: { tenantId: session.tenantId, createdAt: { gte: start } } }),
    db.tenant.findUnique({ where: { id: session.tenantId }, select: { name: true, logoUrl: true, businessType: true } }),
    db.stockBalance.aggregate({ where: { tenantId: session.tenantId }, _sum: { quantity: true } }),
  ]);
  const totalSales = sales.reduce((sum, row) => sum + Number(row.total), 0);
  const stats = [
    { label: "الأصناف النشطة", value: products.toLocaleString("ar-EG") },
    { label: "فواتير البيع اليوم", value: sales.length.toLocaleString("ar-EG") },
    { label: "مبيعات اليوم", value: totalSales.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ج.م" },
    { label: "رصيد المخزون", value: Number(stock._sum.quantity ?? 0).toLocaleString("ar-EG") },
  ];
  return <main className="swp-dashboard min-h-screen">
    <header className="swp-dashboard-header"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
      <div className="flex items-center gap-3">{tenant?.logoUrl ? <img src={tenant.logoUrl} alt="شعار الشركة" className="h-12 w-12 rounded-xl bg-white object-contain p-1"/> : <div className="swp-logo">SWP</div>}<div><b className="text-lg tracking-wide">SWP-STRADE</b><p className="text-xs text-slate-300">SMART TRADE MANAGEMENT</p></div></div>
      <div className="text-left"><b>{tenant?.name ?? "الشركة"}</b><p className="mt-1 text-xs text-slate-300">مرحبًا، {session.name}</p></div>
    </div></header>
    <section className="mx-auto max-w-7xl px-4 py-8 md:px-7">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-teal-700">WORKSPACE / لوحة التحكم</p><h1 className="mt-2 text-3xl font-black text-slate-900">لوحة التشغيل</h1><p className="mt-2 text-sm text-slate-500">اختر العملية المطلوبة للبدء. جميع الوحدات الرئيسية أمامك مباشرة.</p></div><div className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">● جلسة عمل نشطة</div></div>
      <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(item=><div key={item.label} className="swp-stat"><span>{item.label}</span><strong>{item.value}</strong></div>)}</div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-black text-slate-900">الشاشات الرئيسية</h2><span className="text-xs text-slate-400">8 وحدات تشغيلية</span></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{mainActions.map(action=><Link key={action.href} href={action.href} className={"swp-action swp-action-"+action.tone}><div className="flex items-start justify-between"><span className="swp-action-icon">{action.icon}</span><span className="swp-action-no">{action.no}</span></div><div className="mt-6"><h3>{action.title}</h3><p>{action.desc}</p></div><div className="swp-action-footer"><span>فتح الشاشة</span><span aria-hidden="true">←</span></div></Link>)}</div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400"><span>النشاط: {tenant?.businessType ?? "—"}</span><span>مشتريات اليوم: {purchases} · SWP-STRADE</span></div>
    </section>
  </main>;
}
