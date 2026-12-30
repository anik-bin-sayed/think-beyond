import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
export async function GET(){try{const session=await auth();if(!session?.user?.id)return message(401,"Sign in required");if(session.user.role!=="ADMIN")return message(403,"Administrator access required");const users=await prisma.user.findMany({orderBy:{createdAt:"desc"},take:100,select:{id:true,username:true,name:true,email:true,role:true,suspendedAt:true,bannedAt:true,createdAt:true,_count:{select:{posts:true,followers:true}}}});return NextResponse.json({items:users});}catch(error){return apiError(error);}}
