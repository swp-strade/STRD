import { requirePagePermission } from "@/lib/page-permissions";
import { db } from "@/lib/db";
import PosTerminal from "@/components/pos-terminal";
export default async function PosPage() {
 const session = await requirePagePermission("pos");
 const [products, warehouses, tenant, balances, contacts, cashAccounts] = await Promise.all([
  db.product.findMany({where:{tenantId:session.tenantId,active:true,usage:{in:["SALE","BOTH"]}},select:{id:true,name:true,code:true,barcode:true,unit:true,salePrice:true,groupName:true,imageUrl:true},orderBy:{name:"asc"},take:500}),
  db.warehouse.findMany({where:{tenantId:session.tenantId,active:true},select:{id:true,name:true},orderBy:{name:"asc"}}),
  db.tenant.findUnique({where:{id:session.tenantId},select:{vatRate:true,industrialProfitRate:true,uiSettings:true}}),
  db.stockBalance.findMany({where:{tenantId:session.tenantId},select:{productId:true,warehouseId:true,quantity:true}}),
  db.contact.findMany({where:{tenantId:session.tenantId,active:true,contactType:{in:["CUSTOMER","BOTH"]}},select:{id:true,name:true,code:true},orderBy:{name:"asc"}}),
  db.cashAccount.findMany({where:{tenantId:session.tenantId,active:true},select:{id:true,name:true},orderBy:{name:"asc"}})
 ]);
 return <PosTerminal mode="BARCODE" products={products.map(p=>({...p,salePrice:Number(p.salePrice),stockBalances:balances.filter(b=>b.productId===p.id).map(b=>({warehouseId:b.warehouseId,quantity:Number(b.quantity)}))}))} warehouses={warehouses} contacts={contacts} cashAccounts={cashAccounts} tax={{vat:Number(tenant?.vatRate??0),industrial:Number(tenant?.industrialProfitRate??0),showDiscount:(tenant?.uiSettings as any)?.showDiscount!==false,showVat:(tenant?.uiSettings as any)?.showVat!==false,showIndustrialTax:(tenant?.uiSettings as any)?.showIndustrialTax!==false,printType:(tenant?.uiSettings as any)?.printType==="CASHIER"?"CASHIER":"NORMAL"}} />;
}