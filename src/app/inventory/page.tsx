import Link from "next/link";
import { requirePagePermission } from "@/lib/page-permissions";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export default async function Inventory() {
  const session = await requirePagePermission("inventory");

  const rows = await db.stockBalance.findMany({
    where: { tenantId: session.tenantId },
    orderBy: { productId: "asc" },
    take: 300,
  });

  const products = await db.product.findMany({
    where: { tenantId: session.tenantId },
    select: { id: true, name: true, code: true, unit: true },
  });
  const productsById = new Map(products.map((product) => [product.id, product]));

  return (
    <main className="p-4 max-w-6xl mx-auto">
      <header className="flex justify-between mb-4">
        <h1 className="text-xl font-bold">أرصدة المخازن</h1>
        <Link href="/" className="border rounded px-3 py-2">الرئيسية</Link>
      </header>
      <div className="bg-white border rounded-xl p-3 overflow-auto">
        <table className="w-full text-right">
          <thead>
            <tr>
              <th className="p-2">الصنف</th>
              <th>الكود</th>
              <th>الوحدة</th>
              <th>الرصيد</th>
              <th>متوسط التكلفة</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const product = productsById.get(row.productId);
              return (
                <tr key={row.id} className="border-t">
                  <td className="p-2">{product?.name ?? row.productId}</td>
                  <td>{product?.code ?? "—"}</td>
                  <td>{product?.unit ?? "—"}</td>
                  <td>{Number(row.quantity)}</td>
                  <td>{Number(row.averageCost).toFixed(4)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
