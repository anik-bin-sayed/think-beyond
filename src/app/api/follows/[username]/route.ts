import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
type Context = { params: Promise<{ username: string }> };
export async function PUT(_request: Request, { params }: Context) {
  try {
    const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to follow writers"); const { username } = await params; const target = await prisma.user.findUnique({ where: { username }, select: { id: true, bannedAt: true, suspendedAt: true } });
    if (!target || target.bannedAt || target.suspendedAt) return message(404, "Writer not found"); if (target.id === viewer.id) return message(400, "You cannot follow yourself");
    const blocked = await prisma.blockedUser.findFirst({ where: { OR: [{ blockerId: viewer.id, blockedId: target.id }, { blockerId: target.id, blockedId: viewer.id }] } }); if (blocked) return message(403, "Following is unavailable");
    await prisma.$transaction([prisma.follow.upsert({ where: { followerId_followingId: { followerId: viewer.id, followingId: target.id } }, update: {}, create: { followerId: viewer.id, followingId: target.id } }), prisma.notification.create({ data: { recipientId: target.id, actorId: viewer.id, type: "FOLLOW", entityId: viewer.id } })]);
    return NextResponse.json({ following: true });
  } catch (error) { return apiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in required"); const { username } = await params; const target = await prisma.user.findUnique({ where: { username }, select: { id: true } }); if (!target) return message(404, "Writer not found"); await prisma.follow.deleteMany({ where: { followerId: viewer.id, followingId: target.id } }); return NextResponse.json({ following: false }); }
  catch (error) { return apiError(error); }
}
