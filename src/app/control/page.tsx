import Link from "next/link";
import { requirePagePermission } from "@/lib/page-permissions";
const links=[
 {href:"/settings",title:"إعدادات الشركة",desc:"بيانات الشركة والضرائب وإظهار الخصم والضرائب ونوع الطباعة"},
 {href:"/accounting-rules",title:"الضبط المحاسبي",desc:"ربط كل حقل مالي بحسابه وطبيعته ومصدر قيمته"},
 {href:"/users",title:"الموظفون والصلاحيات",desc:"تحديد الشاشات المسموح لكل موظف بالدخول إليها"},
];
export default async function Control(){await requirePagePermission("settings");return <main className="min-h-screen p-4 md:p-8"><div className="mx-auto max-w-6xl"><header className="mb-7 flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-amber-700">SYSTEM CONTROL</p><h1 className="mt-2 text-3xl font-black">الضبط</h1><p className="mt-2 text-sm text-slate-500">إعدادات التشغيل والضبط المحاسبي وصلاحيات المستخدمين.</p></div><Link href="/" className="swp-nav-button">الرئيسية</Link></header><div className="grid gap-4 md:grid-cols-3">{links.map((x,i)=><Link key={x.href} href={x.href} className="swp-action min-h-0"><span className="swp-action-icon">{String(i+1).padStart(2,"0")}</span><h2 className="mt-5 text-xl font-black">{x.title}</h2><p>{x.desc}</p><div className="swp-action-footer"><span>فتح الإعداد</span><span>←</span></div></Link>)}</div></div></main>}