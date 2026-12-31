import { NextResponse } from "next/server";
import { ReactionType } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
type Context={params:Promise<{id:string}>};const schema=z.object({type:z.nativeEnum(ReactionType)});
export async function PUT(request:Request,{params}:Context){try{const viewer=(await auth())?.user;if(!viewer?.id)return message(401,"Sign in to react");const {id}=await params;const {type}=schema.parse(await request.json());const comment=await prisma.comment.findFirst({where:{id,deletedAt:null},select:{id:true}});if(!comment)return message(404,"Comment not found");const item=await prisma.commentReaction.upsert({where:{userId_commentId:{userId:viewer.id,commentId:id}},update:{type},create:{userId:viewer.id,commentId:id,type}});return NextResponse.json({item});}catch(error){return apiError(error);}}
export async function DELETE(_request:Request,{params}:Context){try{const viewer=(await auth())?.user;if(!viewer?.id)return message(401,"Sign in required");const {id}=await params;await prisma.commentReaction.deleteMany({where:{userId:viewer.id,commentId:id}});return NextResponse.json({success:true});}catch(error){return apiError(error);}}
