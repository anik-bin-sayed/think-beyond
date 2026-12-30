import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
type Context={params:Promise<{id:string}>};const schema=z.object({action:z.enum(["suspend","unsuspend","ban","unban"]),detail:z.string().trim().max(500).optional()});
export async function PATCH(request:Request,{params}:Context){try{const actor=(await auth())?.user;if(!actor?.id)return message(401,"Sign in required");if(actor.role!=="ADMIN")return message(403,"Administrator access required");const {id}=await params;if(id===actor.id)return message(400,"You cannot suspend your own account");const input=schema.parse(await request.json());const data=input.action==="suspend"?{suspendedAt:new Date()}:input.action==="unsuspend"?{suspendedAt:null}:input.action==="ban"?{bannedAt:new Date()}: {bannedAt:null};const result=await prisma.$transaction(async(tx)=>{const user=await tx.user.update({where:{id},data,select:{id:true,username:true,suspendedAt:true,bannedAt:true}});await tx.moderationAction.create({data:{actorId:actor.id,targetId:id,action:input.action,detail:input.detail}});return user;});return NextResponse.json({user:result});}catch(error){return apiError(error);}}
