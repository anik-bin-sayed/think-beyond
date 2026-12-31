import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { recordActivity } from "@/server/activity";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ content: z.string().trim().min(1).max(5000), parentId: z.string().optional() });
export async function GET(request: Request, { params }: Context) {
  try {
    const { id } = await params; const url = new URL(request.url); const cursor = url.searchParams.get("cursor"); const take = Math.min(Number(url.searchParams.get("take") || 20), 50);
    const post = await prisma.post.findUnique({ where: { id }, select: { id: true, status: true, visibility: true, authorId: true } });
    const viewer = (await auth())?.user;
    if (!post || post.status !== "PUBLISHED" || (post.visibility === "PRIVATE" && post.authorId !== viewer?.id)) return message(404, "Thought not found");
    const rows = await prisma.comment.findMany({ where: { postId: id, parentId: null, deletedAt: null }, orderBy: { createdAt: "desc" }, take: take + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), include: { user: { select: { username: true, name: true, image: true } }, replies: { where: { deletedAt: null }, orderBy: { createdAt: "asc" }, take: 5, include: { user: { select: { username: true, name: true, image: true } } } } } });
    const more = rows.length > take; const items = rows.slice(0, take);
    return NextResponse.json({ items, nextCursor: more ? items.at(-1)?.id ?? null : null });
  } catch (error) { return apiError(error); }
}
export async function POST(request: Request, { params }: Context) {
  try {
    const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to comment");
    const { id } = await params; const input = schema.parse(await request.json());
    const post = await prisma.post.findUnique({ where: { id }, select: { id: true, authorId: true, status: true, visibility: true } });
    if (!post || post.status !== "PUBLISHED" || (post.visibility === "PRIVATE" && post.authorId !== viewer.id)) return message(404, "Thought not found");
    if (input.parentId) { const parent = await prisma.comment.findFirst({ where: { id: input.parentId, deletedAt: null }, select: { postId: true } }); if (parent?.postId !== id) return message(400, "Reply target does not belong to this thought"); }
    const comment = await prisma.$transaction(async (tx) => {
      const item = await tx.comment.create({ data: { postId: id, userId: viewer.id, content: input.content, parentId: input.parentId }, include: { user: { select: { username: true, name: true, image: true } } } });
      await recordActivity(tx, { userId: viewer.id, type: "COMMENT_CREATED", targetId: item.id, metadata: { postId: id, parentId: input.parentId ?? null } });
      return item;
    });
    const notifyId = input.parentId ? (await prisma.comment.findUnique({ where: { id: input.parentId }, select: { userId: true } }))?.userId : post.authorId;
    if (notifyId && notifyId !== viewer.id) await prisma.notification.create({ data: { recipientId: notifyId, actorId: viewer.id, type: input.parentId ? "REPLY" : "COMMENT", entityId: input.parentId ?? id } });
    return NextResponse.json({ item: comment }, { status: 201 });
  } catch (error) { return apiError(error); }
}
