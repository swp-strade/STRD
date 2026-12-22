import Link from "next/link";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");
  const [products, sales, tenant] = await Promise.all([
    db.product.count({ where: { tenantId: session.tenantId, active: true } }),
    db.sale.count({ where: { tenantId: session.tenantId, createdAt: { gte: new Date(new Date().setHours(0,0,0,0)) } } }),
    db.tenant.findUnique({ where: { id: session.tenantId }, select: { name: true, logoUrl: true, businessType: true } })
  ]);
  return <main className="min-h-screen">
    <header className="bg-ink text-white px-5 py-3 flex items-center justify-between shadow"><div className="flex items-center gap-3"><div className="rounded-lg bg-brand px-3 py-2 font-black tracking-wider">SWP</div><div><b className="text-base">SWP-STRADE</b><div className="text-slate-300 text-xs">Smart Trade Management</div></div></div><div className="text-right"><b>{tenant?.name}</b><div className="text-slate-300 text-xs">{session.name}</div></div></header>
    <section className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-4"><div><h1 className="text-xl font-bold">لوحة التشغيل</h1><p className="text-slate-500 mt-1">ملخص النشاط اليومي وإدارة العمليات</p></div><span className="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1">النظام متصل</span></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">{[{label:"الأصناف النشطة",value:products},{label:"فواتير اليوم",value:sales},{label:"حالة الحساب",value:"نشط"},{label:"نوع النشاط",value:tenant?.businessType ?? "—"}].map(x=><div key={x.label} className="bg-white rounded-xl p-4 shadow-soft border border-slate-100"><div className="text-slate-500">{x.label}</div><div className="text-2xl font-bold mt-2">{x.value}</div></div>)}</div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{[{href:"/pos",title:"نقطة البيع",desc:"بيع سريع بالباركود واللمس"},{href:"/products",title:"تعريف الأصناف",desc:"الباركود والوحدات والأسعار"},{href:"/purchases",title:"المشتريات",desc:"فواتير وطلبات الشراء"},{href:"/inventory",title:"المخازن",desc:"الأرصدة وحركة الأصناف"},{href:"/reports",title:"التقارير",desc:"المبيعات والربحية والمخزون"},{href:"/settings",title:"إعدادات الشركة",desc:"بيانات الشركة والشعار والضرائب"}].map(x=><Link key={x.href} href={x.href} className="bg-white border border-slate-200 hover:border-brand rounded-xl p-4 shadow-soft"><b className="text-base">{x.title}</b><p className="text-slate-500 mt-2">{x.desc}</p></Link>)}</div>
    </section>
  </main>;
}
