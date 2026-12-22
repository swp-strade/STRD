import Link from "next/link";
import {getSession} from "@/lib/session";
import {redirect} from "next/navigation";
import {db} from "@/lib/db";
import GoogleDriveExport from "@/components/google-drive-export";
export default async function Settings(){
 const s=await getSession();if(!s)redirect("/login");
 const t=await db.tenant.findUnique({where:{id:s.tenantId},select:{name:true,slug:true,businessType:true,phone:true,address:true,commercialRegister:true,taxNumber:true,logoUrl:true,vatRate:true,industrialProfitRate:true}});
 return <main className="p-4 max-w-3xl mx-auto">
  <header className="flex justify-between mb-4"><h1 className="text-xl font-bold">بيانات الشركة</h1><Link href="/" className="border rounded px-3 py-2">الرئيسية</Link></header>
  <div className="bg-white border rounded-xl p-4 grid grid-cols-2 gap-4">{Object.entries(t??{}).map(([k,v])=><div key={k}><small className="text-slate-500">{k}</small><p className="font-semibold break-words">{String(v??"—")}</p></div>)}</div>
  {s.role==="OWNER" && <GoogleDriveExport/>}
  <p className="text-xs text-slate-500 mt-3">ملف Excel على Drive نسخة بيانات قابلة للتدقيق والتبادل؛ عمليات البيع والمخزون تظل في قاعدة التشغيل السحابية لضمان سلامة التزامن.</p>
 </main>;
}
