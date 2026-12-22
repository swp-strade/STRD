import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePlatformSecret } from "@/lib/tenant";
const schema=z.object({name:z.string().min(2),slug:z.string().min(3).regex(/^[a-z0-9-]+$/),businessType:z.enum(["PHARMACY","RESTAURANT","CAFE","SUPERMARKET"])});
export async function GET(request:Request){
 if(!requirePlatformSecret(request))return NextResponse.json({error:"NOT_FOUND"},{status:404});
 const tenants=await db.tenant.findMany({select:{id:true,name:true,slug:true,businessType:true,createdAt:true},orderBy:{createdAt:"desc"}});
 return NextResponse.json({data:tenants});
}
export async function POST(request:Request){
 if(!requirePlatformSecret(request))return NextResponse.json({error:"NOT_FOUND"},{status:404});
 const parsed=schema.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"INVALID_INPUT"},{status:400});
 try{return NextResponse.json({data:await db.tenant.create({data:parsed.data})},{status:201});}
 catch{return NextResponse.json({error:"TENANT_SLUG_EXISTS"},{status:409});}
}
