import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { dateRange, pageParams, requireAdmin } from "@/server/admin";
export async function GET(request: Request) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const url = new URL(request.url);
    const { page, pageSize, skip } = pageParams(url);
    const q = url.searchParams.get("q")?.trim();
    const statusResult = z.enum(["active", "deleted", "all"]).safeParse(url.searchParams.get("status") ?? "active");
    if (!statusResult.success) return message(400, "Invalid comment status filter");
    const status = statusResult.data;
    const userId = url.searchParams.get("userId");
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid comment date filter");
    const where: Prisma.CommentWhereInput = {
      ...createdAt,
      ...(status === "deleted" ? { deletedAt: { not: null } } : status === "all" ? {} : { deletedAt: null }),
      ...(userId ? { userId } : {}),
      ...(q ? { OR: [
        { id: { contains: q, mode: "insensitive" } },
        { content: { contains: q, mode: "insensitive" } },
        { user: { OR: [{ username: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } },
        { post: { OR: [{ id: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }] } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.comment.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, include: { user: { select: { id: true, name: true, username: true, email: true, image: true } }, post: { select: { id: true, slug: true, title: true, anonymous: true, authorId: true } }, _count: { select: { replies: true, reactions: true } } } }),
      prisma.comment.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
