import {requirePagePermission} from "@/lib/page-permissions";import Link from "next/link";
import {getSession} from "@/lib/session";
import {redirect} from "next/navigation";
import {db} from "@/lib/db";
import SettingsManager from "@/components/settings-manager";
export default async function Settings(){
 const s=await requirePagePermission("settings");
 const [t,accounts]=await Promise.all([db.tenant.findUnique({where:{id:s.tenantId},select:{name:true,phone:true,address:true,commercialRegister:true,taxNumber:true,logoUrl:true,vatRate:true,industrialProfitRate:true,uiSettings:true,accountMappings:true}}),db.account.findMany({where:{tenantId:s.tenantId},select:{id:true,code:true,name:true,parentCode:true},orderBy:{code:"asc"}})]);
 if(!t)redirect("/login");
 return <main className="min-h-screen p-4 md:p-7"><div className="mx-auto max-w-5xl"><header className="mb-6 flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-teal-700">SWP-STRADE / CONFIGURATION</p><h1 className="mt-1 text-2xl font-black">إعدادات الشركة</h1><p className="mt-1 text-sm text-slate-500">إدارة بيانات المنشأة والهوية والضرائب وأمان الحساب.</p></div><Link href="/" className="rounded-lg border bg-white px-4 py-2 font-semibold">الرئيسية</Link></header><SettingsManager company={{...t,vatRate:Number(t.vatRate),industrialProfitRate:Number(t.industrialProfitRate),uiSettings:(t.uiSettings as any)??{showDiscount:true,showVat:true,showIndustrialTax:true},accountMappings:(t.accountMappings as any)??{}}} accounts={accounts}/></div></main>;
}
