import Link from "next/link";
import { requirePagePermission } from "@/lib/page-permissions";
import { db } from "@/lib/db";
import AccountingRulesManager from "@/components/accounting-rules-manager";
export default async function AccountingRulesPage(){
 const s=await requirePagePermission("settings");
 const [accounts,rules]=await Promise.all([
  db.account.findMany({where:{tenantId:s.tenantId},select:{id:true,code:true,name:true},orderBy:{code:"asc"}}),
  db.accountingRule.findMany({where:{tenantId:s.tenantId},include:{lines:{include:{account:{select:{id:true,code:true,name:true}}},orderBy:{sortOrder:"asc"}}},orderBy:{screenName:"asc"}})
 ]);
 return <main className="min-h-screen p-4 md:p-7"><div className="mx-auto max-w-7xl"><header className="mb-6 flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-teal-700">FINANCE / CONFIGURATION</p><h1 className="mt-1 text-2xl font-black">الضبط المحاسبي الديناميكي</h1><p className="mt-1 text-sm text-slate-500">ربط كل عنصر مالي بحساب وطبيعة ومصدر قيمة.</p></div><Link href="/settings" className="rounded-lg border bg-white px-4 py-2 font-semibold">إعدادات الشركة</Link></header><AccountingRulesManager accounts={accounts} initial={rules}/></div></main>;
}
