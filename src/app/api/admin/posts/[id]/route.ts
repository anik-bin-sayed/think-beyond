import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
type Context={params:Promise<{id:string}>};const schema=z.object({status:z.enum(["PUBLISHED","ARCHIVED"]),detail:z.string().trim().max(500).optional()});
export async function PATCH(request:Request,{params}:Context){try{const actor=(await auth())?.user;if(!actor?.id)return message(401,"Sign in required");if(actor.role!=="ADMIN"&&actor.role!=="MODERATOR")return message(403,"Moderator access required");const {id}=await params;const input=schema.parse(await request.json());const item=await prisma.$transaction(async(tx)=>{const post=await tx.post.update({where:{id},data:{status:input.status}});await tx.moderationAction.create({data:{actorId:actor.id,targetId:id,action:`POST_${input.status}`,detail:input.detail}});return post;});return NextResponse.json({item:{id:item.id,slug:item.slug,status:item.status}});}catch(error){return apiError(error);}}
