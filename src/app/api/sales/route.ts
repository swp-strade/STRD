import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";
const schema=z.object({warehouseId:z.string().min(1),discount:z.number().nonnegative(),vatRate:z.number().nonnegative().max(100),industrialProfitRate:z.number().nonnegative().max(100),lines:z.array(z.object({productId:z.string(),quantity:z.number().positive(),unitPrice:z.number().nonnegative()})).min(1).max(300)});
export async function POST(request:Request){
 const auth=await requireTenant("pos");if("error" in auth)return auth.error;
 const parsed=schema.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"INVALID_INPUT",details:parsed.error.flatten()},{status:400});
 const input=parsed.data;const tenantId=auth.user.tenantId;
 try{
  const result=await db.$transaction(async tx=>{
   const warehouse=await tx.warehouse.findFirst({where:{id:input.warehouseId,tenantId,active:true}});if(!warehouse)throw new Error("WAREHOUSE_NOT_FOUND");
   const ids=[...new Set(input.lines.map(x=>x.productId))];const products=await tx.product.findMany({where:{id:{in:ids},tenantId,active:true,usage:{in:["SALE","BOTH"]}}});
   if(products.length!==ids.length)throw new Error("PRODUCT_NOT_FOUND");
   const map=new Map(products.map(p=>[p.id,p]));const normalized=input.lines.map(l=>({...l,product:map.get(l.productId)!}));
   const subtotal=normalized.reduce((s,l)=>s+l.quantity*l.unitPrice,0);if(input.discount>subtotal)throw new Error("INVALID_DISCOUNT");
   const base=subtotal-input.discount;const vatAmount=base*input.vatRate/100;const industrialAmount=base*input.industrialProfitRate/100;const total=base+vatAmount+industrialAmount;
   for(const line of normalized){const balance=await tx.stockBalance.findUnique({where:{tenantId_warehouseId_productId:{tenantId,warehouseId:input.warehouseId,productId:line.productId}}});if(!balance||Number(balance.quantity)<line.quantity)throw new Error("INSUFFICIENT_STOCK");}
   const count=await tx.sale.count({where:{tenantId}});const number="S-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+String(count+1).padStart(5,"0");
   const sale=await tx.sale.create({data:{tenantId,number,warehouseId:input.warehouseId,subtotal:new Prisma.Decimal(subtotal.toFixed(2)),discount:new Prisma.Decimal(input.discount.toFixed(2)),vatRate:new Prisma.Decimal(input.vatRate),vatAmount:new Prisma.Decimal(vatAmount.toFixed(2)),industrialProfitRate:new Prisma.Decimal(input.industrialProfitRate),industrialProfitAmount:new Prisma.Decimal(industrialAmount.toFixed(2)),total:new Prisma.Decimal(total.toFixed(2)),createdBy:auth.user.id,lines:{create:normalized.map(l=>({productId:l.productId,quantity:new Prisma.Decimal(l.quantity),unitPrice:new Prisma.Decimal(l.unitPrice.toFixed(2)),lineTotal:new Prisma.Decimal((l.quantity*l.unitPrice).toFixed(2))}))}}});
   for(const line of normalized){const changed=await tx.stockBalance.updateMany({where:{tenantId,warehouseId:input.warehouseId,productId:line.productId,quantity:{gte:new Prisma.Decimal(line.quantity)}},data:{quantity:{decrement:new Prisma.Decimal(line.quantity)}}});if(changed.count!==1)throw new Error("INSUFFICIENT_STOCK");await tx.stockMovement.create({data:{tenantId,warehouseId:input.warehouseId,productId:line.productId,type:"SALE",referenceId:sale.id,quantity:new Prisma.Decimal(-line.quantity),createdBy:auth.user.id}});}
   await tx.auditLog.create({data:{tenantId,userId:auth.user.id,action:"CREATE",entity:"SALE",entityId:sale.id,metadata:{number,total}}});
   return {id:sale.id,number,total};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return NextResponse.json({data:result},{status:201});
 }catch(e){const code=e instanceof Error?e.message:"";const known=["WAREHOUSE_NOT_FOUND","PRODUCT_NOT_FOUND","INVALID_DISCOUNT","INSUFFICIENT_STOCK"];if(known.includes(code))return NextResponse.json({error:code},{status:code==="INSUFFICIENT_STOCK"?409:400});return NextResponse.json({error:"SALE_SAVE_FAILED"},{status:500});}
}
