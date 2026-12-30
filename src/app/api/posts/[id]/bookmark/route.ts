import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
type Context = { params: Promise<{ id: string }> };
export async function PUT(_request: Request, { params }: Context) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to save thoughts"); const { id } = await params; const post = await prisma.post.findUnique({ where: { id }, select: { id: true, status: true, visibility: true, authorId: true } }); if (!post || post.status !== "PUBLISHED" || (post.visibility === "PRIVATE" && post.authorId !== viewer.id)) return message(404, "Thought not found"); await prisma.bookmark.upsert({ where: { userId_postId: { userId: viewer.id, postId: id } }, update: {}, create: { userId: viewer.id, postId: id } }); return NextResponse.json({ saved: true }); }
  catch (error) { return apiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in required"); const { id } = await params; await prisma.bookmark.deleteMany({ where: { userId: viewer.id, postId: id } }); return NextResponse.json({ saved: false }); }
  catch (error) { return apiError(error); }
}
