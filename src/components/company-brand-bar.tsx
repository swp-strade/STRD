import { getSession } from "@/lib/session";

export default async function CompanyBrandBar() {
  const session = await getSession();
  if (!session) return null;

  // Load Prisma only for an authenticated request. The root layout is also
  // rendered while Next.js collects static page data, when runtime secrets
  // such as DATABASE_URL may not be available.
  const { db } = await import("@/lib/db");
  const tenant = await db.tenant.findUnique({
    where: { id: session.tenantId },
    select: { name: true, logoUrl: true },
  });

  return (
    <div className="print:hidden border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2">
        <div className="flex items-center gap-3">
          {tenant?.logoUrl ? (
            <img
              src={tenant.logoUrl}
              alt="شعار الشركة"
              className="h-9 w-9 rounded-lg border object-contain p-1"
            />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#10243a] text-xs font-black text-white">
              SWP
            </span>
          )}
          <div>
            <b className="text-sm"> {tenant?.name ?? "SWP-STRADE"} </b>
            <p className="text-[10px] tracking-widest text-slate-400">
              SWP-STRADE · SMART TRADE MANAGEMENT
            </p>
          </div>
        </div>
        <span className="text-xs text-slate-500">المستخدم: {session.name}</span>
      </div>
    </div>
  );
}
