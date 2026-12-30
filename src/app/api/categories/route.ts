import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
export async function GET() {
  try { const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true, description: true, _count: { select: { posts: { where: { status: "PUBLISHED", visibility: "PUBLIC" } } } } } }); return NextResponse.json({ items: categories.map(({ _count, ...item }) => ({ ...item, postCount: _count.posts })) }); }
  catch (error) { return apiError(error); }
}
