import Link from "next/link";
import { requirePagePermission } from "@/lib/page-permissions";
const items=[
 {href:"/settings",n:"01",title:"تعريف الشركة",desc:"اسم الشركة وبيانات الاتصال والعنوان والسجل التجاري والبطاقة الضريبية والنشاط"},
 {href:"/users",n:"02",title:"تعريف الموظفين",desc:"اسم الموظف وكود المستخدم وكلمة المرور والصلاحيات"},
 {href:"/products",n:"03",title:"تعريف الأصناف",desc:"اسم الصنف والباركود والكود والوحدة والتصنيف البيعي أو الشرائي"},
 {href:"/inventory",n:"04",title:"تعريف المخازن",desc:"أسماء المخازن والأرصدة والحركات المخزنية"},
 {href:"/accounts",n:"05",title:"دليل الحسابات",desc:"الحساب الرئيسي والفرعي والأكواد والطبيعة والتصنيف المالي"},
];
export default async function Definitions(){await requirePagePermission("settings");return <main className="min-h-screen p-4 md:p-8"><div className="mx-auto max-w-6xl"><header className="mb-7 flex items-center justify-between"><div><p className="text-xs font-bold tracking-widest text-teal-700">MASTER DATA / DEFINITIONS</p><h1 className="mt-2 text-3xl font-black">التعريفات</h1><p className="mt-2 text-sm text-slate-500">اختر جدول التعريف المطلوب. كل تعريف مستقل وله شاشة إدارة خاصة.</p></div><Link href="/" className="swp-nav-button">الرئيسية</Link></header><div className="grid gap-4 md:grid-cols-2">{items.map(x=><Link href={x.href} key={x.href} className="swp-action min-h-0"><div className="flex items-center justify-between"><span className="swp-action-icon">{x.n}</span><span className="swp-action-no">MASTER DATA</span></div><h2 className="mt-5 text-xl font-black">{x.title}</h2><p>{x.desc}</p><div className="swp-action-footer"><span>فتح جدول التعريف</span><span>←</span></div></Link>)}</div></div></main>}