import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
export async function GET(){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN"&&session.user.role!=="MODERATOR")return message(403,"Moderator access required");const items=await prisma.moderationAction.findMany({orderBy:{createdAt:"desc"},take:100,include:{actor:{select:{username:true,name:true}}}});return NextResponse.json({items});}catch(error){return apiError(error);}}
