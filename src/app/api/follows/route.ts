import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError,message } from "@/server/http";
export async function GET(request:Request){try{const viewer=(await auth())?.user;if(!viewer?.id)return message(401,"Sign in required");const type=new URL(request.url).searchParams.get("type")==="followers"?"followers":"following";const rows=await prisma.follow.findMany({where:type==="following"?{followerId:viewer.id}:{followingId:viewer.id},orderBy:{createdAt:"desc"},take:100,include:{follower:{select:{username:true,name:true,image:true}},following:{select:{username:true,name:true,image:true}}}});return NextResponse.json({items:rows.map((row)=>type==="following"?row.following:row.follower)});}catch(error){return apiError(error);}}
