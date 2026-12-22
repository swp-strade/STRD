import Link from "next/link";
import { requirePagePermission } from "@/lib/page-permissions";
import { db } from "@/lib/db";
import FinancialMovementsManager from "@/components/financial-movements-manager";
export default async function FinancialMovementsPage(){
 const s=await requirePagePermission("journals");
 const [rules,rows]=await Promise.all([
  db.accountingRule.findMany({where:{tenantId:s.tenantId,active:true},include:{lines:{where:{active:true},include:{account:{select:{code:true,name:true}}},orderBy:{sortOrder:"asc"}}},orderBy:{screenName:"asc"}}),
  db.financialMovement.findMany({where:{tenantId:s.tenantId},include:{lines:true},orderBy:[{movementDate:"desc"},{createdAt:"desc"}],take:300})
 ]);
 return <main className="min-h-screen p-4 md:p-7"><div className="mx-auto max-w-7xl"><header className="mb-6 flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-teal-700">FINANCE / MOVEMENTS</p><h1 className="mt-1 text-2xl font-black">الحركات المالية</h1><p className="mt-1 text-sm text-slate-500">سجل تفصيلي لكل حساب مع الربط بقيد اليومية.</p></div><Link href="/accounting-rules" className="rounded-lg border bg-white px-4 py-2 font-semibold">الضبط المحاسبي</Link></header>{rules.length?<FinancialMovementsManager rules={rules} initial={rows.map(x=>({...x,movementDate:x.movementDate.toISOString(),dueDate:x.dueDate?.toISOString()??null,createdAt:x.createdAt.toISOString(),lines:x.lines.map(l=>({...l,debit:Number(l.debit),credit:Number(l.credit)}))}))}/>:<div className="rounded-2xl border bg-white p-8 text-center"><h2 className="font-bold">لا توجد قواعد ضبط محاسبي</h2><p className="my-2 text-sm text-slate-500">عرّف حسابات الحركة وطبيعتها ومصادر القيم أولًا.</p><Link href="/accounting-rules" className="inline-block rounded-lg bg-[#10243a] px-5 py-2.5 font-bold text-white">فتح الضبط المحاسبي</Link></div>}</div></main>;
}
