import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireTenant } from "@/lib/tenant";
export async function GET(request:Request) {
 const auth=await requireTenant(); if("error" in auth)return auth.error;
 const q=new URL(request.url).searchParams.get("q")?.trim() ?? "";
 const products=await db.product.findMany({where:{tenantId:auth.user.tenantId,active:true,...(q?{OR:[{name:{contains:q,mode:"insensitive"}},{code:{contains:q,mode:"insensitive"}},{barcode:q}]}:{})},take:100,orderBy:{name:"asc"}});
 return NextResponse.json({data:products});
}
const schema=z.object({name:z.string().min(1).max(180),code:z.string().min(1).max(80),barcode:z.string().max(80).optional().nullable(),unit:z.string().min(1).max(30),usage:z.enum(["SALE","PURCHASE","BOTH"]),salePrice:z.number().nonnegative(),purchasePrice:z.number().nonnegative()});
export async function POST(request:Request) {
 const auth=await requireTenant();if("error" in auth)return auth.error;
 if(!["OWNER","MANAGER"].includes(auth.user.role))return NextResponse.json({error:"FORBIDDEN"},{status:403});
 const parsed=schema.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"INVALID_INPUT",details:parsed.error.flatten()},{status:400});
 try {const product=await db.product.create({data:{...parsed.data,tenantId:auth.user.tenantId,barcode:parsed.data.barcode||null}});return NextResponse.json({data:product},{status:201});}
 catch{return NextResponse.json({error:"PRODUCT_CODE_OR_BARCODE_EXISTS"},{status:409});}
}
