import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid activity date filter");
    const where: Prisma.UserActivityWhereInput = { ...createdAt, ...(q ? { OR: [{ type: { contains: q, mode: "insensitive" } }, { targetId: { contains: q, mode: "insensitive" } }, { user: { OR: [{ username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } }] } : {}) };
    const [items, total] = await Promise.all([
      prisma.userActivity.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, include: { user: { select: { id: true, username: true, name: true, email: true } } } }),
      prisma.userActivity.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
