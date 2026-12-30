import { NextResponse } from "next/server";
import { ReportStatus } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
type Context={params:Promise<{id:string}>};const schema=z.object({status:z.nativeEnum(ReportStatus)});
export async function PATCH(request:Request,{params}:Context){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN"&&session.user.role!=="MODERATOR")return message(403,"Moderator access required");const {id}=await params;const {status}=schema.parse(await request.json());const item=await prisma.$transaction(async(tx)=>{const report=await tx.report.update({where:{id},data:{status}});await tx.moderationAction.create({data:{actorId:session.user.id,targetId:id,action:`REPORT_${status}`}});return report;});return NextResponse.json({item});}catch(error){return apiError(error);}}
