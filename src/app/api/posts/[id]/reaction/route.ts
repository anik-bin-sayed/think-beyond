import { NextResponse } from "next/server";
import { ReactionType } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
const schema = z.object({ type: z.nativeEnum(ReactionType) });
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: Request, { params }: Context) {
  try {
    const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to react");
    const { id } = await params; const input = schema.parse(await request.json());
    const post = await prisma.post.findUnique({ where: { id }, select: { id: true, authorId: true, anonymous: true, status: true, visibility: true } });
    if (!post || post.status !== "PUBLISHED" || (post.visibility === "PRIVATE" && post.authorId !== viewer.id)) return message(404, "Thought not found");
    await prisma.$transaction(async (tx) => {
      await tx.postReaction.upsert({ where: { userId_postId: { userId: viewer.id, postId: id } }, update: { type: input.type }, create: { userId: viewer.id, postId: id, type: input.type } });
      if (post.authorId !== viewer.id) await tx.notification.create({ data: { recipientId: post.authorId, actorId: viewer.id, type: "REACTION", entityId: id } });
    });
    const counts = await prisma.postReaction.groupBy({ by: ["type"], where: { postId: id }, _count: { _all: true } });
    return NextResponse.json({ myReaction: input.type, reactionCounts: Object.fromEntries(counts.map((item) => [item.type, item._count._all])) });
  } catch (error) { return apiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to remove your reaction");
    const { id } = await params; await prisma.postReaction.deleteMany({ where: { postId: id, userId: viewer.id } });
    return NextResponse.json({ success: true });
  } catch (error) { return apiError(error); }
}
