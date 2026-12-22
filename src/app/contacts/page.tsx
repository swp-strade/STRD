import Link from "next/link";
import {requirePagePermission} from "@/lib/page-permissions";
import {db} from "@/lib/db";
import ContactsManager from "@/components/contacts-manager";
export default async function ContactsPage(){const s=await requirePagePermission("contacts");const rows=await db.contact.findMany({where:{tenantId:s.tenantId},orderBy:{name:"asc"}});return <main className="min-h-screen p-4 md:p-7"><div className="mx-auto max-w-7xl"><header className="mb-6 flex items-center justify-between"><div><p className="text-xs font-bold text-teal-700">البيانات الأساسية / الأطراف المالية</p><h1 className="mt-1 text-2xl font-black">العملاء والموردون</h1><p className="mt-1 text-sm text-slate-500">تعريف العملاء والموردين وبيانات التواصل والرقم الضريبي.</p></div><Link href="/" className="rounded-lg border bg-white px-4 py-2 font-semibold">الرئيسية</Link></header><ContactsManager initial={rows}/></div></main>}
