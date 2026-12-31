import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { dateRange, pageParams, requireAdmin } from "@/server/admin";
export async function GET(request: Request) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const url = new URL(request.url);
    const { page, pageSize, skip } = pageParams(url);
    const q = url.searchParams.get("q")?.trim();
    const createdAt = dateRange(url);
    if (!createdAt) return NextResponse.json({ error: "Invalid audit date filter" }, { status: 400 });
    const where: Prisma.ModerationActionWhereInput = { ...createdAt, ...(q ? { OR: [{ action: { contains: q, mode: "insensitive" } }, { targetId: { contains: q, mode: "insensitive" } }, { targetType: { contains: q, mode: "insensitive" } }, { detail: { contains: q, mode: "insensitive" } }, { actor: { OR: [{ name: { contains: q, mode: "insensitive" } }, { username: { contains: q, mode: "insensitive" } }] } }] } : {}) };
    const [items, total] = await Promise.all([
      prisma.moderationAction.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, include: { actor: { select: { id: true, username: true, name: true } } } }),
      prisma.moderationAction.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
