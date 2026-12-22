import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";

const attachSchema=z.object({productId:z.string().min(1),barcode:z.string().trim().min(1).max(80)});
const createSchema=z.object({name:z.string().trim().min(1).max(180),code:z.string().trim().min(1).max(80),barcode:z.string().trim().min(1).max(80),unit:z.string().trim().min(1).max(30),usage:z.enum(["SALE","BOTH"]),salePrice:z.number().nonnegative(),groupName:z.string().trim().max(80).nullable().optional()});

export async function POST(request:Request){
 const auth=await requireTenant("pos");if("error" in auth)return auth.error;
 const body=await request.json();
 try{
  if(body.productId){
   const parsed=attachSchema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"INVALID_INPUT",details:parsed.error.flatten()},{status:400});
   const product=await db.product.findFirst({where:{id:parsed.data.productId,tenantId:auth.user.tenantId,active:true,usage:{in:["SALE","BOTH"]}}});
   if(!product)return NextResponse.json({error:"SALE_PRODUCT_NOT_FOUND"},{status:404});
   if(product.barcode&&product.barcode!==parsed.data.barcode)return NextResponse.json({error:"PRODUCT_ALREADY_HAS_BARCODE"},{status:409});
   const updated=await db.product.update({where:{id:product.id},data:{barcode:parsed.data.barcode}});
   await db.auditLog.create({data:{tenantId:auth.user.tenantId,userId:auth.user.id,action:"ASSIGN_BARCODE",entity:"PRODUCT",entityId:updated.id,metadata:{barcode:parsed.data.barcode}}});
   return NextResponse.json({data:updated});
  }
  if(!["OWNER","MANAGER"].includes(auth.user.role))return NextResponse.json({error:"PRODUCT_CREATION_REQUIRES_MANAGER"},{status:403});
  const parsed=createSchema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"INVALID_INPUT",details:parsed.error.flatten()},{status:400});
  const product=await db.product.create({data:{...parsed.data,tenantId:auth.user.tenantId,barcode:parsed.data.barcode,usage:parsed.data.usage}});
  await db.auditLog.create({data:{tenantId:auth.user.tenantId,userId:auth.user.id,action:"CREATE_FROM_POS",entity:"PRODUCT",entityId:product.id}});
  return NextResponse.json({data:product},{status:201});
 }catch(e){
  const error=e instanceof Error?e.message:"";
  if(error.includes("Unique constraint"))return NextResponse.json({error:"PRODUCT_CODE_OR_BARCODE_EXISTS"},{status:409});
  return NextResponse.json({error:"BARCODE_PRODUCT_SAVE_FAILED"},{status:500});
 }
}
