import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ content: z.string().trim().min(1).max(5000) });
export async function PATCH(request: Request, { params }: Context) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in required"); const { id } = await params; const input = schema.parse(await request.json()); const owned = await prisma.comment.findFirst({ where: { id, userId: viewer.id }, select: { id: true } }); if (!owned) return message(404, "Comment not found"); const item = await prisma.comment.update({ where: { id }, data: { content: input.content } }); return NextResponse.json({ item }); }
  catch (error) { return apiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in required"); const { id } = await params; const removed = await prisma.comment.deleteMany({ where: { id, userId: viewer.id } }); if (!removed.count) return message(404, "Comment not found"); return NextResponse.json({ success: true }); }
  catch (error) { return apiError(error); }
}
