import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { apiError } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { recordActivity } from "@/server/activity";

const schema = z.object({ name: z.string().trim().min(1).max(80), username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/), email: z.string().trim().email().max(254), password: z.string().min(10).max(128) });
export async function POST(request: Request) {
  try {
    const retryAfter=rateLimit(request,"register",5,60*60*1000);if(retryAfter)return NextResponse.json({error:"Too many registration attempts. Try again later."},{status:429,headers:{"Retry-After":String(retryAfter)}});
    const data = schema.parse(await request.json());
    const exists = await prisma.user.findFirst({ where: { OR: [{ email: data.email.toLowerCase() }, { username: data.username }] }, select: { id: true } });
    if (exists) return NextResponse.json({ error: "Email or username is already in use" }, { status: 409 });
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { name: data.name, username: data.username, email: data.email.toLowerCase(), passwordHash: await hashPassword(data.password), profile: { create: {} } }, select: { id: true, name: true, username: true, email: true, createdAt: true } });
      await recordActivity(tx, { userId: created.id, type: "USER_REGISTERED" });
      return created;
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) { return apiError(error); }
}
