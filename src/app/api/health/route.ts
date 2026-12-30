import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(){try{await prisma.$queryRaw`SELECT 1`;return NextResponse.json({status:"ok",service:"think-beyond",database:"connected"});}catch{return NextResponse.json({status:"degraded",service:"think-beyond",database:"unavailable"},{status:503});}}
