import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { publicPostSelect, serializePost } from "@/server/posts";
export async function GET(request: Request) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to view saved thoughts"); const url = new URL(request.url); const cursor = url.searchParams.get("cursor"); const rows = await prisma.bookmark.findMany({ where: { userId: viewer.id, post: { status: "PUBLISHED", OR: [{ visibility: "PUBLIC" }, { authorId: viewer.id, visibility: "PRIVATE" }] } }, orderBy: { createdAt: "desc" }, take: 21, ...(cursor ? { cursor: { userId_postId: { userId: viewer.id, postId: cursor } }, skip: 1 } : {}), include: { post: { select: { ...publicPostSelect, authorId: true, bookmarks: { where: { userId: viewer.id }, select: { userId: true } }, reactions: { where: { userId: viewer.id }, select: { userId: true, type: true } } } } } }); const more = rows.length > 20; const items = rows.slice(0, 20); return NextResponse.json({ items: items.map(({ post }) => serializePost(post, viewer.id)), nextCursor: more ? items.at(-1)?.postId ?? null : null }); }
  catch (error) { return apiError(error); }
}
