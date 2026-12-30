import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
type Context={params:Promise<{id:string}>};const schema=z.object({name:z.string().trim().min(2).max(80).optional(),description:z.string().trim().max(300).nullable().optional()});
export async function PATCH(request:Request,{params}:Context){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN")return message(403,"Administrator access required");const {id}=await params;const input=schema.parse(await request.json());const item=await prisma.category.update({where:{id},data:{...input,...(input.name?{slug:input.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}: {})}});await prisma.moderationAction.create({data:{actorId:session.user.id,targetId:id,action:"CATEGORY_UPDATE",detail:item.name}});return NextResponse.json({item});}catch(error){return apiError(error);}}
export async function DELETE(_request:Request,{params}:Context){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN")return message(403,"Administrator access required");const {id}=await params;const item=await prisma.category.delete({where:{id}});await prisma.moderationAction.create({data:{actorId:session.user.id,targetId:id,action:"CATEGORY_DELETE",detail:item.name}});return NextResponse.json({success:true});}catch(error){return apiError(error);}}
