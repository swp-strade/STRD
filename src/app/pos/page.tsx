import {requirePagePermission} from "@/lib/page-permissions";import {requirePagePermission} from "@/lib/page-permissions";import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import PosTerminal from "@/components/pos-terminal";
export default async function PosPage(){
 const session=await requirePagePermission("pos");
 const [products,warehouses,tenant]=await Promise.all([
  db.product.findMany({where:{tenantId:session.tenantId,active:true,usage:{in:["SALE","BOTH"]}},select:{id:true,name:true,code:true,barcode:true,unit:true,salePrice:true},orderBy:{name:"asc"},take:500}),
  db.warehouse.findMany({where:{tenantId:session.tenantId,active:true},select:{id:true,name:true},orderBy:{name:"asc"}}),
  db.tenant.findUnique({where:{id:session.tenantId},select:{vatRate:true,industrialProfitRate:true}})
 ]);
 return <PosTerminal products={products.map(p=>({...p,salePrice:Number(p.salePrice)}))} warehouses={warehouses} tax={{vat:Number(tenant?.vatRate??0),industrial:Number(tenant?.industrialProfitRate??0)}}/>;
}
