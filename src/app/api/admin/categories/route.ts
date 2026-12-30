import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
const schema=z.object({name:z.string().trim().min(2).max(80),description:z.string().trim().max(300).optional()});
export async function POST(request:Request){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN")return message(403,"Administrator access required");const input=schema.parse(await request.json());const slug=input.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const item=await prisma.category.create({data:{...input,slug}});await prisma.moderationAction.create({data:{actorId:session.user.id,targetId:item.id,action:"CATEGORY_CREATE",detail:item.name}});return NextResponse.json({item},{status:201});}catch(error){return apiError(error);}}
